import { usePosts } from '~/composables/usePosts';
import { MAX_POSTS_PER_PAGE } from '~/composables/usePosts/constants';
import { buildListingBreadcrumbs, getListingPills } from '~/utils/listingNav';
import { resolveListingSeo, type ListingSeoInput } from '~/utils/listingSeo';


type ListingPageOptions = {
  scope: ListingSeoInput['scope'];
  // главная дополняет разметку сущностями Organization и WebSite
  extraJsonLd?: object[];
};

/**
 * Общая логика пяти листингов: главная, город, категория, подкатегория, бренд.
 * Возвращает промис: страница делает `await useListingPage(...)`, чтобы SSR дождался объявлений.
 */
export function useListingPage({ scope, extraJsonLd = [] }: ListingPageOptions) {
  const route = useRoute();
  const { cityId, locationName, isPriorityCity, page, isLoading, fetchPosts, getFilter } = usePosts();
  const { productItemList, jsonLdScript } = useJsonLd();

  const categoryId = computed(() => (route.params.categoryId as string | undefined) || undefined);
  const subcategoryId = computed(() => (route.params.subcategoryId as string | undefined) || undefined);
  const brandId = computed(() => (route.params.brandId as string | undefined) || undefined);

  const location = computed(() => ({
    cityId: cityId.value,
    categoryId: categoryId.value,
    subcategoryId: subcategoryId.value,
    brandId: brandId.value,
  }));

  const searchQuery = computed(() => getFilter('q'));

  const seo = computed(() => resolveListingSeo({
    scope,
    cityName: locationName.value,
    isCitySelected: isPriorityCity.value,
    searchQuery: searchQuery.value,
    categoryId: categoryId.value,
    subcategoryId: subcategoryId.value,
    brandId: brandId.value,
  }));

  const breadcrumbs = computed(() => (scope === 'catalog' ?
    buildListingBreadcrumbs(location.value, searchQuery.value) :
    []));

  // у бренда следующего уровня нет
  const pills = computed(() => (brandId.value ? [] : getListingPills(location.value)));

  const request = useAsyncData(
    () => `posts:${route.fullPath}`,
    () => fetchPosts(),
    { watch: [() => [route.query, route.params]] },
  );

  const posts = computed(() => request.data.value?.posts ?? []);

  const totalPages = computed(() => Math.ceil((request.data.value?.resultsCount ?? 0) / MAX_POSTS_PER_PAGE));

  // BreadcrumbList рендерит UIBreadcrumbs, здесь только ItemList и сущности страницы.
  // Всё, что требует контекста Nuxt, вызывается до await: после него контекст теряется.
  useHead({
    title: () => seo.value.title,
    meta: [
      { key: 'og:title', property: 'og:title', content: () => seo.value.title },
      { key: 'twitter:title', property: 'twitter:title', content: () => seo.value.title },
      { key: 'description', name: 'description', content: () => seo.value.description },
      { key: 'og:description', property: 'og:description', content: () => seo.value.description },
      { key: 'twitter:description', property: 'twitter:description', content: () => seo.value.description },
    ],
    script: computed(() => {
      const entities = [...extraJsonLd, ...(posts.value.length ? [productItemList(posts.value)] : [])];

      return entities.length ? [jsonLdScript(...entities)] : [];
    }),
  });

  const scrollToTopOnLoad = useScrollToTopOnLoad(isLoading);

  const state = {
    cityId,
    categoryId,
    subcategoryId,
    brandId,
    seo,
    breadcrumbs,
    pills,
    posts,
    page,
    totalPages,
    isLoading,
    scrollToTopOnLoad,
  };

  return request.then(() => state);
}
