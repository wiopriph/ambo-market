import type { Filters, Location, InitializeFilters } from './types';
import { DEFAULT_LOCATION, MAX_POSTS_PER_PAGE } from './constants';
import { DEFAULT_FILTERS } from '~/constants/filters';
import { useApi } from '~/composables/useApi';
import getObjectDifferences from '~/utils/getObjectDifferences';
import { getCityById } from '~/constants/cities';


export function usePosts() {
  const api = useApi();

  const locationCookie = useCookie<Location>('location', {
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  });

  const location = useState<Location>('location', () => DEFAULT_LOCATION);
  const locationName = computed(() => location.value.cityName);

  const cityId = computed(() => location.value.cityId || 'all');
  const isPriorityCity = computed(() => cityId.value !== 'all');

  const setLocationInfo = (locationData: Location) => {
    location.value = locationData;
    locationCookie.value = locationData;
  };

  const setCity = (nextCityId: string) => {
    const city = getCityById(nextCityId || 'all') ?? getCityById('all');

    if (city) {
      setLocationInfo({
        cityId: city.id,
        cityName: city.name,
      });
    }
  };

  const filters = useState<Filters>('filters', () => ({ ...DEFAULT_FILTERS }));
  // атрибутные фильтры: { attr_fuel: 'diesel,gasoline', attr_year_min: '2015' }
  const attrs = useState<Record<string, string>>('attrFilters', () => ({}));
  const currentFilters = computed(() => getObjectDifferences(filters.value, DEFAULT_FILTERS));
  const hasActiveFilters = computed(() =>
    !!Object.keys(currentFilters.value).length || !!Object.keys(attrs.value).length);

  const getFilter = <K extends keyof Filters>(name: K): Filters[K] => filters.value[name];

  const initializeFilters = (data: InitializeFilters) => {
    categoryId.value = data.categoryId;
    subcategoryId.value = data.subcategoryId;
    brandId.value = data.brandId;

    page.value = data.page || 1;
    filters.value = data.filters;
    attrs.value = data.attrs ?? {};
  };


  const page = useState<number>('page', () => 1);
  const categoryId = useState<string>('categoryId', () => '');
  const subcategoryId = useState<string>('subcategoryId', () => '');
  const brandId = useState<string>('brandId', () => '');


  const isLoading = useState<boolean>('isLoading', () => false);


  const fetchPosts = async () => {
    isLoading.value = true;

    try {
      return await api.posts.search({
        categoryId: categoryId.value,
        subcategoryId: subcategoryId.value,
        brandId: brandId.value,
        cityId: cityId.value,
        minPrice: filters.value.minPrice,
        maxPrice: filters.value.maxPrice,
        search: filters.value.q,
        page: page.value,
        limit: MAX_POSTS_PER_PAGE,
        ...attrs.value,
      });
    } catch (error) {
      console.error('Error while getting posts:', error);
    } finally {
      isLoading.value = false;
    }
  };

  return {
    location,
    locationName,
    setLocationInfo,
    setCity,

    cityId,
    isPriorityCity,

    filters,
    attrs,
    currentFilters,
    hasActiveFilters,
    getFilter,
    initializeFilters,

    page,
    categoryId,
    subcategoryId,
    brandId,

    isLoading,

    fetchPosts,
  };
}
