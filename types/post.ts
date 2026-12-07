export type PostStatus = 'open' | 'hold' | 'closed' | 'removed';

export type PostLocation = {
  cityId: string;
  cityName: string | null;
};

export type PostAttributes = Record<string, string | number | boolean>;

/** Объявление в списках: поиск, избранное, профиль, блоки на странице объявления. */
export type PostCard = {
  id: string;
  categoryId: string | null;
  subcategoryId: string | null;
  brandId: string | null;
  title: string | null;
  description: string | null;
  price: number | null;
  status: PostStatus | null;
  preview: string | null;
  location: PostLocation;
  createdAt: string | null;
  authorId: string | null;
};

/** Объявление целиком: страница объявления. */
export type Post = PostCard & {
  images: string[];
  attributes: PostAttributes | null;
  viewsCount: number | null;
};

export type PostSeller = {
  id: string | null;
  name: string | null;
  avatarUrl: string | null;
  createdAt: string | null;
  // сам номер отдаёт только /api/posts/:id/contact
  hasContact: boolean;
  activePostsCount: number;
};

export type PostPageResponse = {
  post: Post;
  user: PostSeller;
};

export type PostsSearchResponse = {
  posts: PostCard[];
  resultsCount: number;
  page: number;
};

export type PostsListResponse = {
  posts: PostCard[];
};

export type ImageInput = {
  base64: string;
  mimeType: string;
};

export type CreatePostInput = {
  id?: string;
  categoryId: string;
  subcategoryId?: string;
  brandId?: string;
  title: string;
  description?: string;
  price: number | string;
  location: { cityId?: string; cityName?: string };
  images: ImageInput[];
  preview?: ImageInput | null;
  attributes?: Record<string, unknown>;
};
