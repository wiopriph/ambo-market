import { CITIES_IDS } from '~/constants/cities';


const VALID_CITY_ID_REGEX = /^[a-zA-Z-_]+$/;

export default defineNuxtRouteMiddleware((to) => {
  const cityId = to.params.cityId as string;

  if (!VALID_CITY_ID_REGEX.test(cityId)) {
    throw createError({ statusCode: 404, statusMessage: 'Invalid city ID' });
  }

  if (!CITIES_IDS.includes(cityId)) {
    return navigateTo({ name: 'cities' });
  }
});
