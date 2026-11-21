import type { Tables } from '~/types/database.types';
import type { UserProfile } from '~/types/user';


export const PROFILE_COLUMNS = 'id, display_name, avatar_url, email, phone, created_at';

type ProfileRow = Pick<
  Tables<'profiles'>,
  'id' | 'display_name' | 'avatar_url' | 'email' | 'phone' | 'created_at'
>;

/** email и phone попадают в ответ только владельцу профиля. */
export function mapRowToUserProfile(row: ProfileRow, options: { isSelf: boolean }): UserProfile {
  return {
    id: row.id,
    name: row.display_name ?? null,
    avatarUrl: row.avatar_url ?? null,
    createdAt: row.created_at ?? null,
    ...(options.isSelf ? { email: row.email ?? null, phone: row.phone ?? null } : {}),
  };
}
