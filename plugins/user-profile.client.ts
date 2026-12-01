import { useUser } from '~/composables/useUser';


// Держит профиль в синхроне с сессией. Следим за id, а не за объектом
// пользователя: он пересоздаётся при каждом обновлении токена.
export default defineNuxtPlugin(() => {
  const { uid, fetchProfile } = useUser();

  watch(
    uid,
    async () => {
      try {
        await fetchProfile();
      } catch (error) {
        console.error('Error while fetching user profile:', error);
      }
    },
    { immediate: true },
  );
});
