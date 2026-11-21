import type { PostCard } from './post';


export type ChatPeer = {
  id: string | null;
  name: string | null;
  avatarUrl: string | null;
};

export type ChatMessage = {
  id: string;
  body: string;
  createdAt: string;
  isMine: boolean;
  readAt: string | null;
};

export type ChatListItem = {
  id: string;
  createdAt: string;
  lastMessageAt: string | null;
  peer: ChatPeer;
  post: {
    id: string;
    title: string | null;
    preview: string | null;
    price: number | null;
    status: string | null;
  } | null;
  lastMessage: { body: string; createdAt: string; isMine: boolean } | null;
  unreadCount: number;
};

export type ChatDetail = {
  id: string;
  peer: ChatPeer;
  post: Pick<
    PostCard,
    'id' | 'title' | 'preview' | 'price' | 'status' | 'categoryId' | 'subcategoryId' | 'brandId' | 'location'
  > | null;
  messages: ChatMessage[];
};
