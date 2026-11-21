import { serverSupabaseClient } from '#supabase/server';
import { mapRowToPostCard, POST_CARD_COLUMNS } from '~~/server/utils/posts';
import { isUuid } from '~/utils/uuid';
import type { PostCard } from '~/types/post';


// публично видимые статусы; hold (карантин по жалобам и блоклисту) и removed
// (снято модерацией) наружу не отдаём - ни в чужом профиле, ни в "Моих объявлениях"
const PUBLIC_STATUSES = ['open', 'closed'];

export default defineEventHandler(async (event): Promise<PostCard[]> => {
  const client = await serverSupabaseClient(event);
  const userId = event.context.params!.userId as string;
  const { status } = getQuery(event);

  if (!isUuid(userId)) {
    throw createError({ statusCode: 404, statusMessage: 'User not found' });
  }

  const statuses = typeof status === 'string' && PUBLIC_STATUSES.includes(status) ?
    [status] :
    PUBLIC_STATUSES;

  const { data, error } = await client
    .from('posts')
    .select(POST_CARD_COLUMNS)
    .eq('author_id', userId)
    .in('status', statuses)
    .order('created_at', { ascending: false });

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message });
  }

  return (data ?? []).map(mapRowToPostCard);
});
