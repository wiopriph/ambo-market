<script setup lang="ts">
// h3-утилиты не автоимпортируются в компонентах - только в server/
import { setResponseHeader, setResponseStatus } from 'h3';
import { useApi } from '~/composables/useApi';
import { usePostContact } from '~/composables/usePostContact';
import { useUser } from '~/composables/useUser';
import {
  CLICK_AD_PHOTO,
  CLICK_REPORT_AD,
  CLICK_SELLER_ALL_POSTS,
  CLICK_SELLER_POST,
} from '~/constants/analytics-events';
import { getBrandName, getCategoryName, getSubcategoryName } from '~/constants/categories';
import { POST_STATUSES } from '~/constants/post-statuses';
import { formatAttributeValue, getProductAttributeFields } from '~/constants/productAttributes';
import { PRODUCT_SEO } from '~/constants/seoProductMeta';
import type { PostCard } from '~/types/post';
import { getApiErrorStatus } from '~/utils/apiError';
import formatCurrency from '~/utils/formatCurrency';
import { formatFullDate } from '~/utils/formatDate';
import { getPostRoute } from '~/utils/getPostRoute';
import { getListingRoute, getRootBreadcrumb, type ListingBreadcrumb } from '~/utils/listingNav';
import { fillTemplate } from '~/utils/listingSeo';
import { buildPostDescription } from '~/utils/postDescription';
import { buildPostSchema } from '~/utils/postSchema';


type BreadcrumbDepth = 'category' | 'subcategory' | 'brand';

const props = withDefaults(defineProps<{
  breadcrumbDepth?: BreadcrumbDepth;
}>(), {
  breadcrumbDepth: 'category',
});

const { pushEvent } = useAnalyticsEvent();

const route = useRoute();
const api = useApi();

const postId = computed(() => `${route.params.productId}`);

const { data: product, error } = await useAsyncData(
  () => `post-${route.params.productId}`,
  async () => {
    try {
      return await api.posts.getById(postId.value);
    } catch (fetchError) {
      const isNotFound = getApiErrorStatus(fetchError) === 404;

      throw createError({
        statusCode: isNotFound ? 404 : 500,
        statusMessage: isNotFound ? 'Not found' : 'Failed to load product data',
        fatal: true,
      });
    }
  },
);

// useAsyncData не пробрасывает ошибку из обработчика наружу, а кладёт её в error.
// Без этого ре-throw страница отрендерилась бы с пустыми данными и кодом 200.
if (error.value) {
  throw createError(error.value);
}

const RELATED_BLOCK_SIZE = 4;
// похожих берём с запасом: из них убираются объявления, уже показанные в блоке продавца
const RECOMMENDED_FETCH_LIMIT = RELATED_BLOCK_SIZE * 2;

const { data: recommendedPosts } = await useAsyncData(
  () => `recommendedPosts-${route.params.productId}`,
  async () => (await api.posts.getRecommended(postId.value, RECOMMENDED_FETCH_LIMIT)).posts,
  { watch: [() => route.params] },
);

const { data: sellerPosts } = await useAsyncData(
  () => `sellerPosts-${route.params.productId}`,
  async () => (await api.posts.getSellerPosts(postId.value, RELATED_BLOCK_SIZE)).posts,
  { watch: [() => route.params] },
);

const post = computed(() => product.value?.post);
const seller = computed(() => product.value?.user);

const categoryId = computed(() => post.value?.categoryId ?? '');
const subcategoryId = computed(() => post.value?.subcategoryId ?? '');
const brandId = computed(() => post.value?.brandId ?? '');

const postCategoryName = computed(() => getCategoryName(categoryId.value));
const postSubcategoryName = computed(() => getSubcategoryName(categoryId.value, subcategoryId.value));
const postBrandName = computed(() => getBrandName(categoryId.value, subcategoryId.value, brandId.value));

const postCityId = computed(() => post.value?.location?.cityId ?? 'all');
const postCityName = computed(() => post.value?.location?.cityName);

// Канонический путь собирается из данных поста: если запрошенный URL не совпал
// (устаревшая ссылка, у поста сменились категория или город) - отдаём 301.
//
// ВАЖНО: navigateTo обязан вызываться здесь, в scope setup, а не внутри обработчика
// useAsyncData. Там после первого await теряется асинхронный контекст Nuxt, navigateTo
// падает с "nuxt instance unavailable", и это исключение ловил catch того же обработчика,
// превращая любой неканонический URL в 500 вместо 301.
const canonicalRoute = computed(() => getPostRoute({
  productId: post.value?.id ?? '',
  brandId: post.value?.brandId,
  subcategoryId: post.value?.subcategoryId,
  categoryId: post.value?.categoryId ?? '',
  cityId: postCityId.value,
}));

