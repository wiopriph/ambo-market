import { takeAuthRedirect } from '~/utils/authRedirect';


// После входа через Google или Facebook Supabase возвращает на главную.
// Досылаем пользователя туда, откуда он ушёл на вход: например, в форму объявления.
export default defineNuxtPlugin(() => {
  // читаем адрес сразу: клиент Supabase убирает код из URL после обмена на сессию
  const isAuthCallback = /[?&]code=/.test(window.location.search) ||
    window.location.hash.includes('access_token=');
  const redirectPath = takeAuthRedirect();

  if (!isAuthCallback || !redirectPath) {
    return;
  }

  const user = useSupabaseUser();

  let hasRedirected = false;

  onNuxtReady(() => {
    watch(user, (currentUser) => {
      if (currentUser && !hasRedirected) {
        hasRedirected = true;
        navigateTo(redirectPath, { replace: true });
      }
    }, { immediate: true });
  });
});
