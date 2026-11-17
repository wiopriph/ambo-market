import type { SupabaseClient } from '@supabase/supabase-js';
import { ACTIVE_POST_STATUSES, DUPLICATE_WINDOW_MS, isRepeatOfPost } from '../../utils/postDraft';


type PostDraft = {
  authorId: string;
  requestedId: string | null;
  title: string;
  price: number;
  categoryId: string;
};

type ExistingPostLookup = {
  existingId: string | null;
  isRequestedIdFree: boolean;
};

/**
 * Ищет объявление, которое уже создано этой же отправкой: по id черновика
 * (повтор после потерянного ответа или перезагрузки) и по содержимому
 * (форма заполнена заново). Ошибки запросов не блокируют публикацию.
 */
export async function findExistingPost(
  client: SupabaseClient,
  draft: PostDraft,
  now = Date.now(),
): Promise<ExistingPostLookup> {
  let isRequestedIdFree = true;

  if (draft.requestedId) {
    const { data: sameIdPost } = await client
      .from('posts')
      .select('id, author_id, title, status')
      .eq('id', draft.requestedId)
      .maybeSingle();

    if (sameIdPost) {
      if (isRepeatOfPost(sameIdPost, draft)) {
        return { existingId: sameIdPost.id, isRequestedIdFree: false };
      }

      isRequestedIdFree = false;
    }
  }

  const { data: recentPosts } = await client
    .from('posts')
    .select('id')
    .eq('author_id', draft.authorId)
    .eq('title', draft.title)
    .eq('price', draft.price)
    .eq('category_id', draft.categoryId)
    .in('status', ACTIVE_POST_STATUSES)
    .gte('created_at', new Date(now - DUPLICATE_WINDOW_MS).toISOString())
    .order('created_at', { ascending: false })
    .limit(1);

  return { existingId: recentPosts?.[0]?.id ?? null, isRequestedIdFree };
}
