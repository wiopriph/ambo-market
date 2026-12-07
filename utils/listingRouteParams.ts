import type { RouteParamsGeneric } from 'vue-router';


const CATALOG_LEVEL_KEYS = ['categoryId', 'subcategoryId', 'brandId'];

/**
 * Параметры маршрута листинга для смены города или поиска: уровни каталога
 * берутся из текущего URL подряд, до первого отсутствующего.
 */
export function getListingRouteParams(routeParams: RouteParamsGeneric, cityId: string): Record<string, string> {
  const params: Record<string, string> = { cityId: cityId || 'all' };

  for (const key of CATALOG_LEVEL_KEYS) {
    const value = routeParams[key];

    if (!value) {
      break;
    }

    params[key] = `${value}`;
  }

  return params;
}
