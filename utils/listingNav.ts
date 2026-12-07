import type { RouteLocationRaw } from 'vue-router';
import { CATEGORIES, getBrandName, getCategoryName, getSubcategoryName } from '~/constants/categories';
import { ALL_CITIES_NAME, getCityById } from '~/constants/cities';


export type ListingBreadcrumb = { title: string; to?: RouteLocationRaw };

export type ListingPill = { title: string; shortTitle?: string; icon?: string; route: RouteLocationRaw };

export type ListingLocation = {
  cityId: string;
  categoryId?: string;
  subcategoryId?: string;
  brandId?: string;
};

/** Маршрут листинга по самому глубокому заданному уровню. */
export function getListingRoute({ cityId, categoryId, subcategoryId, brandId }: ListingLocation) {
  if (categoryId && subcategoryId && brandId) {
    return {
      name: 'cityId-categoryId-subcategoryId-brandId',
      params: { cityId, categoryId, subcategoryId, brandId },
    };
  }

  if (categoryId && subcategoryId) {
    return { name: 'cityId-categoryId-subcategoryId', params: { cityId, categoryId, subcategoryId } };
  }

  if (categoryId) {
    return { name: 'cityId-categoryId', params: { cityId, categoryId } };
  }

  return { name: 'cityId', params: { cityId } };
}

/** Первая крошка: выбранный город или вся страна. */
export function getRootBreadcrumb(cityId: string): Required<ListingBreadcrumb> {
  const cityName = cityId === 'all' ? '' : getCityById(cityId)?.name;

  return cityName ?
    { title: cityName, to: getListingRoute({ cityId }) } :
    { title: ALL_CITIES_NAME, to: { name: 'index' } };
}

/**
 * Крошки каталога: город (или вся страна), затем категория, подкатегория, бренд.
 * Последний уровень без ссылки; при поиске он становится ссылкой, а запрос - последней крошкой.
 */
export function buildListingBreadcrumbs(location: ListingLocation, searchQuery?: string): ListingBreadcrumb[] {
  const { cityId, categoryId = '', subcategoryId, brandId } = location;
  const root = getRootBreadcrumb(cityId);

  const levels: ListingBreadcrumb[] = categoryId ?
    [{ title: getCategoryName(categoryId), to: getListingRoute({ cityId, categoryId }) }] :
    [];

  if (subcategoryId) {
    levels.push({
      title: getSubcategoryName(categoryId, subcategoryId),
      to: getListingRoute({ cityId, categoryId, subcategoryId }),
    });
  }

  if (subcategoryId && brandId) {
    levels.push({
      title: getBrandName(categoryId, subcategoryId, brandId),
      to: getListingRoute({ cityId, categoryId, subcategoryId, brandId }),
    });
  }

  if (searchQuery) {
    return [root, ...levels, { title: searchQuery }];
  }

  const lastLevel = levels[levels.length - 1];

  // на главной и странице города крошка одна: без неё заголовок на десктопе прыгает между страницами
  if (!lastLevel) {
    return [{ title: root.title }];
  }

  return [root, ...levels.slice(0, -1), { title: lastLevel.title }];
}

/** Плитки следующего уровня: категории, подкатегории или бренды. */
export function getListingPills({ cityId, categoryId, subcategoryId }: ListingLocation): ListingPill[] {
  if (!categoryId) {
    return CATEGORIES.map(category => ({
      title: category.name,
      shortTitle: category.shortName,
      icon: category.icon,
      route: getListingRoute({ cityId, categoryId: category.id }),
    }));
  }

  const category = CATEGORIES.find(item => item.id === categoryId);

  if (!subcategoryId) {
    return (category?.subcategories ?? []).map(subcategory => ({
      title: subcategory.name,
      shortTitle: subcategory.shortName,
      icon: subcategory.icon,
      route: getListingRoute({ cityId, categoryId, subcategoryId: subcategory.id }),
    }));
  }

  const subcategory = category?.subcategories?.find(item => item.id === subcategoryId);

  return (subcategory?.brands ?? []).map(brand => ({
    title: brand.name,
    route: getListingRoute({ cityId, categoryId, subcategoryId, brandId: brand.id }),
  }));
}
