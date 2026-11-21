<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router';
// h3-утилиты не автоимпортируются в компонентах — только в server/
import { setResponseHeader, setResponseStatus } from 'h3';
import formatCurrency from '~/utils/formatCurrency';
import { POST_STATUSES } from '~/constants/post-statuses';
import type { Post as ProductPost, ProductApiResponse, User } from '~/types/product';
import { formatFullDate } from '~/utils/formatDate';
import { useUser } from '~/composables/useUser';
import { getPostRoute } from '~/utils/getPostRoute';
import { CLICK_AD_FAVORITE, CLICK_AD_PHOTO, CLICK_CALL, CLICK_CHAT, CLICK_REPORT_AD, CLICK_WHATSAPP, VIEW_CONTACT } from '~/constants/analytics-events';
import { useFavorites } from '~/composables/useFavorites';
import { getBrandName, getCategoryName, getSubcategoryName } from '~/constants/categories';
import { formatAttributeValue, getProductAttributeFields } from '~/constants/productAttributes';


type BreadcrumbDepth = 'category' | 'subcategory' | 'brand';
type Breadcrumb = {
  title: string;
  to?: RouteLocationRaw;
};
type CarouselApi = {
  scrollTo: (index: number) => void;
};
type CarouselInstance = {
  emblaApi?: CarouselApi | { value?: CarouselApi };
};

const props = withDefaults(defineProps<{
  breadcrumbDepth?: BreadcrumbDepth;
}>(), {
  breadcrumbDepth: 'category',
});

const { pushEvent } = useAnalyticsEvent();

const route = useRoute();
const runtimeConfig = useRuntimeConfig();
const toast = useToast();

const postId = computed(() => `${route.params.productId}`);

