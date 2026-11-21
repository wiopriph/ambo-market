import { getBrandName, getCategoryName, getSubcategoryName } from '~/constants/categories';
import { BRAND_SEO } from '~/constants/seoBrandMeta';
import { CATEGORY_SEO } from '~/constants/seoCategoryMeta';
import { CITY_SEO, HOME_SEO, SEARCH_SEO, type LocalizedSeo, type SeoEntry } from '~/constants/seoListingMeta';
import { SUBCATEGORY_SEO } from '~/constants/seoSubcategoryMeta';


export type ListingSeoInput = {
  // страница города и главная делят логику, но не тексты
  scope: 'home' | 'city' | 'catalog';
  cityName: string;
  isCitySelected: boolean;
  searchQuery?: string;
  categoryId?: string;
  subcategoryId?: string;
  brandId?: string;
};

// неизвестный плейсхолдер остаётся как есть: опечатка в словаре видна на странице
export function fillTemplate(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (placeholder, key: string) => values[key] ?? placeholder);
}

function fillEntry(entry: SeoEntry, values: Record<string, string>): SeoEntry {
  return {
    h1: fillTemplate(entry.h1, values),
    title: fillTemplate(entry.title, values),
    description: fillTemplate(entry.description, values),
  };
}

const pickLocale = (seo: LocalizedSeo, isCitySelected: boolean) => (isCitySelected ? seo.city : seo.everywhere);

function getCatalogEntry(input: ListingSeoInput): { entry?: LocalizedSeo; name: string } {
  const { categoryId = '', subcategoryId, brandId } = input;

  if (subcategoryId && brandId) {
    return {
      entry: BRAND_SEO[subcategoryId]?.[brandId],
      name: getBrandName(categoryId, subcategoryId, brandId),
    };
  }

  if (subcategoryId) {
    return {
      entry: SUBCATEGORY_SEO[categoryId]?.[subcategoryId],
      name: getSubcategoryName(categoryId, subcategoryId),
    };
  }

  return { entry: CATEGORY_SEO[categoryId], name: getCategoryName(categoryId) };
}

/** h1, title и description листинга: поиск имеет приоритет над текстом раздела. */
export function resolveListingSeo(input: ListingSeoInput): SeoEntry {
  const { scope, cityName, isCitySelected, searchQuery } = input;

  if (scope !== 'catalog') {
    const texts = scope === 'home' ? HOME_SEO : CITY_SEO;
    const entry = pickLocale(searchQuery ? texts.search : texts.listing, isCitySelected);

    return fillEntry(entry, { q: searchQuery ?? '', city: cityName });
  }

  if (searchQuery) {
    return fillEntry(pickLocale(SEARCH_SEO, isCitySelected), { q: searchQuery, city: cityName });
  }

  const { entry, name } = getCatalogEntry(input);
  const texts = entry ? pickLocale(entry, isCitySelected) : { h1: name, title: name, description: '' };

  return fillEntry(texts, { city: cityName, name });
}
