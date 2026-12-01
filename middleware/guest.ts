import { useUser } from '~/composables/useUser';
import { getSafeRedirectPath } from '~/utils/authRedirect';


export default defineNuxtRouteMiddleware((to) => {
  const { isLoggedIn } = useUser();

  if (isLoggedIn.value) {
    return navigateTo(getSafeRedirectPath(to.query.redirect) ?? '/');
  }
});