const isCanonicalUrl = computed(() => route.name === canonicalRoute.value.name &&
  Object.entries(canonicalRoute.value.params).every(([key, value]) => route.params[key] === value));

if (post.value && !isCanonicalUrl.value) {
  await navigateTo(canonicalRoute.value, { redirectCode: 301 });
}

const isRemoved = computed(() => post.value?.status === POST_STATUSES.REMOVED);

// удалённое объявление: HTTP 410 Gone + X-Robots-Tag - из индекса такой URL
// вылетает быстрее, чем с 404; людям вместо ошибки - страница с похожими
if (import.meta.server && isRemoved.value) {
  const event = useRequestEvent();

  if (event) {
    setResponseStatus(event, 410);
    setResponseHeader(event, 'X-Robots-Tag', 'noindex');
  }
}

const formattedPrice = computed(() => formatCurrency(`${post.value?.price}`));
const formattedDate = computed(() => (post.value?.createdAt ? formatFullDate(post.value.createdAt, 'pt') : ''));

const productImages = computed(() => {
  const images = post.value?.images?.filter(Boolean) ?? [];

  if (images.length) {
    return images;
  }

  return post.value?.preview ? [post.value.preview] : [];
});

const trackPhotoClick = () => pushEvent(CLICK_AD_PHOTO, { 'product_id': postId.value });

// категория, город и дата уже есть в крошках и мета-строке: здесь только атрибуты товара
const productDetails = computed(() => {
  const attributes = post.value?.attributes ?? {};

  return getProductAttributeFields(categoryId.value, subcategoryId.value)
    .map(field => ({
      label: field.label,
      value: formatAttributeValue(field, attributes[field.key]),
      icon: 'i-lucide-list-checks',
    }))
    .filter(item => item.value);
});

const isPostOpen = computed(() => post.value?.status === POST_STATUSES.OPEN);
const isPostUnavailable = computed(() => !isPostOpen.value);

const statusLabel = computed(() => {
  if (isPostOpen.value) {
    return '';
  }

  return post.value?.status === POST_STATUSES.HOLD ? 'Em espera' : 'Fechado';
});

const statusColor = computed(() => (post.value?.status === POST_STATUSES.HOLD ? 'warning' : 'neutral'));

const sellerPostsList = computed(() => sellerPosts.value ?? []);

const recommendedPostsList = computed(() => {
  const sellerPostIds = new Set(sellerPostsList.value.map(sellerPost => sellerPost.id));

  return (recommendedPosts.value ?? [])
    .filter(recommendedPost => !sellerPostIds.has(recommendedPost.id))
    .slice(0, RELATED_BLOCK_SIZE);
});

const sellerProfileRoute = computed(() => (seller.value?.id ?
  { name: 'user-userId-status', params: { userId: seller.value.id } } :
  undefined));

// ссылка на профиль нужна, только если у продавца есть объявления сверх показанных
const sellerMorePostsLabel = computed(() => {
  const activeCount = seller.value?.activePostsCount ?? 0;
  const otherPostsCount = activeCount - (isPostOpen.value ? 1 : 0);

  return otherPostsCount > sellerPostsList.value.length ? `Ver todos (${otherPostsCount})` : '';
});

const sellerMorePostsRoute = computed(() => (sellerMorePostsLabel.value ? sellerProfileRoute.value : undefined));

const onSellerPostClick = (sellerPost: PostCard) => {
  pushEvent(CLICK_SELLER_POST, { 'product_id': sellerPost.id, 'source_product_id': postId.value });
};

const onSellerAllPostsClick = () => {
  pushEvent(CLICK_SELLER_ALL_POSTS, { 'seller_id': seller.value?.id, 'source_product_id': postId.value });
};

const categoryRoute = computed(() => getListingRoute({ cityId: postCityId.value, categoryId: categoryId.value }));

const seo = computed(() => {
  const entry = PRODUCT_SEO[categoryId.value]?.[postCityName.value ? 'city' : 'everywhere'];

  const title = entry ?
    fillTemplate(entry.title, {
      title: post.value?.title ?? '',
      city: postCityName.value ?? '',
      category: postCategoryName.value,
    }) :
    (post.value?.title ?? '');

  const description = buildPostDescription({
    description: post.value?.description,
    title: post.value?.title,
    city: postCityName.value,
  });
  // полноразмерное фото (до 1920px): превью 360px слишком мелкое для og:image
  const image = post.value?.images?.[0] || post.value?.preview || '';

  return { title, description, image };
});