const { data: product, error } = await useAsyncData<ProductApiResponse>(
  () => `post-${route.params.productId}`,
  async () => {
    try {
      return await $fetch<ProductApiResponse>(`/api/posts/${postId.value}`);
    } catch (error) {
      const isNotFound = error?.statusCode === 404 || error?.message === 'Post not found';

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

const { data: recommendedPosts } = await useAsyncData<ProductPost[]>(
  () => `recommendedPosts-${route.params.productId}`,
  async () => {
    const response = await $fetch<{
      posts: ProductPost[]
    }>(`/api/posts/${postId.value}/recommended`, { params: { limit: 4 } });

    return response?.posts || [];
  },
  { watch: [() => route.params] },
);

const seller = computed({
  get: () => product.value?.user,
  set: (value: User) => {
    if (product.value && product.value?.user) {
      product.value.user = value;
    }
  },
});
const post = computed(() => product.value?.post);

const categoryId = computed(() => post.value?.categoryId);
const postCategoryName = computed(() => getCategoryName(categoryId.value ?? ''));

const subcategoryId = computed(() => post.value?.subcategoryId);
const postSubcategoryName = computed(() => getSubcategoryName(categoryId.value ?? '', subcategoryId.value ?? ''));

const brandId = computed(() => post.value?.brandId);
const postBrandName = computed(() => getBrandName(categoryId.value ?? '', subcategoryId.value ?? '', brandId.value ?? ''));

const postLocation = computed(() => post.value?.location);
const postCityId = computed(() => postLocation.value?.cityId ?? 'all');
const postCityName = computed(() => postLocation.value?.cityName);

// Канонический путь собирается из данных поста: если запрошенный URL не совпал
// (устаревшая ссылка, у поста сменились категория или город) — отдаём 301.
//
// ВАЖНО: navigateTo обязан вызываться здесь, в scope setup, а не внутри обработчика
// useAsyncData. Там после первого await теряется асинхронный контекст Nuxt, navigateTo
// падает с «nuxt instance unavailable», и это исключение ловил catch того же обработчика,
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

// удалённое объявление: HTTP 410 Gone + X-Robots-Tag — из индекса такой URL
// вылетает быстрее, чем с 404; людям вместо ошибки — страница с похожими
if (import.meta.server && isRemoved.value) {
  const event = useRequestEvent();

  if (event) {
    setResponseStatus(event, 410);
    setResponseHeader(event, 'X-Robots-Tag', 'noindex');
  }
}

const formattedPrice = computed(() => formatCurrency(`${post.value?.price}`));
const formattedDate = computed(() => post.value?.createdAt ? formatFullDate(post.value?.createdAt, 'pt') : '');
const productImages = computed(() => {
  const images = post.value?.images?.filter(Boolean) ?? [];

  if (images.length) {
    return images;
  }

  return post.value?.preview ? [post.value.preview] : [];
});

const carousel = ref<CarouselInstance | null>(null);
const activeImageIndex = ref(0);
const fallbackImage = '/blog-placeholder.webp';
const carouselSlides = computed(() => productImages.value.map((url, index) => ({
  url,
  index,
  alt: post.value?.title ? `${post.value.title} — foto ${index + 1}` : `Foto ${index + 1}`,
})));
const hasGalleryImages = computed(() => carouselSlides.value.length > 0);

watch(carouselSlides, () => {
  activeImageIndex.value = 0;
});

const setActiveImage = (index: number) => {
  activeImageIndex.value = index;
};

const scrollCarouselTo = (index: number) => {
  const emblaApi = carousel.value?.emblaApi;

  if (!emblaApi) {
    return;
  }

  if ('value' in emblaApi) {
    emblaApi.value?.scrollTo(index);

    return;
  }

  emblaApi.scrollTo(index);
};

const selectImage = (index: number) => {
  // eslint-disable-next-line camelcase
  pushEvent(CLICK_AD_PHOTO, { product_id: postId.value });

  activeImageIndex.value = index;
  scrollCarouselTo(index);
};

// полноэкранный просмотр: тап по фото открывает лайтбокс на текущем кадре
const isLightboxOpen = ref(false);

const openLightbox = (index: number) => {
  // eslint-disable-next-line camelcase
  pushEvent(CLICK_AD_PHOTO, { product_id: postId.value });

  activeImageIndex.value = index;
  isLightboxOpen.value = true;
};

const { isFavorite, toggleFavorite } = useFavorites();

const favorite = computed(() => isFavorite(postId.value));

const onFavoriteClick = () => {
  pushEvent(CLICK_AD_FAVORITE, { 'product_id': postId.value });
  toggleFavorite(postId.value);
};

const breadcrumbItems = computed(() => breadcrumbsList.value.map((item) => ({
  label: item.title,
  to: item.to,
})));

const attributeDetails = computed(() => {
  const fields = getProductAttributeFields(categoryId.value, subcategoryId.value);
  const attrs = post.value?.attributes ?? {};

  return fields
    .map(field => ({
      label: field.label,
      value: formatAttributeValue(field, attrs[field.key]),
      icon: 'i-lucide-list-checks',
    }))
    .filter(item => item.value);
});

// только атрибуты товара: категория/город/дата уже есть в крошках и мета-строке
const productDetails = computed(() => attributeDetails.value.filter(item => item.value));

const sellerMemberSince = computed(() =>
  seller.value?.creationTime ? `Membro desde ${formatFullDate(seller.value.creationTime, 'pt')}` : '');

const sellerActivePosts = computed(() => {
  const activeCount = seller.value?.activePostsCount ?? 0;

  if (!activeCount) return '';

  return activeCount === 1 ? '1 anúncio ativo' : `${activeCount} anúncios ativos`;
});

const hasSellerMeta = computed(() => !!sellerMemberSince.value || !!sellerActivePosts.value);

const sellerAvatar = computed(() => ({
  src: seller.value?.photoURL,
  alt: seller.value?.name,
  text: seller.value?.name?.slice(0, 2).toUpperCase(),
}));

// телефон не приходит с постом — раскрывается по клику «Mostrar contacto»:
// защита от парсинга базы продавцов + метрика лида view_contact
const revealedPhone = ref<string | null>(null);
const isContactLoading = ref(false);

const hasContact = computed(() => seller.value?.hasContact ?? false);

const showContact = async () => {
  if (isContactLoading.value || revealedPhone.value) return;

  isContactLoading.value = true;

  try {
    const { phone } = await $fetch<{ phone: string }>(`/api/posts/${postId.value}/contact`);

    revealedPhone.value = phone;
    pushEvent(VIEW_CONTACT, { 'product_id': postId.value });
  } catch (error: any) {
    toast.add({
      title: error?.statusMessage || 'Não foi possível obter o contacto',
      color: 'error',
      icon: 'i-lucide-circle-alert',
    });
  } finally {
    isContactLoading.value = false;
  }
};

const phoneLink = computed(() => revealedPhone.value ? `tel:${revealedPhone.value}` : undefined);

const whatsappLink = computed(() => {
  const phone = revealedPhone.value?.replace(/\D/g, '');

  if (!phone) return undefined;

  const text = encodeURIComponent(
    `Olá! Vi o seu anúncio "${post.value?.title ?? ''}" no Ambo Market e tenho interesse.`,
  );

  return `https://wa.me/${phone}?text=${text}`;
});

const onWhatsappClick = () => {
  pushEvent(CLICK_WHATSAPP, { 'product_id': postId.value });
};

const onCallClick = () => {
  pushEvent(CLICK_CALL, { 'product_id': postId.value });
};

const viewsCount = computed(() => post.value?.viewsCount ?? null);
const isPostOpen = computed(() => post.value?.status === POST_STATUSES.OPEN);
const isPostUnavailable = computed(() => !isPostOpen.value);
const statusLabel = computed(() => {
  if (post.value?.status === POST_STATUSES.CLOSED) {
    return 'Fechado';
  }

  if (post.value?.status === 'archived') {
    return 'Arquivado';
  }

  if (post.value?.status === POST_STATUSES.HOLD) {
    return 'Em espera';
  }

  return 'Ativo';
});

const statusColor = computed(() => {
  if (post.value?.status === POST_STATUSES.HOLD) {
    return 'warning';
  }

  return isPostOpen.value ? 'success' : 'neutral';
});
const shareUrl = computed(() => {
  const baseUrl = runtimeConfig.public.appBaseUrl;

  if (!baseUrl) {
    return route.fullPath;
  }

  return new URL(route.fullPath, baseUrl).toString();
});

const encodedShareUrl = computed(() => encodeURIComponent(shareUrl.value));
const encodedShareText = computed(() => encodeURIComponent(`${post.value?.title || ''} ${shareUrl.value}`.trim()));

const copyShareLink = async () => {
  if (!import.meta.client || !navigator.clipboard) {
    return;
  }

  await navigator.clipboard.writeText(shareUrl.value);

  toast.add({
    title: 'Link copiado',
    color: 'success',
    icon: 'i-lucide-check',
  });
};

const recommendedPostsList = computed(() => recommendedPosts.value ?? []);

const getRecommendedPostTo = (product: ProductPost) => getPostRoute({
  cityId: product.location?.cityId ?? 'all',
  categoryId: product.categoryId,
  subcategoryId: product.subcategoryId,
  brandId: product.brandId,
  productId: product.id,
});

type ProductSeoEntry = { title: string; description: string };

const PRODUCT_SEO: Record<string, { city: ProductSeoEntry; everywhere: ProductSeoEntry }> = {
  vehicles: {
    city: {
      title: 'Comprar {title} em {city} | Veículos | Ambo Market',
      description: 'Compre {title} em {city} – carros, motas, barcos e mais. Negocie directamente com o vendedor. {description}',
    },
    everywhere: {
      title: 'Comprar {title} | Veículos | Ambo Market',
      description: 'Explore {title} à venda – carros, motas e veículos comerciais. {description}',
    },
  },
  'real-estate': {
    city: {
      title: '{title} em {city} | Imóveis | Ambo Market',
      description: 'Encontre {title} em {city} – casas, terrenos, apartamentos e imóveis comerciais. {description}',
    },
    everywhere: {
      title: '{title} | Imóveis | Ambo Market',
      description: 'Veja {title} para venda ou aluguel – imóveis em toda Angola. {description}',
    },
  },
  electronics: {
    city: {
      title: 'Comprar {title} em {city} | Eletrônicos | Ambo Market',
      description: 'À procura de {title} em {city}? Veja telemóveis, computadores, TVs e mais. {description}',
    },
    everywhere: {
      title: 'Comprar {title} | Eletrônicos | Ambo Market',
      description: 'Compre {title} no Ambo Market – smartphones, gadgets, computadores e muito mais. {description}',
    },
  },
  fashion: {
    city: {
      title: 'Comprar {title} em {city} | Moda | Ambo Market',
      description: 'Encontre {title} em {city} – roupas, calçados e acessórios com ótimos preços. {description}',
    },
    everywhere: {
      title: 'Comprar {title} | Moda | Ambo Market',
      description: 'Compre {title} – descubra ofertas de moda em toda Angola. {description}',
    },
  },
  jobs: {
    city: {
      title: '{title} em {city} | Empregos | Ambo Market',
      description: 'Vaga de emprego: {title} em {city}. Candidate-se agora ou veja outras oportunidades. {description}',
    },
    everywhere: {
      title: '{title} | Empregos | Ambo Market',
      description: 'Oferta de emprego: {title}. Encontre oportunidades de carreira em Angola. {description}',
    },
  },
  services: {
    city: {
      title: '{title} em {city} | Serviços | Ambo Market',
      description: 'Encontre {title} em {city} – serviços confiáveis para pessoas e empresas. {description}',
    },
    everywhere: {
      title: '{title} | Serviços | Ambo Market',
      description: 'Serviço oferecido: {title}. Publique ou encontre serviços de confiança em Angola. {description}',
    },
  },
  animals: {
    city: {
      title: 'Comprar {title} em {city} | Animais | Ambo Market',
      description: 'Encontre {title} em {city} – animais de estimação, gado e acessórios. {description}',
    },
    everywhere: {
      title: 'Comprar {title} | Animais | Ambo Market',
      description: '{title} – animais domésticos, exóticos ou de fazenda em toda Angola. {description}',
    },
  },
  hobby: {
    city: {
      title: 'Comprar {title} em {city} | Lazer & Passatempos | Ambo Market',
      description: 'Encontre {title} em {city} – desporto, música, jogos, coleções e mais. {description}',
    },
    everywhere: {
      title: 'Comprar {title} | Lazer & Passatempos | Ambo Market',
      description: 'Compre {title} no Ambo Market – tudo para os seus passatempos: jogos, música, desporto e artesanato. {description}',
    },
  },
  kids: {
    city: {
      title: 'Comprar {title} em {city} | Artigos Infantis | Ambo Market',
      description: 'À procura de {title} em {city}? Encontre brinquedos, roupas e artigos para bebés. {description}',
    },
    everywhere: {
      title: 'Comprar {title} | Artigos Infantis | Ambo Market',
      description: 'Compre {title} – brinquedos, roupas e muito mais para crianças em toda Angola. {description}',
    },
  },
  home: {
    city: {
      title: 'Comprar {title} em {city} | Casa & Jardim | Ambo Market',
      description: 'Encontre {title} em {city} – móveis, decoração e mais. {description}',
    },
    everywhere: {
      title: 'Comprar {title} | Casa & Jardim | Ambo Market',
      description: 'Explore {title} para sua casa. Compre ou venda móveis, ferramentas e acessórios. {description}',
    },
  },
};

const fillStr = (str: string, vars: Record<string, string>) =>
  str.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? _);

const seo = computed(() => {
  const cityKey = postCityId.value && postCityName.value ? 'city' : 'everywhere';
  const catSeo = PRODUCT_SEO[categoryId.value ?? ''];
  const entry = catSeo?.[cityKey];

  const vars = {
    title: post.value?.title ?? '',
    city: postCityName.value ?? '',
    description: (post.value?.description ?? '').replace(/[\r\n]+/g, ' '),
  };

  const title = entry ? fillStr(entry.title, vars) : (post.value?.title ?? '');
  const description = entry ? fillStr(entry.description, vars) : (post.value?.description ?? '');
  // полноразмерное фото (до 1920px) — превью 360px слишком мелкое для og:image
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

  // без фото тег не ставим — сработает глобальный дефолт из plugins/seo.ts
  if (seo.value.image) {
    tags.push(
      { key: 'og:image', property: 'og:image', content: seo.value.image },
      { key: 'twitter:image', property: 'twitter:image', content: seo.value.image },
    );
  }

  return tags;
});

const breadcrumbsList = computed(() => {
  const breadcrumbs: Breadcrumb[] = [{
    title: 'Início',
    to: {
      name: 'cityId',
      params: {
        cityId: postCityId.value,
      },
    },
  }, {
    title: postCategoryName.value,
    to: {
      name: 'cityId-categoryId',
      params: {
        categoryId: categoryId.value,
        cityId: postCityId.value,
      },
    },
  }];

  if (props.breadcrumbDepth === 'subcategory' || props.breadcrumbDepth === 'brand') {
    breadcrumbs.push({
      title: postSubcategoryName.value,
      to: {
        name: 'cityId-categoryId-subcategoryId',
        params: {
          categoryId: categoryId.value,
          subcategoryId: subcategoryId.value,
          cityId: postCityId.value,
        },
      },
    });
  }

  if (props.breadcrumbDepth === 'brand') {
    breadcrumbs.push({
      title: postBrandName.value,
      to: {
        name: 'cityId-categoryId-subcategoryId-brandId',
        params: {
          categoryId: categoryId.value,
          subcategoryId: subcategoryId.value,
          brandId: brandId.value,
          cityId: postCityId.value,
        },
      },
    });
  }

  breadcrumbs.push({ title: `${post.value?.title}` });

  return breadcrumbs;
});

const { absoluteUrl, breadcrumbList, jsonLdScript } = useJsonLd();

const CONDITION_SCHEMA: Record<string, string> = {
  new: 'https://schema.org/NewCondition',
  used: 'https://schema.org/UsedCondition',
  refurbished: 'https://schema.org/RefurbishedCondition',
};

// schema.org-подтипы для транспорта: Car/Motorcycle — точные типы,
// для остального транспорта — общий Vehicle
const VEHICLE_SCHEMA_TYPES: Record<string, string> = {
  cars: 'Car',
  motorcycles: 'Motorcycle',
  commercial: 'Vehicle',
  boats: 'Vehicle',
};

const FUEL_LABELS: Record<string, string> = {
  gasoline: 'Gasolina',
  diesel: 'Diesel',
  electric: 'Eléctrico',
  hybrid: 'Híbrido',
};

const TRANSMISSION_LABELS: Record<string, string> = {
  manual: 'Manual',
  automatic: 'Automática',
};

const productSchema = computed(() => {
  const attrs = post.value?.attributes ?? {};
  const condition = CONDITION_SCHEMA[`${attrs.condition ?? ''}`];
  const price = post.value?.price ?? 0;
  const url = absoluteUrl(canonicalRoute.value);

  const vehicleType = categoryId.value === 'vehicles' ?
    VEHICLE_SCHEMA_TYPES[subcategoryId.value ?? ''] :
    undefined;

  return {
    '@type': vehicleType ? ['Product', vehicleType] : 'Product',
    identifier: post.value?.id,
    name: post.value?.title,
    url,
    image: post.value?.images,
    description: post.value?.description,
    category: postCategoryName.value,
    ...(brandId.value ? { brand: { '@type': 'Brand', name: postBrandName.value } } : {}),
    ...(condition ? { itemCondition: condition } : {}),

    ...(vehicleType ?
      {
        ...(attrs.year ? { vehicleModelDate: `${attrs.year}` } : {}),
        ...(typeof attrs.mileage === 'number' ?
          { mileageFromOdometer: { '@type': 'QuantitativeValue', value: attrs.mileage, unitCode: 'KMT' } } :
          {}),
        ...(FUEL_LABELS[`${attrs.fuel ?? ''}`] ? { fuelType: FUEL_LABELS[`${attrs.fuel}`] } : {}),
        ...(TRANSMISSION_LABELS[`${attrs.transmission ?? ''}`] ?
          { vehicleTransmission: TRANSMISSION_LABELS[`${attrs.transmission}`] } :
          {}),
      } :
      {}),

    // без цены Offer не размечаем («preço a combinar»)
    ...(price > 0 ?
      {
        offers: {
          '@type': 'Offer',
          url,
          price,
          priceCurrency: 'AOA',
          availability: isPostOpen.value ?
            'https://schema.org/InStock' :
            'https://schema.org/SoldOut',
          itemCondition: condition,
          ...(postCityName.value ? { areaServed: { '@type': 'City', name: postCityName.value } } : {}),
          seller: {
            '@type': 'Person',
            name: seller.value?.name,
            identifier: seller.value?.id,
          },
        },
      } :
      {}),
  };
});

const EMPLOYMENT_TYPES: Record<string, string> = {
  'full-time': 'FULL_TIME',
  'part-time': 'PART_TIME',
  freelance: 'CONTRACTOR',
  internship: 'INTERN',
};

// вакансия — не товар: вместо Product размечаем JobPosting (вход в Google Jobs)
const jobPostingSchema = computed(() => {
  const attrs = post.value?.attributes ?? {};
  const employmentType = EMPLOYMENT_TYPES[`${attrs.employmentType ?? ''}`];
  const price = post.value?.price ?? 0;

  return {
    '@type': 'JobPosting',
    title: post.value?.title,
    description: post.value?.description,
    datePosted: post.value?.createdAt,
    url: absoluteUrl(canonicalRoute.value),
    ...(employmentType ? { employmentType } : {}),
    hiringOrganization: {
      '@type': 'Organization',
      name: seller.value?.name,
    },
    jobLocation: {
      '@type': 'Place',
      address: {
        '@type': 'PostalAddress',
        addressLocality: postCityName.value || 'Angola',
        addressCountry: 'AO',
      },
    },
    ...(price > 0 ?
      {
        baseSalary: {
          '@type': 'MonetaryAmount',
          currency: 'AOA',
          value: { '@type': 'QuantitativeValue', value: price, unitText: 'MONTH' },
        },
      } :
      {}),
    directApply: false,
  };
});

const realEstateListingSchema = computed(() => ({
  '@type': 'RealEstateListing',
  name: post.value?.title,
  url: absoluteUrl(canonicalRoute.value),
  datePosted: post.value?.createdAt,
}));

const isJobVacancy = computed(() => categoryId.value === 'jobs' && subcategoryId.value === 'vacancies');

const script = computed(() => [jsonLdScript(
  ...(isRemoved.value ?
    [] :
    [
      isJobVacancy.value ? jobPostingSchema.value : productSchema.value,
      ...(categoryId.value === 'real-estate' ? [realEstateListingSchema.value] : []),
    ]),
  breadcrumbList(breadcrumbsList.value),
)]);

useHead({ title: title.value, meta: meta.value, script: script.value });

const { uid } = useUser();

const isOwnerUser = computed(() => uid.value === seller.value?.id);
const hasControlButtons = computed(() => post.value?.status === POST_STATUSES.OPEN);

// счётчик просмотров: пингуем один раз на каждый открытый пост (не считаем владельца)
if (import.meta.client) {
  watch(
    () => post.value?.id,
    (id) => {
      if (id && !isOwnerUser.value) {
        $fetch(`/api/posts/${id}/view`, { method: 'POST' }).catch(() => {
        });
      }
    },
    { immediate: true },
  );
}


// ── чат с продавцом ──
const isChatLoading = ref(false);

const openChat = async () => {
  // eslint-disable-next-line camelcase
  pushEvent(CLICK_CHAT, { product_id: postId.value });

  if (!uid.value) {
    navigateTo({ name: 'auth', query: { redirect: route.fullPath } });

    return;
  }

  isChatLoading.value = true;

  try {
    const { id } = await $fetch<{ id: string }>('/api/chats', {
      method: 'POST',
      body: { postId: postId.value },
    });

    await navigateTo({ name: 'my-chats-chatId', params: { chatId: id } });
  } catch (error: any) {
    toast.add({
      title: error?.data?.statusMessage || 'Não foi possível iniciar a conversa',
      color: 'error',
    });
  } finally {
    isChatLoading.value = false;
  }
};

const isClosePostModalVisible = ref(false);

// ── жалоба на объявление ──
const isReportModalVisible = ref(false);
const isReported = ref(false);

onMounted(() => {
  isReported.value = !!localStorage.getItem(`reported:${postId.value}`);
});

const openReport = () => {
  pushEvent(CLICK_REPORT_AD, { 'product_id': postId.value });
  isReportModalVisible.value = true;
};

const onReported = () => {
  isReported.value = true;
  localStorage.setItem(`reported:${postId.value}`, '1');
};

const closePost = () => {
  if (product.value?.post) {
    product.value.post.status = POST_STATUSES.CLOSED;
  }
};
</script>

<template>
  <div class="space-y-4 pb-24 lg:pb-0">
    <UBreadcrumb
      :items="breadcrumbItems"
      class="overflow-x-auto"
    />

    <section
      v-if="isRemoved"
      class="space-y-3 rounded-2xl border border-default bg-default p-8 text-center"
    >
      <h1 class="text-lg font-bold text-highlighted">
        Este anúncio já não está disponível
      </h1>

      <p class="text-sm text-muted">
        Foi removido ou expirou. Veja anúncios semelhantes abaixo ou explore a categoria.
      </p>

      <UButton
        :to="{ name: 'cityId-categoryId', params: { cityId: postCityId, categoryId } }"
        color="primary"
        variant="soft"
        class="justify-center"
      >
        Ver {{ postCategoryName }}
      </UButton>
    </section>

    <section v-else-if="post && seller">
      <div class="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <!-- Left column -->
        <div class="space-y-4">
          <!-- Gallery -->
          <div class="overflow-hidden rounded-2xl border border-default bg-default">
            <div class="relative">
              <UCarousel
                v-if="hasGalleryImages"
                ref="carousel"
                v-slot="{ item: slide }"
                :items="carouselSlides"
                :arrows="carouselSlides.length > 1"
                :prev="{ color: 'neutral', variant: 'soft', size: 'lg' }"
                :next="{ color: 'neutral', variant: 'soft', size: 'lg' }"
                :ui="{ container: 'flex w-full ms-0', item: 'basis-full shrink-0 ps-0' }"
                fade
                loop
                class="w-full overflow-hidden"
                @select="setActiveImage"
              >
                <div class="aspect-square w-full overflow-hidden sm:aspect-[4/3]">
                  <img
                    :src="slide.url"
                    :alt="slide.alt"
                    class="h-full w-full cursor-zoom-in object-cover"
                    @click="openLightbox(slide.index)"
                  >
                </div>
              </UCarousel>

              <div
                v-else
                class="aspect-square w-full overflow-hidden sm:aspect-[4/3]"
              >
                <img
                  :src="fallbackImage"
                  :alt="post.title"
                  class="h-full w-full object-cover"
                >
              </div>

              <div class="absolute bottom-3 left-3 flex gap-2">
                <UBadge
                  v-if="carouselSlides.length > 1"
                  color="neutral"
                  variant="solid"
                  class="bg-black/60 text-white backdrop-blur-sm"
                >
                  {{ activeImageIndex + 1 }} / {{ carouselSlides.length }}
                </UBadge>

                <UBadge
                  v-if="isPostUnavailable"
                  :color="statusColor"
                  variant="subtle"
                  class="backdrop-blur-sm"
                >
                  {{ statusLabel }}
                </UBadge>
              </div>
            </div>

            <!-- Thumbnails -->
            <div
              v-if="carouselSlides.length > 1"
              class="hidden gap-2 overflow-x-auto px-4 py-3 md:flex"
            >
              <button
                v-for="(thumb, i) in carouselSlides"
                :key="i"
                type="button"
                class="size-14 shrink-0 overflow-hidden rounded-lg border-2 transition"
                :class="activeImageIndex === i ? 'border-primary' : 'border-transparent opacity-60 hover:opacity-100'"
                @click="selectImage(i)"
              >
                <img
                  :src="thumb.url"
                  :alt="thumb.alt"
                  class="h-full w-full object-cover"
                  loading="lazy"
                >
              </button>
            </div>
          </div>

          <!-- Title + meta (mobile) -->
          <div class="rounded-2xl border border-default bg-default px-5 py-4 lg:hidden">
            <div class="flex items-start gap-2">
              <p
                class="flex-1 text-2xl font-bold text-primary"
                v-text="formattedPrice"
              />

              <UButton
                icon="i-lucide-heart"
                color="neutral"
                variant="ghost"
                size="sm"
                :class="favorite ? 'text-red-500' : ''"
                :aria-label="favorite ? 'Remover dos favoritos' : 'Adicionar aos favoritos'"
                @click="onFavoriteClick"
              />

              <UDropdownMenu
                :items="[[
                  { label: 'WhatsApp', icon: 'i-simple-icons-whatsapp', to: `https://wa.me/?text=${encodedShareText}`, target: '_blank' },
                  { label: 'Facebook', icon: 'i-simple-icons-facebook', to: `https://www.facebook.com/sharer/sharer.php?u=${encodedShareUrl}`, target: '_blank' },
                  { label: 'Copiar link', icon: 'i-lucide-link', onSelect: copyShareLink },
                ]]"
              >
                <UButton
                  icon="i-lucide-share-2"
                  color="neutral"
                  variant="ghost"
                  size="sm"
                  aria-label="Compartilhar anúncio"
                />
              </UDropdownMenu>
            </div>

            <h1
              class="mt-1 text-lg font-bold leading-snug text-highlighted"
              v-text="post.title"
            />

            <div class="mt-2 flex flex-wrap gap-3 text-sm text-muted">
              <span
                v-if="postCityName"
                class="flex items-center gap-1"
              >
                <UIcon
                  name="i-lucide-map-pin"
                  class="size-4"
                />
                {{ postCityName }}
              </span>

              <span
                v-if="formattedDate"
                class="flex items-center gap-1"
              >
                <UIcon
                  name="i-lucide-calendar-days"
                  class="size-4"
                />
                {{ formattedDate }}
              </span>

              <span
                v-if="viewsCount && viewsCount > 100"
                class="flex items-center gap-1"
              >
                <UIcon
                  name="i-lucide-eye"
                  class="size-4"
                />
                {{ viewsCount }}
              </span>
            </div>
          </div>

          <!-- Description -->
          <div
            v-if="post.description"
            class="rounded-2xl border border-default bg-default overflow-hidden"
          >
            <div class="border-b border-default px-5 py-3">
              <p
                class="text-sm font-semibold text-highlighted"
                v-text="'Descrição do produto'"
              />
            </div>

            <div class="px-5 py-4">
              <p
                class="whitespace-pre-line break-words text-sm leading-relaxed text-toned"
                v-text="post.description"
              />
            </div>
          </div>

          <!-- Details -->
          <div
            v-if="productDetails.length"
            class="rounded-2xl border border-default bg-default overflow-hidden"
          >
            <div class="border-b border-default px-5 py-3">
              <p
                class="text-sm font-semibold text-highlighted"
                v-text="'Detalhes'"
              />
            </div>

            <dl class="divide-y divide-default">
              <div
                v-for="item in productDetails"
                :key="item.label"
                class="flex items-start gap-3 px-5 py-3"
              >
                <UIcon
                  :name="item.icon"
                  class="mt-0.5 size-4 shrink-0 text-muted"
                />

                <dt
                  class="w-28 shrink-0 text-sm text-muted"
                  v-text="item.label"
                />

                <dd
                  class="min-w-0 flex-1 break-words text-sm font-medium text-highlighted"
                  v-text="item.value"
                />
              </div>
            </dl>
          </div>
        </div>

        <!-- Right: sticky sidebar -->
        <aside class="space-y-4 lg:sticky lg:top-[74px] lg:self-start">
          <!-- Title + meta (desktop) -->
          <div class="hidden rounded-2xl border border-default bg-default px-5 py-4 lg:block">
            <div class="flex items-start gap-2">
              <h1
                class="flex-1 text-xl font-bold text-highlighted"
                v-text="post.title"
              />

              <UButton
                icon="i-lucide-heart"
                color="neutral"
                variant="ghost"
                size="sm"
                :class="favorite ? 'text-red-500' : ''"
                :aria-label="favorite ? 'Remover dos favoritos' : 'Adicionar aos favoritos'"
                @click="onFavoriteClick"
              />

              <UDropdownMenu
                :items="[[
                  { label: 'WhatsApp', icon: 'i-simple-icons-whatsapp', to: `https://wa.me/?text=${encodedShareText}`, target: '_blank' },
                  { label: 'Facebook', icon: 'i-simple-icons-facebook', to: `https://www.facebook.com/sharer/sharer.php?u=${encodedShareUrl}`, target: '_blank' },
                  { label: 'Copiar link', icon: 'i-lucide-link', onSelect: copyShareLink },
                ]]"
              >
                <UButton
                  icon="i-lucide-share-2"
                  color="neutral"
                  variant="ghost"
                  size="sm"
                  aria-label="Compartilhar anúncio"
                />
              </UDropdownMenu>
            </div>

            <p
              class="mt-1 text-2xl font-bold text-primary"
              v-text="formattedPrice"
            />

            <div class="mt-2 flex flex-wrap gap-3 text-sm text-muted">
              <span
                v-if="postCityName"
                class="flex items-center gap-1"
              >
                <UIcon
                  name="i-lucide-map-pin"
                  class="size-4"
                />
                {{ postCityName }}
              </span>

              <span
                v-if="formattedDate"
                class="flex items-center gap-1"
              >
                <UIcon
                  name="i-lucide-calendar-days"
                  class="size-4"
                />
                {{ formattedDate }}
              </span>

              <span
                v-if="viewsCount && viewsCount > 100"
                class="flex items-center gap-1"
              >
                <UIcon
                  name="i-lucide-eye"
                  class="size-4"
                />
                {{ viewsCount }}
              </span>
            </div>
          </div>

          <!-- Contact card -->
          <div class="rounded-2xl border border-default bg-default divide-y divide-default overflow-hidden">
            <div class="px-5 py-4">
              <UUser
                :name="seller.name"
                :avatar="sellerAvatar"
                :to="{ name: 'user-userUid-status', params: { userUid: seller.id } }"
                size="lg"
              >
                <template
                  v-if="hasSellerMeta"
                  #description
                >
                  <span
                    v-if="sellerMemberSince"
                    class="block"
                    v-text="sellerMemberSince"
                  />

                  <span
                    v-if="sellerActivePosts"
                    class="block"
                    v-text="sellerActivePosts"
                  />
                </template>

                <template
                  v-else
                  #description
                >
                  Vendedor
                </template>
              </UUser>
            </div>

            <div class="hidden px-5 py-4 space-y-2 lg:block">
              <UButton
                v-if="!isOwnerUser"
                label="Conversar"
                icon="i-lucide-message-circle"
                color="primary"
                variant="soft"
                block
                :loading="isChatLoading"
                :disabled="isPostUnavailable"
                @click="openChat"
              />

              <UButton
                v-if="hasControlButtons && isOwnerUser"
                label="Fechar anúncio"
                icon="i-lucide-lock"
                color="neutral"
                variant="soft"
                block
                @click="isClosePostModalVisible = true"
              />

              <template v-else-if="!hasContact">
                <UButton
                  label="Contacto indisponível"
                  icon="i-lucide-phone-off"
                  color="neutral"
                  variant="soft"
                  block
                  disabled
                />
              </template>

              <template v-else-if="!revealedPhone">
                <UButton
                  label="Mostrar contacto"
                  icon="i-lucide-phone"
                  color="primary"
                  block
                  :loading="isContactLoading"
                  :disabled="isPostUnavailable"
                  @click="showContact"
                />
              </template>

              <template v-else>
                <p
                  class="text-center text-sm font-semibold text-highlighted"
                  v-text="revealedPhone"
                />

                <UButton
                  label="Ligar ao vendedor"
                  :href="phoneLink"
                  icon="i-lucide-phone"
                  color="primary"
                  block
                  :disabled="!phoneLink || isPostUnavailable"
                  @click="onCallClick"
                />

                <UButton
                  v-if="whatsappLink"
                  label="WhatsApp"
                  :href="whatsappLink"
                  target="_blank"
                  icon="i-simple-icons-whatsapp"
                  block
                  :disabled="isPostUnavailable"
                  class="bg-[#25D366] hover:bg-[#1ebe5b] text-white"
                  @click="onWhatsappClick"
                />
              </template>
            </div>
          </div>

          <!-- Dicas de segurança -->
          <div class="rounded-2xl border border-default bg-default px-5 py-4">
            <div class="flex items-center gap-2">
              <UIcon
                name="i-lucide-shield-check"
                class="size-4 shrink-0 text-primary"
              />

              <p class="text-sm font-semibold text-highlighted">
                Dicas de segurança
              </p>
            </div>

            <ul class="mt-3 space-y-2 text-xs leading-relaxed text-muted">
              <li class="flex gap-2">
                <span aria-hidden="true">•</span>
                Encontre-se com o vendedor em locais públicos e movimentados
              </li>

              <li class="flex gap-2">
                <span aria-hidden="true">•</span>
                Verifique o produto antes de pagar — nunca envie dinheiro adiantado
              </li>

              <li class="flex gap-2">
                <span aria-hidden="true">•</span>
                Desconfie de preços muito abaixo do mercado
              </li>
            </ul>

            <button
              v-if="!isOwnerUser"
              type="button"
              :disabled="isReported"
              class="mt-3 flex items-center gap-1.5 text-xs font-medium text-muted transition enabled:hover:text-error disabled:cursor-default"
              @click="openReport"
            >
              <UIcon
                name="i-lucide-flag"
                class="size-3.5"
              />

              <span v-text="isReported ? 'Denunciado — obrigado' : 'Algo suspeito? Denuncie o anúncio'" />
            </button>
          </div>
        </aside>
      </div>

      <!-- Mobile sticky CTA -->
      <div class="fixed inset-x-0 bottom-0 z-20 border-t border-default bg-default/95 backdrop-blur-sm lg:hidden">
        <div class="px-4 py-3 space-y-2">
          <p
            class="text-xl font-bold text-highlighted"
            v-text="formattedPrice"
          />

          <div class="flex gap-2">
            <UButton
              v-if="!isOwnerUser"
              label="Conversar"
              icon="i-lucide-message-circle"
              color="primary"
              variant="soft"
              class="flex-1"
              :loading="isChatLoading"
              :disabled="isPostUnavailable"
              @click="openChat"
            />

            <UButton
              v-if="hasControlButtons && isOwnerUser"
              label="Fechar anúncio"
              icon="i-lucide-lock"
              color="neutral"
              variant="soft"
              class="flex-1"
              @click="isClosePostModalVisible = true"
            />

            <UButton
              v-else-if="!hasContact"
              label="Contacto indisponível"
              icon="i-lucide-phone-off"
              color="neutral"
              variant="soft"
              class="flex-1"
              disabled
            />

            <UButton
              v-else-if="!revealedPhone"
              label="Mostrar contacto"
              icon="i-lucide-phone"
              color="primary"
              class="flex-1"
              :loading="isContactLoading"
              :disabled="isPostUnavailable"
              @click="showContact"
            />

            <template v-else>
              <UButton
                label="Ligar ao vendedor"
                :href="phoneLink"
                icon="i-lucide-phone"
                color="primary"
                class="flex-1"
                :disabled="!phoneLink || isPostUnavailable"
                @click="onCallClick"
              />

              <UButton
                v-if="whatsappLink"
                icon="i-simple-icons-whatsapp"
                size="md"
                :href="whatsappLink"
                target="_blank"
                aria-label="Contactar no WhatsApp"
                class="bg-[#25D366] hover:bg-[#1ebe5b] text-white"
                :disabled="isPostUnavailable"
                @click="onWhatsappClick"
              />
            </template>
          </div>
        </div>
      </div>

      <LazyProductCloseModal
        v-if="isClosePostModalVisible"
        :postId="postId"
        @change-status="closePost"
        @close="isClosePostModalVisible = false"
      />

      <LazyProductReportModal
        v-if="isReportModalVisible"
        :postId="postId"
        @reported="onReported"
        @close="isReportModalVisible = false"
      />

      <ProductGalleryLightbox
        v-model:open="isLightboxOpen"
        :images="carouselSlides"
        :startIndex="activeImageIndex"
        @select="selectImage"
      />
    </section>

    <!-- Related listings -->
    <div v-if="recommendedPostsList.length">
      <h2
        class="mb-3 text-sm font-semibold text-highlighted"
        v-text="'Anúncios Relacionados'"
      />

      <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <NuxtLink
          v-for="recommendedPost in recommendedPostsList"
          :key="recommendedPost.id"
          :to="getRecommendedPostTo(recommendedPost)"
          class="group overflow-hidden rounded-2xl border border-default bg-default transition hover:border-primary/40 hover:shadow-sm"
        >
          <div class="relative aspect-square overflow-hidden bg-muted">
            <img
              v-if="recommendedPost.preview"
              :src="recommendedPost.preview"
              :alt="recommendedPost.title"
              class="size-full object-cover transition group-hover:scale-105"
              loading="lazy"
            >

            <UEmpty
              v-else
              icon="i-lucide-image-off"
              title="Sem foto"
              class="h-full"
            />
          </div>

          <div class="p-3">
            <p
              class="truncate text-sm font-bold text-highlighted"
              v-text="formatCurrency(recommendedPost.price)"
            />

            <p
              class="mt-0.5 line-clamp-2 text-xs text-muted"
              v-text="recommendedPost.title"
            />
          </div>
        </NuxtLink>
      </div>
    </div>

    <!-- SEO text -->
    <div
      v-if="post"
      class="rounded-2xl border border-default bg-default px-5 py-4"
    >
      <SeoProductText
        :productTitle="post.title"
        :category="postCategoryName"
        :price="formattedPrice"
        :city="postCityName"
        :seller="seller?.name"
        :productList="[]"
      />
    </div>
  </div>
</template>
