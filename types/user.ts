import type { ImageInput } from './post';


/** Профиль, каким его видят другие; email и phone приходят только владельцу. */
export type UserProfile = {
  id: string;
  name: string | null;
  avatarUrl: string | null;
  createdAt: string | null;
  email?: string | null;
  phone?: string | null;
};

export type ProfileUpdateInput = {
  display_name?: string | null;
  phone?: string | null;
  email?: string | null;
  image?: ImageInput | null;
};
