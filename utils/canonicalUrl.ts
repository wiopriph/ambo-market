import { resolveBaseUrl } from './baseUrl';


/**
 * Канонический адрес страницы: без хвостового слэша, `/all` как дубль главной
 * ведёт на `/`, из query остаётся только page и только при page > 1.
 * Одна функция для canonical и для rel="prev"/"next", чтобы адреса совпадали.
 */
export function buildCanonicalUrl(baseUrl: string | undefined, routePath: string, page?: number): string {
  const base = resolveBaseUrl(baseUrl);
  const trimmedPath = routePath !== '/' ? routePath.replace(/\/$/, '') : '/';
  const path = trimmedPath === '/all' ? '/' : trimmedPath;
  const pageSuffix = Number.isInteger(page) && Number(page) > 1 ? `?page=${page}` : '';

  return `${base}${path}${pageSuffix}`;
}