const title = computed(() => seo.value.title);

const meta = computed(() => {
  const tags = [
    { key: 'description', name: 'description', content: seo.value.description },
    { key: 'og:type', property: 'og:type', content: 'product' },
    { key: 'og:title', property: 'og:title', content: seo.value.title },
    { key: 'og:description', property: 'og:description', content: seo.value.description },
    { key: 'twitter:card', name: 'twitter:card', content: 'summary_large_image' },
    { key: 'twitter:title', property: 'twitter:title', content: seo.value.title },
    { key: 'twitter:description', property: 'twitter:description', content: seo.value.description },
  ];

  // удалённые и hold-посты не индексируем; статусы необратимые/карантинные,
  // мерцания index/noindex тут нет
  if (isRemoved.value || post.value?.status === POST_STATUSES.HOLD) {
    tags.push({ key: 'robots', name: 'robots', content: 'noindex, follow' });
  }

  // без фото тег не ставим - сработает глобальный дефолт из plugins/seo.ts
  if (seo.value.image) {
    tags.push(
      { key: 'og:image', property: 'og:image', content: seo.value.image },
      { key: 'twitter:image', property: 'twitter:image', content: seo.value.image },
    );
  }

  return tags;
});

// глубина крошек задаётся маршрутом: по ней страница знает, какие уровни есть в URL
const breadcrumbsList = computed(() => {
  const location = { cityId: postCityId.value, categoryId: categoryId.value };
  const breadcrumbs: ListingBreadcrumb[] = [
    getRootBreadcrumb(postCityId.value),
    { title: postCategoryName.value, to: getListingRoute(location) },
  ];

  if (props.breadcrumbDepth !== 'category') {
    breadcrumbs.push({
      title: postSubcategoryName.value,
      to: getListingRoute({ ...location, subcategoryId: subcategoryId.value }),
    });
  }

  if (props.breadcrumbDepth === 'brand') {
    breadcrumbs.push({
      title: postBrandName.value,
      to: getListingRoute({ ...location, subcategoryId: subcategoryId.value, brandId: brandId.value }),
    });
  }

  breadcrumbs.push({ title: `${post.value?.title}` });

  return breadcrumbs;
});

const breadcrumbItems = computed(() => breadcrumbsList.value.map(item => ({
  label: item.title,
  to: item.to,
})));

const { absoluteUrl, breadcrumbList, jsonLdScript } = useJsonLd();

const postSchema = computed(() => (post.value ?
  buildPostSchema({
    post: post.value,
    url: absoluteUrl(canonicalRoute.value),
    categoryName: postCategoryName.value,
    subcategoryName: postSubcategoryName.value,
    brandName: brandId.value ? postBrandName.value : undefined,
    cityName: postCityName.value ?? undefined,
    seller: seller.value && sellerProfileRoute.value ?
      {
        id: seller.value.id ?? undefined,
        name: seller.value.name ?? undefined,
        url: absoluteUrl(sellerProfileRoute.value),
      } :
      undefined,
  }) :
  []));

const script = computed(() => [jsonLdScript(...postSchema.value, breadcrumbList(breadcrumbsList.value))]);

useHead({ title: title.value, meta: meta.value, script: script.value });

const { uid } = useUser();

const isOwnerUser = computed(() => uid.value === seller.value?.id);

// счётчик просмотров: пингуем один раз на каждый открытый пост (не считаем владельца)
if (import.meta.client) {
  watch(
    () => post.value?.id,
    (id) => {
      if (id && !isOwnerUser.value) {
        api.posts.trackView(id).catch(() => {});
      }
    },
    { immediate: true },
  );
}

const postTitle = computed(() => post.value?.title);

const {
  revealedPhone,
  isContactLoading,
  showContact,
  phoneLink,
  whatsappLink,
  trackWhatsapp,
  trackCall,
  isChatLoading,
  openChat,
} = usePostContact(postId, postTitle);

const hasContact = computed(() => seller.value?.hasContact ?? false);

const isClosePostModalVisible = ref(false);

const openClosePostModal = () => {
  isClosePostModalVisible.value = true;
};

const closeClosePostModal = () => {
  isClosePostModalVisible.value = false;
};

const markPostClosed = () => {
  if (product.value?.post) {
    product.value.post.status = POST_STATUSES.CLOSED;
  }
};

const isReportModalVisible = ref(false);
const isReported = ref(false);

onMounted(() => {
  isReported.value = !!localStorage.getItem(`reported:${postId.value}`);
});

