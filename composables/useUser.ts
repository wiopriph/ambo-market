import { useApi } from '~/composables/useApi';
import type { ProfileUpdateInput, UserProfile } from '~/types/user';


export function useUser() {
  const supaUser = useSupabaseUser();
  const api = useApi();

  const currentUser = useState<UserProfile | null>('currentUser', () => null);

  const isLoggedIn = computed(() => !!supaUser.value);
  const uid = computed(() => supaUser.value?.id ?? null);

  const fetchProfile = async () => {
    if (!uid.value) {
      currentUser.value = null;

      return;
    }

    currentUser.value = await api.users.getById(uid.value);
  };

  const updateProfile = async (profileData: ProfileUpdateInput) => {
    if (!uid.value) {
      return;
    }

    currentUser.value = await api.users.update(uid.value, profileData);
  };

  return {
    currentUser,
    isLoggedIn,
    uid,

    fetchProfile,
    updateProfile,
  };
}
