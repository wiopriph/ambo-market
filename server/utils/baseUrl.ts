import { resolveBaseUrl } from '~/utils/baseUrl';


export function getBaseUrl(): string {
  return resolveBaseUrl(useRuntimeConfig().public.appBaseUrl);
}
