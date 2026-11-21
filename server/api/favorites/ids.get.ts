import { serverSupabaseClient } from '#supabase/server';
import { requireUser } from '~~/server/utils/auth';


export default defineEventHandler(async (event) => {
  const user = await requireUser(event);
  const client = await serverSupabaseClient(event);

  const { data, error } = await client
    .from('favorites')
    .select('post_id')
    .eq('user_id', user.id);

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message });
  }

  return { ids: (data ?? []).map(row => row.post_id) };
});
