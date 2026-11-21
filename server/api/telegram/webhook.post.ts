import { serverSupabaseServiceRole } from '#supabase/server';
import {
  answerCallback,
  banConfirmKeyboard,
  editTelegramKeyboard,
  editTelegramMessage,
  moderationKeyboard,
} from '~~/server/utils/telegram';
import { getBaseUrl } from '~~/server/utils/baseUrl';
import { banUser, blockPhone } from '~~/server/utils/moderation';
import { isUuid } from '~/utils/uuid';


type TgCallback = {
  id: string;
  from: { id: number };
  message?: { 'message_id': number; chat: { id: number }; text?: string };
  data?: string;
};

const ACTIVE_STATUSES = ['open', 'hold'];

export default defineEventHandler(async (event) => {
  const { telegram, facebook } = useRuntimeConfig();

  // секрет вебхука: без него эндпоинт закрыт наглухо
  const secret = getHeader(event, 'x-telegram-bot-api-secret-token');

  if (!telegram.webhookSecret || secret !== telegram.webhookSecret) {
    throw createError({ statusCode: 401, statusMessage: 'Unauthorized' });
  }

  const update = await readBody<{ 'callback_query'?: TgCallback }>(event);
  const callback = update?.callback_query;

  // интересуют только нажатия кнопок
  if (!callback?.message || !callback.data) {
    return { ok: true };
  }

  // модератор один: в личном чате user id совпадает с chat id
  if (String(callback.from.id) !== String(telegram.chatId)) {
    console.warn('Telegram: callback от неавторизованного id', callback.from.id);
    await answerCallback(callback.id);

    return { ok: true };
  }

  const client = serverSupabaseServiceRole(event);
  const chatId = callback.message.chat.id;
  const messageId = callback.message.message_id;
  const baseText = callback.message.text ?? '';
  const [action, postId = ''] = callback.data.split(':');

  if (!isUuid(postId)) {
    await answerCallback(callback.id);

    return { ok: true };
  }

  // финал: убрать кнопки, дописать результат к исходному тексту
  const finalize = (suffix: string) =>
    editTelegramMessage(chatId, messageId, `${baseText}\n\n${suffix}`);

  try {
    switch (action) {
      // ── 🗑 удалить объявление ────────────────────────────────────────
      case 'del': {
        const { data: post } = await client
          .from('posts')
          .select('id, status')
          .eq('id', postId)
          .maybeSingle();

        if (!post) {
          await answerCallback(callback.id, 'Объявление не найдено', true);

          return { ok: true };
        }

        if (post.status !== 'removed') {
          const { error } = await client
            .from('posts')
            .update({ status: 'removed', 'updated_at': new Date().toISOString() })
            .eq('id', postId);

          if (error) {
            await answerCallback(callback.id, `Ошибка: ${error.message.slice(0, 50)}`, true);

            return { ok: true };
          }
        }

        await answerCallback(callback.id, post.status === 'removed' ? 'Уже удалено' : 'Удалено');
        await finalize('🗑 удалено');

        return { ok: true };
      }

      // ── 🚫 бан: шаг подтверждения ────────────────────────────────────
      case 'ban': {
        await editTelegramKeyboard(chatId, messageId, banConfirmKeyboard(postId));
        await answerCallback(callback.id, 'Подтвердить?');

        return { ok: true };
      }

      case 'bno': {
        await editTelegramKeyboard(chatId, messageId, moderationKeyboard(postId));
        await answerCallback(callback.id, 'Отменено');

        return { ok: true };
      }

      // ── 🚫 бан подтверждён ───────────────────────────────────────────
      case 'banc': {
        const { data: post } = await client
          .from('posts')
          .select('author_id')
          .eq('id', postId)
          .maybeSingle();

        if (!post?.author_id) {
          await answerCallback(callback.id, 'Автор не найден', true);

          return { ok: true };
        }

        const { error: banError } = await banUser(client, post.author_id);

        if (banError) {
          await answerCallback(callback.id, `Ошибка: ${banError.message.slice(0, 50)}`, true);

          return { ok: true };
        }

        // его активные объявления снимаем с сайта
        await client
          .from('posts')
          .update({ status: 'removed', 'updated_at': new Date().toISOString() })
          .eq('author_id', post.author_id)
          .in('status', ACTIVE_STATUSES);

        const { data: bannedProfile } = await client
          .from('profiles')
          .select('phone')
          .eq('id', post.author_id)
          .maybeSingle();

        await blockPhone(client, bannedProfile?.phone, 'auto: banir');

        await answerCallback(callback.id, 'Забанен');
        await finalize('🚫 пользователь забанен');

        return { ok: true };
      }

      // ── 📘 опубликовать ссылку на страницу Facebook ─────────────────
      case 'fb': {
        if (!facebook?.pageId || !facebook?.pageToken) {
          await answerCallback(callback.id, 'FB не настроен', true);

          return { ok: true };
        }

        const { data: post } = await client
          .from('posts')
          .select('id, title, price, location_city')
          .eq('id', postId)
          .maybeSingle();

        if (!post) {
          await answerCallback(callback.id, 'Объявление не найдено', true);

          return { ok: true };
        }

        const link = `${getBaseUrl()}/product/${postId}`;
        const price = post.price ? `${Number(post.price).toLocaleString('pt-AO')} kz` : '';
        const message = [post.title, price, post.location_city ? `📍 ${post.location_city}` : '']
          .filter(Boolean)
          .join('\n');

        // FB создаёт link-post долго (скрапит og-теги, бывает >15 с), а Telegram
        // ждёт ответ вебхука и при задержке шлёт апдейт повторно — получился бы
        // дубль поста. Поэтому отвечаем сразу, кнопки убираем, публикуем в фоне
        // и дописываем результат отдельным edit; при ошибке кнопки возвращаем.
        await answerCallback(callback.id, 'Публикую в FB…');
        await editTelegramMessage(chatId, messageId, `${baseText}\n\n📘 публикуется…`);

        // Workers обрывает промисы после ответа; waitUntil даёт ~30 с, отсюда таймаут 25 с
        event.waitUntil($fetch<{ id: string }>(
          `https://graph.facebook.com/v21.0/${facebook.pageId}/feed`,
          {
            method: 'POST',
            // link-post: превью (фото, заголовок) FB построит сам из og-тегов
            body: { message, link, 'access_token': facebook.pageToken },
            timeout: 25_000,
          },
        )
          .then(published => finalize(`📘 опубликовано: https://facebook.com/${published.id}`))
          .catch(async (error: any) => {
            const errorText = String(error?.data?.error?.message || error?.message || 'ошибка');

            console.error('FB publish failed:', errorText);

            await editTelegramMessage(
              chatId,
              messageId,
              `${baseText}\n\n❌ FB: ${errorText.slice(0, 120)}`,
              moderationKeyboard(postId),
            );
          }));

        return { ok: true };
      }

      default: {
        await answerCallback(callback.id);

        return { ok: true };
      }
    }
  } catch (error: any) {
    console.error('Telegram webhook failed:', error);
    // тост с ошибкой; сообщение не трогаем — кнопки остаются, можно повторить
    await answerCallback(callback.id, `Ошибка: ${String(error?.message ?? 'сбой').slice(0, 50)}`, true);

    return { ok: true };
  }
});
