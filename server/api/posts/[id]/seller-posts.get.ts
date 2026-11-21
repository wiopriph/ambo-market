import { serverSupabaseClient } from '#supabase/server';
import { mapRowToPostCard, POST_CARD_COLUMNS } from '~~/server/utils/posts';
import { isUuid } from '~/utils/uuid';
import type { PostsListResponse } from '~/types/post';


const DEFAULT_LIMIT = 4;
const MAX_LIMIT = 12;

/** Другие активные объявления того же продавца, свежие первыми. */
export default defineEventHandler(async (event): Promise<PostsListResponse> => {
  const client = await serverSupabaseClient(event);
  const id = event.context.params!.id as string;
  const requestedLimit = Number(getQuery(event).limit);
  const limit = Number.isInteger(requestedLimit) && requestedLimit > 0 ?
    Math.min(requestedLimit, MAX_LIMIT) :
    DEFAULT_LIMIT;

  if (!isUuid(id)) {
    throw createError({ statusCode: 404, statusMessage: 'Post not found' });
  }

  const { data: current, error: currentError } = await client
    .from('posts')
    .select('id, author_id')
    .eq('id', id)
    .maybeSingle();

  if (currentError) {
    throw createError({ statusCode: 500, statusMessage: currentError.message });
  }

  if (!current) {
    throw createError({ statusCode: 404, statusMessage: 'Post not found' });
  }

  if (!current.author_id) {
    return { posts: [] };
  }

  const { data: rows, error } = await client
    .from('posts')
    .select(POST_CARD_COLUMNS)
    .eq('author_id', current.author_id)
    .eq('status', 'open')
    .neq('id', current.id)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message });
  }

  return { posts: (rows ?? []).map(mapRowToPostCard) };
});
