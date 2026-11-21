import { serverSupabaseServiceRole } from '#supabase/server';
import { requireUser } from '~~/server/utils/auth';
import { checkBlocklist } from '~~/server/utils/blocklist';
import { uploadProfileImage } from '~~/server/utils/images';
import { banUser } from '~~/server/utils/moderation';
import { mapRowToUserProfile, PROFILE_COLUMNS } from '~~/server/utils/profiles';
import { sendTelegramMessage } from '~~/server/utils/telegram';
import { PHONE_REG_EXP } from '~/constants/reg-exps';
import type { TablesUpdate } from '~/types/database.types';
import type { ProfileUpdateInput, UserProfile } from '~/types/user';


export default defineEventHandler(async (event): Promise<UserProfile> => {
  const userId = event.context.params?.id as string;
  const client = serverSupabaseServiceRole(event);
  const currentUser = await requireUser(event);

  if (currentUser.id !== userId) {
    throw createError({ statusCode: 403, statusMessage: 'Forbidden' });
  }

  const body = await readBody<ProfileUpdateInput>(event);

  const updateData: TablesUpdate<'profiles'> = {};

  if (body.display_name !== undefined) {
    updateData['display_name'] = body.display_name?.trim() || null;
  }

  if (body.phone !== undefined) {
    // телефон нельзя стереть: продавец без номера оставляет объявления
    // без контакта. Пустой или невалидный номер отклоняем, а не пишем NULL.
    const normalizedPhone = (body.phone ?? '').replace(/\s+/g, '');

    if (!PHONE_REG_EXP.test(normalizedPhone)) {
      throw createError({ statusCode: 400, statusMessage: 'Número de telefone inválido' });
    }

    // попытка привязать заблокированный номер = спамерский аккаунт
    const blocked = await checkBlocklist(client, { phone: normalizedPhone });

    if (blocked) {
      await banUser(client, userId);

      await sendTelegramMessage([
        '🤖 Автобан: попытка привязать заблокированный номер',
        `Номер: ${normalizedPhone} (блоклист: ${blocked.value})`,
        `User: ${userId}`,
      ].join('\n'));

      const { data: current } = await client
        .from('profiles')
        .select(PROFILE_COLUMNS)
        .eq('id', userId)
        .single();

      if (!current) {
        throw createError({ statusCode: 500, statusMessage: 'Error while updating profile' });
      }

      // ответ неотличим от успешного, но номер не сохранён
      return mapRowToUserProfile(current, { isSelf: true });
    }

    updateData.phone = normalizedPhone;
  }

  if (body.email !== undefined) {
    updateData.email = body.email?.trim() || null;
  }

  if (body.image) {
    updateData['avatar_url'] = await uploadProfileImage(client, body.image, userId, {
      bucketName: 'media',
    });
  }

  updateData['updated_at'] = new Date().toISOString();

  const { data, error } = await client
    .from('profiles')
    .update(updateData)
    .eq('id', userId)
    .select(PROFILE_COLUMNS)
    .single();

  if (error || !data) {
    throw createError({ statusCode: 500, statusMessage: 'Error while updating profile' });
  }

  return mapRowToUserProfile(data, { isSelf: true });
});
