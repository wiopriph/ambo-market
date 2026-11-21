import { serverSupabaseServiceRole } from '#supabase/server';
import { getOptionalUser } from '~~/server/utils/auth';
import { mapRowToUserProfile, PROFILE_COLUMNS } from '~~/server/utils/profiles';
import { isUuid } from '~/utils/uuid';
import type { UserProfile } from '~/types/user';


export default defineEventHandler(async (event): Promise<UserProfile> => {
  const userId = event.context.params!.id as string;

  if (!isUuid(userId)) {
    throw createError({ statusCode: 404, statusMessage: 'User not found' });
  }

  // service-role: клиентский доступ к profiles закрыт, phone и email
  // не должны утекать через авто-REST
  const client = serverSupabaseServiceRole(event);
  const currentUser = await getOptionalUser(event);

  const { data: profile, error } = await client
    .from('profiles')
    .select(PROFILE_COLUMNS)
    .eq('id', userId)
    .maybeSingle();

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message });
  }

  if (!profile) {
    throw createError({ statusCode: 404, statusMessage: 'User not found' });
  }

  return mapRowToUserProfile(profile, { isSelf: currentUser?.id === userId });
});
