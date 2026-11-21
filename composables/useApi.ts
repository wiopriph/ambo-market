import type { ChatDetail, ChatListItem, ChatMessage } from '~/types/chat';
import type {
  CreatePostInput,
  PostCard,
  PostPageResponse,
  PostsListResponse,
  PostsSearchResponse,
} from '~/types/post';
import type { ProfileUpdateInput, UserProfile } from '~/types/user';


export type PostsSearchParams = {
  categoryId?: string;
  subcategoryId?: string;
  brandId?: string;
  cityId?: string;
  minPrice?: number | string;
  maxPrice?: number | string;
  search?: string;
  page?: number;
  limit?: number;
  [attrParam: `attr_${string}`]: string;
};

export type ReportInput = {
  reason: string;
  comment: string;
  honeypot: string;
};

export type FeedbackInput = {
  message: string;
  contact: string;
  type: string;
  pageUrl: string;
  honeypot: string;
};

const isFilled = (value: unknown) => value !== undefined && value !== null && value !== '';

/**
 * Все запросы к /api в одном месте. Вызывать в setup: на сервере
 * useRequestFetch пробрасывает cookie сессии во внутренние запросы.
 */
export function useApi() {
  const request = useRequestFetch();

  return {
    posts: {
      search: (params: PostsSearchParams) => request<PostsSearchResponse>('/api/posts/search', {
        params: Object.fromEntries(Object.entries(params).filter(([, value]) => isFilled(value))),
      }),
      getById: (postId: string) => request<PostPageResponse>(`/api/posts/${postId}`),
      getRecommended: (postId: string, limit: number) =>
        request<PostsListResponse>(`/api/posts/${postId}/recommended`, { params: { limit } }),
      getSellerPosts: (postId: string, limit: number) =>
        request<PostsListResponse>(`/api/posts/${postId}/seller-posts`, { params: { limit } }),
      getContact: (postId: string) => request<{ phone: string }>(`/api/posts/${postId}/contact`),
      trackView: (postId: string) => request<{ ok: boolean }>(`/api/posts/${postId}/view`, { method: 'POST' }),
      create: (body: CreatePostInput) => request<{ id: string }>('/api/posts', { method: 'POST', body }),
      close: (postId: string) =>
        request<{ success: boolean; status: string }>(`/api/posts/${postId}/close`, { method: 'POST' }),
      report: (postId: string, body: ReportInput) =>
        request<{ ok: boolean }>(`/api/posts/${postId}/report`, { method: 'POST', body }),
    },

    users: {
      getById: (userId: string) => request<UserProfile>(`/api/users/${userId}`),
      getPosts: (userId: string, status?: string) =>
        request<PostCard[]>(`/api/users/${userId}/posts`, { params: status ? { status } : {} }),
      update: (userId: string, body: ProfileUpdateInput) =>
        request<UserProfile>(`/api/users/${userId}`, { method: 'PATCH', body }),
    },

    favorites: {
      getIds: () => request<{ ids: string[] }>('/api/favorites/ids'),
      list: () => request<{ posts: PostCard[]; resultsCount: number }>('/api/favorites'),
      add: (postId: string) => request<{ ok: boolean }>(`/api/favorites/${postId}`, { method: 'POST' }),
      remove: (postId: string) => request<{ ok: boolean }>(`/api/favorites/${postId}`, { method: 'DELETE' }),
    },

    chats: {
      list: () => request<{ chats: ChatListItem[] }>('/api/chats'),
      getById: (chatId: string) => request<ChatDetail>(`/api/chats/${chatId}`),
      open: (postId: string) => request<{ id: string }>('/api/chats', { method: 'POST', body: { postId } }),
      sendMessage: (chatId: string, body: string) =>
        request<ChatMessage>(`/api/chats/${chatId}/messages`, { method: 'POST', body: { body } }),
      markRead: (chatId: string) => request<{ ok: boolean }>(`/api/chats/${chatId}/read`, { method: 'POST' }),
      getUnreadCount: () => request<{ count: number }>('/api/chats/unread-count'),
    },

    feedback: {
      send: (body: FeedbackInput) => request<{ ok: boolean }>('/api/feedback', { method: 'POST', body }),
    },
  };
}
