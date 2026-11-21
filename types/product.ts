type Location = {
  cityId: string;
  cityName: string;
};

export type Post = {
  id: string;
  createdAt: number;
  price: number;
  description: string;
  title: string;
  categoryId: string;
  subcategoryId?: string;
  brandId?: string;
  status: 'open' | 'closed' | 'archived';
  location: Location;
  preview: string;
  images: string[];
  attributes?: Record<string, string | number | boolean>;
  viewsCount?: number | null;
};

export type User = {
  id: string;
  hasContact?: boolean;
  creationTime: string;
  name: string;
  phone?: string;
  photoURL: string;
  activePostsCount?: number;
};

export type ProductApiResponse = {
  post: Post;
  user: User;
};
