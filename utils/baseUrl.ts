const DEFAULT_BASE_URL = 'https://ambo.market';

/** Базовый адрес сайта без хвостового слэша; пустой конфиг заменяется продовым доменом. */
export function resolveBaseUrl(baseUrl: string | undefined): string {
  return (baseUrl || DEFAULT_BASE_URL).replace(/\/$/, '');
}