const openReport = () => {
  pushEvent(CLICK_REPORT_AD, { 'product_id': postId.value });
  isReportModalVisible.value = true;
};

const closeReport = () => {
  isReportModalVisible.value = false;
};

const onReported = () => {
  isReported.value = true;
  localStorage.setItem(`reported:${postId.value}`, '1');
};

const contactActions = computed(() => ({
  isOwner: isOwnerUser.value,
  canClose: isPostOpen.value,
  hasContact: hasContact.value,
  isUnavailable: isPostUnavailable.value,
  revealedPhone: revealedPhone.value,
  phoneLink: phoneLink.value,
  whatsappLink: whatsappLink.value,
  isContactLoading: isContactLoading.value,
  isChatLoading: isChatLoading.value,
}));

const summary = computed(() => ({
  postId: postId.value,
  title: post.value?.title ?? null,
  price: formattedPrice.value,
  cityName: postCityName.value,
  date: formattedDate.value,
  viewsCount: post.value?.viewsCount ?? null,
}));
</script>

<template>
  <div class="space-y-8 pb-20 lg:pb-0">
    <UBreadcrumb
      :items="breadcrumbItems"
      class="mb-4 overflow-x-auto"
    />

    <ProductRemovedNotice
      v-if="isRemoved"
      :categoryName="postCategoryName"
      :categoryRoute="categoryRoute"
    />

    <section v-else-if="post && seller">
      <!--
        один DOM на оба экрана: на мобилке колонка идёт по order (фото, цена, описание,
        продавец), на десктопе aside становится закреплённой карточкой справа
      -->
      <div class="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-x-8">
        <ProductGallery
          :images="productImages"
          :title="post.title"
          :statusLabel="statusLabel"
          :statusColor="statusColor"
          class="order-1 lg:col-start-1 lg:row-start-1"
          @photo-click="trackPhotoClick"
        />

        <aside class="contents lg:sticky lg:top-16 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:flex lg:flex-col lg:gap-5 lg:rounded-xl lg:border lg:border-default lg:p-5">
          <ProductSummary
            v-bind="summary"
            class="order-2"
          />

          <ProductSellerCard
            :seller="seller"
            :profileRoute="sellerProfileRoute"
            class="order-4"
          >
            <div class="hidden flex-col gap-2 lg:flex">
              <ProductContactActions
                v-bind="contactActions"
                layout="sidebar"
                @chat="openChat"
                @close-post="openClosePostModal"
                @show-contact="showContact"
                @call="trackCall"
                @whatsapp="trackWhatsapp"
              />
            </div>
          </ProductSellerCard>

          <ProductSafetyTips
            :canReport="!isOwnerUser"
            :isReported="isReported"
            class="order-5"
            @report="openReport"
          />
        </aside>

        <ProductDescription
          :description="post.description"
          :details="productDetails"
          class="order-3 lg:col-start-1 lg:row-start-2"
        />
      </div>

      <!-- высота как у нижней навигации: панель занимает её место -->
      <div class="fixed inset-x-0 bottom-0 z-20 border-t border-default bg-default pb-[env(safe-area-inset-bottom)] lg:hidden">
        <div class="flex h-16 items-center gap-2 px-4">
          <ProductContactActions
            v-bind="contactActions"
            layout="bar"
            @chat="openChat"
            @close-post="openClosePostModal"
            @show-contact="showContact"
            @call="trackCall"
            @whatsapp="trackWhatsapp"
          />
        </div>
      </div>

      <LazyProductCloseModal
        v-if="isClosePostModalVisible"
        :postId="postId"
        @change-status="markPostClosed"
        @close="closeClosePostModal"
      />

      <LazyProductReportModal
        v-if="isReportModalVisible"
        :postId="postId"
        @reported="onReported"
        @close="closeReport"
      />
    </section>

    <ProductRelatedGrid
      title="Mais anúncios deste vendedor"
      :posts="sellerPostsList"
      :moreTo="sellerMorePostsRoute"
      :moreLabel="sellerMorePostsLabel"
      @select="onSellerPostClick"
      @more="onSellerAllPostsClick"
    />

    <ProductRelatedGrid
      title="Anúncios Relacionados"
      :posts="recommendedPostsList"
    />

    <div
      v-if="post"
      class="border-t border-default pt-8"
    >
      <SeoProductText
        :productTitle="post.title ?? ''"
        :category="postCategoryName"
        :price="formattedPrice"
        :city="postCityName ?? ''"
        :seller="seller?.name ?? ''"
      />
    </div>
  </div>
</template>
