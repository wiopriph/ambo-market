export interface Filters {
  q: string;
  minPrice: number | string;
  maxPrice: number | string;
}

export interface Location {
  cityId: string;
  cityName: string;
}

export interface InitializeFilters {
  filters: Filters;
  page: number;
  categoryId: string;
  subcategoryId: string;
  brandId: string;
  // атрибутные фильтры в формате query-параметров: { attr_fuel: 'diesel,gasoline', attr_year_min: '2015' }
  attrs: Record<string, string>;
}

