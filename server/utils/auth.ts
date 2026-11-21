import type { H3Event } from 'h3';
import { serverSupabaseUser } from '#supabase/server';


// serverSupabaseUser для гостя бросает "Auth session missing!", а не возвращает null
export function getOptionalUser(event: H3Event) {
  return serverSupabaseUser(event).catch(() => null);
}

export async function requireUser(event: H3Event) {
  const user = await getOptionalUser(event);

  if (!user) {
    throw createError({ statusCode: 401, statusMessage: 'Unauthorized' });
  }

  return user;
}
