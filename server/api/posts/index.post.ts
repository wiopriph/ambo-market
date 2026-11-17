import { randomUUID } from 'node:crypto';
import { createError, defineEventHandler, readBody } from 'h3';
import { serverSupabaseServiceRole, serverSupabaseUser } from '#supabase/server';
import { type ImageInput, uploadPostImage } from '~~/server/utils/images';
import { moderationKeyboard, sendTelegramMessage } from '~~/server/utils/telegram';
import { checkBlocklist } from '~~/server/utils/blocklist';
import { findExistingPost } from '~~/server/utils/postDuplicates';
import { getCityById } from '~/constants/cities';
import { getProductAttributeFields } from '~/constants/productAttributes';
import { MAX_POST_PHOTOS, parsePostId } from '~/utils/postDraft';


type LocationInput = {
  cityId?: string;
  cityName?: string;
};

// приводим значения атрибутов к типам из схемы: числовые фильтры (gte/lte по jsonb)
// работают только когда число хранится числом, а не строкой "2018"
function normalizeAttributes(
  attributes: Record<string, unknown> | undefined,
  categoryId: string,
  subcategoryId?: string,
): Record<string, unknown> | null {
  if (!attributes || typeof attributes !== 'object') return null;

  const fields = getProductAttributeFields(categoryId, subcategoryId);
  const result: Record<string, unknown> = {};

  for (const field of fields) {
    const value = attributes[field.key];

    if (value === undefined || value === null || value === '') continue;

    if (field.type === 'number') {
      const num = Number(value);

      if (!Number.isNaN(num)) result[field.key] = num;

      continue;
    }

    if (field.type === 'boolean') {
      result[field.key] = value === true || value === 'true';

      continue;
    }

    // select: принимаем только значения из схемы
    if (field.type === 'select') {
      const isAllowed = (field.options ?? []).some(option => option.value === value);

      if (isAllowed) result[field.key] = value;

      continue;
    }

    result[field.key] = String(value).slice(0, 200);
  }

  return Object.keys(result).length ? result : null;
}

function parseLocation(location: LocationInput) {
  if (!location || typeof location !== 'object') {
    throw createError({
      statusCode: 400,
      statusMessage: 'Location must be an object',
    });
  }

  const cityInfo = getCityById(location.cityId || '');

  if (!cityInfo || cityInfo.id === 'all') {
    throw createError({
      statusCode: 400,
      statusMessage: 'City is required',
    });
  }

  const cityName = location.cityName?.trim() || cityInfo.name;

  return {
    cityId: cityInfo.id,
    cityName,
  };
}

