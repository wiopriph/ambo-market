import { serverSupabaseClient } from '#supabase/server';
import { requireUser } from '~~/server/utils/auth';
import { isUuid } from '~/utils/uuid';


export default defineEventHandler(async (event) => {
  const user = await requireUser(event);
  const postId = event.context.params!.postId as string;

  if (!isUuid(postId)) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid post id' });
  }

  const client = await serverSupabaseClient(event);

  const { error } = await client
    .from('favorites')
    .upsert(
      { 'user_id': user.id, 'post_id': postId },
      { onConflict: 'user_id,post_id', ignoreDuplicates: true },
    );

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message });
  }

  return { ok: true };
});
