import { serverSupabaseServiceRole, serverSupabaseUser } from '#supabase/server';
import { isUuid } from '~/utils/uuid';


async function getCurrentUserSafe(event) {
  try {
    return await serverSupabaseUser(event);
  } catch {
    return null;
  }
}

export default defineEventHandler(async (event) => {
  const userId = event.context.params!.id as string;

  if (!isUuid(userId)) {
    throw createError({ statusCode: 404, statusMessage: 'User not found' });
  }

  // service-role: клиентский доступ к profiles закрыт (phone/email не должны
  // утекать через авто-REST). Ответ шейпится по isSelf ниже.
  const client = serverSupabaseServiceRole(event);
  const currentUser = await getCurrentUserSafe(event);

  const { data: profile, error } = await client
    .from('profiles')
    .select('id, display_name, avatar_url, email, phone, created_at')
    .eq('id', userId)
    .maybeSingle();

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message });
  }

  if (!profile) {
    throw createError({ statusCode: 404, statusMessage: 'User not found' });
  }

  const isSelf = currentUser?.id === userId;

  return {
    id: profile.id,
    name: profile.display_name ?? null,
    creationTime: profile.created_at ?? null,
    photoURL: profile.avatar_url ?? null,
    ...(isSelf ? { email: profile.email ?? null, phone: profile.phone ?? null } : {}),
  };
});