export default defineEventHandler(async (event) => {
  const user = await serverSupabaseUser(event);
  // service-role: клиентские write-политики на posts сняты (RLS не даёт
  // вставить объявление мимо этого API и его проверки телефона).
  // author_id ниже проставляется явно из проверенной сессии.
  const client = serverSupabaseServiceRole(event);

  if (!user) {
    throw createError({
      statusCode: 401,
      statusMessage: 'You must be logged in to create a post',
    });
  }

  // profiles закрыт для клиентских ролей — читаем через service-role
  const { data: profile, error: profileError } = await serverSupabaseServiceRole(event)
    .from('profiles')
    .select('phone')
    .eq('id', user.id)
    .single();

  if (profileError) {
    throw createError({
      statusCode: 500,
      statusMessage: 'Failed to load user profile',
    });
  }

  if (!profile?.phone) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Phone number is required to create a post',
    });
  }

  const body = await readBody<{
    id?: string;
    categoryId: string;
    subcategoryId?: string;
    brandId?: string;
    title: string;
    description: string;
    price: number | string;
    location: LocationInput;
    images: ImageInput[];
    preview?: ImageInput | null;
    attributes?: Record<string, unknown>;
  }>(event);

  const {
    id: draftId,
    categoryId,
    subcategoryId,
    brandId,
    title: rawTitle,
    description,
    price,
    location,
    images,
    preview: previewInput,
    attributes,
  } = body || {};

  const title = typeof rawTitle === 'string' ? rawTitle.trim() : '';

  if (!title || !description || !price || !categoryId || !location || !images?.length) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Missing required fields',
    });
  }

  if (images.length > MAX_POST_PHOTOS) {
    throw createError({
      statusCode: 400,
      statusMessage: `Máximo de ${MAX_POST_PHOTOS} fotos por anúncio`,
    });
  }

  const parsedPrice =
        typeof price === 'string' ? parseInt(price, 10) : Number(price);

  if (Number.isNaN(parsedPrice)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Price must be a valid number',
    });
  }

  const locationData = parseLocation(location);

  // блоклист: телефон автора или казино-номер/фраза в тексте.
  const blockMatch = await checkBlocklist(client, {
    phone: profile.phone,
    text: `${title} ${description}`,
  });

  // матч по НОМЕРУ — стопроцентный спамер: тихий пермабан, ничего не сохраняем
  // (ни фото, ни пост). Ответ выглядит успешным, редирект уйдёт в 404 — «глюк».
  // Матч по текстовой фразе может быть ложным — тот пойдёт в шэдоу-hold ниже.
  if (blockMatch?.kind === 'phone') {
    await client.auth.admin.updateUserById(user.id, { 'ban_duration': '876000h' });

    if (profile.phone) {
      await client
        .from('blocklist')
        .upsert(
          { kind: 'phone', value: profile.phone.replace(/\D/g, ''), note: 'auto: post com número bloqueado' },
          { onConflict: 'kind,value' },
        );
    }

    await sendTelegramMessage([
      '🤖 Автобан: пост с заблокированным номером (не сохранён)',
      `Блоклист: ${blockMatch.value}`,
      `Заголовок: ${title}`,
      `User: ${user.id}`,
    ].join('\n'));

    return { id: randomUUID() };
  }

  // id черновика от клиента делает публикацию идемпотентной: повтор запроса
  // возвращает уже созданное объявление, а не создаёт второе
  const requestedId = parsePostId(draftId);
  const { existingId, isRequestedIdFree } = await findExistingPost(client, {
    authorId: user.id,
    requestedId,
    title,
    price: parsedPrice,
    categoryId,
  });

  if (existingId) {
    return { id: existingId };
  }

  const postId = requestedId && isRequestedIdFree ? requestedId : randomUUID();
  const bucketName = 'media';

  const uploadedImages = await Promise.all(
    images.map(img => uploadPostImage(client, img, postId, { bucketName })),
  );

  // превью (360px) жмёт клиент; без него (старый клиент из кеша)
  // карточкам достанется первое фото в полном размере
  const preview = previewInput ?
    await uploadPostImage(client, previewInput, postId, { bucketName }) :
    uploadedImages[0];

  const { error: insertError } = await client
    .from('posts')
    .insert({
      id: postId,
      'fs_id': null,
      'user_id': user.id,
      'author_id': user.id,
      title,
      description,
      price: parsedPrice,
      status: blockMatch ? 'hold' : 'open',
      'brand_id': brandId || null,
      'category_id': categoryId,
      'subcategory_id': subcategoryId || null,
      preview,
      images: uploadedImages,
      'location_city': locationData.cityName,
      'location_display_name': locationData.cityName,
      'location_lat': null,
      'location_lon': null,
      attributes: normalizeAttributes(attributes, categoryId, subcategoryId),
    })
    .single();

  if (insertError) {
    // параллельный запрос с тем же id черновика успел вставить строку первым
    if (insertError.code === '23505' && postId === requestedId) {
      return { id: postId };
    }

    throw createError({
      statusCode: 500,
      statusMessage: 'Failed to create a post',
    });
  }

  const baseUrl = (useRuntimeConfig().public.appBaseUrl || 'https://ambo.market').replace(/\/$/, '');

  // уведомление не должно задерживать ответ: пока клиент ждёт, он повторяет отправку
  event.waitUntil(sendTelegramMessage(
    [
      blockMatch ?
        `⚠️ BLOCKLIST (${blockMatch.kind}: ${blockMatch.value}) — пост в hold` :
        '🆕 Новое объявление',
      `${title} — ${parsedPrice} Kz`,
      `Категория: ${categoryId}${subcategoryId ? ` / ${subcategoryId}` : ''}`,
      `Город: ${locationData.cityName}`,
      `${baseUrl}/product/${postId}`,
    ].join('\n'),
    moderationKeyboard(postId),
  ));

  return { id: postId };
});
