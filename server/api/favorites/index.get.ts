import { serverSupabaseClient } from '#supabase/server';
import { requireUser } from '~~/server/utils/auth';
import { mapRowToPostCard, POST_CARD_COLUMNS } from '~~/server/utils/posts';
import type { PostCard } from '~/types/post';


export default defineEventHandler(async (event): Promise<{ posts: PostCard[]; resultsCount: number }> => {
  const user = await requireUser(event);
  const client = await serverSupabaseClient(event);

  const { data: favorites, error: favoritesError } = await client
    .from('favorites')
    .select('post_id, created_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  if (favoritesError) {
    throw createError({ statusCode: 500, statusMessage: favoritesError.message });
  }

  const ids = (favorites ?? []).map(row => row.post_id);

  if (!ids.length) {
    return { posts: [], resultsCount: 0 };
  }

  const { data: rows, error: postsError } = await client
    .from('posts')
    .select(POST_CARD_COLUMNS)
    .in('id', ids);

  if (postsError) {
    throw createError({ statusCode: 500, statusMessage: postsError.message });
  }

  // порядок как в избранном: последнее добавленное первым
  const cardById = new Map((rows ?? []).map(row => [row.id, mapRowToPostCard(row)]));
  const posts = ids.flatMap(id => cardById.get(id) ?? []);

  return { posts, resultsCount: posts.length };
});
