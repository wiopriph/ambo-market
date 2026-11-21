import { usePosts } from '~/composables/usePosts';
import type { Location } from '~/composables/usePosts/types';


function isValidLocationData(data: any): boolean {
  return (
    data &&
        typeof data.cityId === 'string' &&
        typeof data.cityName === 'string'
  );
}


export default defineNuxtPlugin(() => {
  const locationCookie = useCookie<Location | null>('location');

  const locationData = locationCookie.value;

  const { setLocationInfo } = usePosts();

  if (locationData && isValidLocationData(locationData)) {
    setLocationInfo(locationData);
  } else {
    locationCookie.value = null;
  }
});
