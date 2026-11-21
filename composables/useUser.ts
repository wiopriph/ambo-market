import { useApi } from '~/composables/useApi';
import type { ProfileUpdateInput, UserProfile } from '~/types/user';


export function useUser() {
  const supaUser = useSupabaseUser();
  const api = useApi();

  const currentUser = useState<UserProfile | null>('currentUser', () => null);
  const isInitialized = useState<boolean>('userStoreInitialized', () => false);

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

  if (import.meta.client && !isInitialized.value) {
    isInitialized.value = true;

    watch(
      supaUser,
      async (user) => {
        if (!user) {
          currentUser.value = null;

          return;
        }

        try {
          await fetchProfile();
        } catch (error) {
          console.error('Error while fetching user profile:', error);
        }
      },
      { immediate: true },
    );
  }

  return {
    currentUser,
    isLoggedIn,
    uid,

    fetchProfile,
    updateProfile,
  };
}
