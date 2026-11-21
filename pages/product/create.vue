<script setup lang="ts">
import { useDebounceFn, useEventListener } from '@vueuse/core';
import { useField, useForm } from 'vee-validate';
import { array, object, string } from 'yup';
import formatCurrency from '~/utils/formatCurrency';
import { useApi } from '~/composables/useApi';
import { usePosts } from '~/composables/usePosts';
import { useUser } from '~/composables/useUser';
import {
  CLICK_PUBLISH_POST,
  PUBLISH_POST_BLOCKED,
  PUBLISH_POST_ERROR,
  PUBLISH_POST_SUCCESS,
  VIEW_POST_FORM_STEP,
} from '~/constants/analytics-events';
import { CATEGORIES } from '~/constants/categories';
import { CITIES } from '~/constants/cities';
import { getProductAttributeFields } from '~/constants/productAttributes';
import { loadDraftImages, saveDraftImages } from '~/utils/draftImagesStore';
import { createUuid, MAX_POST_PHOTOS, parsePostId, splitByPhotoLimit } from '~/utils/postDraft';
import { getPublishError, PHONE_REQUIRED_TEXT, type PublishError } from '~/utils/publishError';


// страница доступна без логина: авторизация запрашивается на шаге "Публикации",
// заполненная форма переживает переход на /auth и обратно через черновик
const { currentUser, isLoggedIn, fetchProfile } = useUser();
const api = useApi();

const needPhoneNumber = computed(() => currentUser.value && !currentUser.value.phone);

type Image = {
  base64: string;
  mimeType: string;
};

type SelectItem = {
  label: string;
  value: string;
};

const metaTitle = 'Publicar anúncio grátis - Ambo Market';
const metaDescription = 'Crie um anúncio classificado grátis na Ambo Market. Adicione cidade, categoria, preço, descrição e fotos em poucos passos.';

useHead({
  title: metaTitle,
  meta: [
    { key: 'description', name: 'description', content: metaDescription },
    { key: 'og:title', property: 'og:title', content: metaTitle },
    { key: 'og:description', property: 'og:description', content: metaDescription },
    { key: 'twitter:title', property: 'twitter:title', content: metaTitle },
    { key: 'twitter:description', property: 'twitter:description', content: metaDescription },
    { key: 'robots', name: 'robots', content: 'noindex, nofollow' },
  ],
});

const {
  errors,
  handleSubmit,
  resetForm,
  validateField,
  setFieldValue,
} = useForm({
  initialValues: {
    category: '',
    subcategory: '',
    brand: '',
    productName: '',
    price: '',
    description: '',
    images: [],
    cityId: '',
    attributes: {},
  },
  validationSchema: object({
    category: string().required('Este campo é obrigatório'),
    subcategory: string()
      .test('subcategory-required', 'Este campo é obrigatório', function(value) {
        const categoryId = this.parent.category;
        const category = CATEGORIES.find(c => c.id === categoryId);

        if (category?.subcategories?.length) {
          return !!value;
        }

        return true;
      }),
    brand: string()
      .test('brand-required', 'Este campo é obrigatório', function(value) {
        const categoryId = this.parent.category;
        const subcategoryId = this.parent.subcategory;
        const category = CATEGORIES.find(c => c.id === categoryId);
        const subcategory = category?.subcategories?.find(sc => sc.id === subcategoryId);

        if (subcategory?.brands?.length) {
          return !!value;
        }

        return true;
      }),
    productName: string()
      .required('Este campo é obrigatório')
      .max(70, 'Ultrapassou o limite de 70 caracteres.'),
    price: string().required('Este campo é obrigatório'),
    description: string().required('Este campo é obrigatório'),
    images: array().min(1, 'Por favor, adicione pelo menos uma foto'),
    cityId: string().required('Este campo é obrigatório'),
  }),
});

const { value: category, resetField: resetCategory } = useField<string>('category');
const { value: subcategory, resetField: resetSubcategory } = useField<string>('subcategory');
const { value: brand, resetField: resetBrand } = useField<string>('brand');
const { value: productName } = useField<string>('productName');
const { value: price } = useField<string>('price');
const { value: description } = useField<string>('description');
const { value: images } = useField<Image[]>('images');
const { value: cityId } = useField<string>('cityId');
const { value: attributes } = useField<Record<string, unknown>>('attributes');

const toOptions = (arr?: Array<{ id: string; name: string }>): SelectItem[] =>
  (arr ?? []).map(({ id, name }) => ({ value: id, label: name }));

const currentCategory = computed(() => CATEGORIES.find(c => c.id === category.value));
const currentSubcategory = computed(() =>
  currentCategory.value?.subcategories?.find(sc => sc.id === subcategory.value) ?? null,
);

const categoriesItems = computed<SelectItem[]>(() => toOptions(CATEGORIES));
const subcategoriesItems = computed<SelectItem[]>(() => toOptions(currentCategory.value?.subcategories));
const brandsItems = computed<SelectItem[]>(() => toOptions(currentSubcategory.value?.brands));
const citiesItems = computed<SelectItem[]>(() => CITIES
  .filter(city => city.id !== 'all')
  .map(city => ({ value: city.id, label: city.name })));

const attributeFields = computed(() => getProductAttributeFields(category.value, subcategory.value));

// бренды: короткий список - чипы в один тап, длинный - селект с поиском
const MAX_BRAND_CHIPS = 12;
const showBrandChips = computed(() => brandsItems.value.length > 0 && brandsItems.value.length <= MAX_BRAND_CHIPS);

// пример названия под выбранную категорию - вместо абстрактной подсказки
const TITLE_EXAMPLES: Record<string, string> = {
  vehicles: 'Ex: Toyota Corolla 2015 automático',
  'real-estate': 'Ex: Apartamento T3 no Talatona',
  electronics: 'Ex: iPhone 12 128GB azul',
  fashion: 'Ex: Ténis Nike Air Max 42 novos',
  jobs: 'Ex: Motorista com carta de condução',
  services: 'Ex: Eletricista ao domicílio',
  animals: 'Ex: Pastor Alemão 3 meses vacinado',
  hobby: 'Ex: Guitarra acústica Yamaha',
  kids: 'Ex: Carrinho de bebé pouco usado',
  home: 'Ex: Sofá de 3 lugares em pele',
};

const titlePlaceholder = computed(() => TITLE_EXAMPLES[category.value] || 'Ex: iPhone 12 128GB azul');

// город почти всегда совпадает с выбранным на сайте; если там "вся страна",
// подставляем Луанду: оттуда большинство объявлений
const DEFAULT_CITY_ID = 'luanda';

const { location } = usePosts();

const prefillCity = () => {
  if (cityId.value) {
    return;
  }

  const siteCityId = location.value.cityId;

  cityId.value = siteCityId && siteCityId !== 'all' ? siteCityId : DEFAULT_CITY_ID;
};

const WIZARD_STEPS = ['Categoria', 'Fotos', 'Detalhes'];

// поля, которые должны быть валидны для перехода с шага дальше
const STEP_FIELDS: Record<number, string[]> = {
  1: ['category', 'subcategory', 'brand'],
  2: ['images', 'productName'],
};

const FIELD_STEP: Record<string, number> = {
  category: 1,
  subcategory: 1,
  brand: 1,
  images: 2,
  productName: 2,
  price: 3,
  cityId: 3,
  description: 3,
};

const step = ref(1);
const isLastStep = computed(() => step.value === WIZARD_STEPS.length);

const goBack = () => {
  if (step.value > 1) {
    step.value -= 1;
  }
};

const goNext = async () => {
  const results = await Promise.all(
    (STEP_FIELDS[step.value] ?? []).map(field => validateField(field)),
  );

  if (results.every(result => result.valid)) {
    step.value += 1;
  }
};

// после последнего выбора на шаге 1 идём дальше сами, без кнопки "Continuar"
const selectCategory = (categoryId: string) => {
  category.value = categoryId;

  if (!currentCategory.value?.subcategories?.length) {
    goNext();
  }
};

const selectSubcategory = (subcategoryId: string) => {
  subcategory.value = subcategoryId;

  if (!currentSubcategory.value?.brands?.length) {
    goNext();
  }
};

const selectBrand = (brandId: string) => {
  brand.value = brandId;
  goNext();
};

const { pushEvent } = useAnalyticsEvent();

const isClearConfirmVisible = ref(false);

watch(step, (currentStep) => {
  isClearConfirmVisible.value = false;
  window.scrollTo({ top: 0 });
  pushEvent(VIEW_POST_FORM_STEP, { step: currentStep });
});

// Текстовые поля лежат в localStorage. Фото (base64) туда не влезают:
// они в IndexedDB, а useState отдаёт их сразу при SPA-возврате с /auth.
const DRAFT_KEY = 'post-draft';

const draftImages = useState<Image[]>('createPostDraftImages', () => []);

// id будущего объявления живёт вместе с черновиком: повторная отправка того же
// черновика (потерянный ответ, перезагрузка) не создаёт второе объявление
const draftId = ref('');

const saveDraft = () => {
  const draft = {
    id: draftId.value,
    category: category.value,
    subcategory: subcategory.value,
    brand: brand.value,
    productName: productName.value,
    price: price.value,
    description: description.value,
    cityId: cityId.value,
    attributes: attributes.value,
    step: step.value,
  };

  // город подставляется сам, поэтому один он черновиком не считается
  const { step: _step, id: _id, cityId: _cityId, ...fields } = draft;

  if (Object.values(fields).some(value => value && Object.keys(value).length !== 0)) {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } else {
    localStorage.removeItem(DRAFT_KEY);
  }

  draftImages.value = images.value;
};

const saveDraftDebounced = useDebounceFn(saveDraft, 500);

const clearDraft = () => {
  localStorage.removeItem(DRAFT_KEY);
  draftImages.value = [];
  saveDraftImages([]);
};

// пока фото не прочитаны из IndexedDB, пустой список формы не должен их затереть
let isDraftImagesLoaded = false;

const persistDraftImages = useDebounceFn(() => saveDraftImages(images.value), 500);

const restoreDraftImages = async () => {
  if (!images.value.length) {
    const storedImages = await loadDraftImages();

    // за время чтения пользователь мог добавить фото сам
    if (storedImages.length && !images.value.length) {
      setFieldValue('images', storedImages.slice(0, MAX_POST_PHOTOS), false);
    }
  }

  isDraftImagesLoaded = true;
};

// watch(category/subcategory) сбрасывают зависимые поля - при программном
// восстановлении черновика этот сброс затирал восстановленные значения
let isRestoringDraft = false;

onMounted(() => {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    const draft = raw ? JSON.parse(raw) : null;

    draftId.value = parsePostId(draft?.id) ?? createUuid();

    if (draft || draftImages.value.length) {
      const { step: draftStep, id: _savedId, ...draftFields } = draft ?? {};

      isRestoringDraft = true;

      resetForm({
        values: {
          category: '',
          subcategory: '',
          brand: '',
          productName: '',
          price: '',
          description: '',
          cityId: '',
          attributes: {},
          ...draftFields,
          images: draftImages.value,
        },
      });

      const restored = Number(draftStep);

      if (restored >= 1 && restored <= WIZARD_STEPS.length) {
        step.value = restored;
      }

      nextTick(() => {
        isRestoringDraft = false;
      });
    }
  } catch {
    localStorage.removeItem(DRAFT_KEY);
    draftId.value = createUuid();
  }

  prefillCity();
  restoreDraftImages();

  // восстановленный с другого шага черновик отправит событие через watch(step)
  if (step.value === 1) {
    pushEvent(VIEW_POST_FORM_STEP, { step: 1 });
  }
});

watch(
  [category, subcategory, brand, productName, price, description, cityId, attributes, images, step],
  () => saveDraftDebounced(),
  { deep: true },
);

watch(images, () => {
  if (isDraftImagesLoaded) {
    persistDraftImages();
  }
}, { deep: true });

const photoLimitNotice = ref('');

const deletePhoto = (index: number) => {
  images.value.splice(index, 1);
  photoLimitNotice.value = '';
};

const makeCover = (index: number) => {
  const [photo] = index > 0 ? images.value.splice(index, 1) : [];

  if (photo) {
    images.value.unshift(photo);
  }
};

const fileInput = ref<HTMLInputElement | null>(null);

const { compressOne, compressMany } = useImageCompression();

// сжатие на клиенте: телефонам на медленном интернете легче отдать
// ~200КБ webp, чем 5МБ оригинал; сервер больше не перекодирует
const isCompressing = ref(false);
const compressProgress = ref('');

const handleFileUpload = async (event: Event) => {
  const input = event.target as HTMLInputElement;

  if (!input?.files?.length) {
    return;
  }

  // лишние фото отсекаем до сжатия: сервер отклонил бы весь запрос уже после загрузки
  const { accepted: files, rejectedCount } = splitByPhotoLimit(Array.from(input.files), images.value.length);

  input.value = '';

  if (rejectedCount) {
    const rejectedText = rejectedCount === 1 ?
      '1 foto não foi adicionada' :
      `${rejectedCount} fotos não foram adicionadas`;

    photoLimitNotice.value = `Máximo de ${MAX_POST_PHOTOS} fotos por anúncio: ${rejectedText}.`;
  } else {
    photoLimitNotice.value = '';
  }

  if (!files.length) {
    return;
  }

  isCompressing.value = true;
  compressProgress.value = `0 / ${files.length}`;

  try {
    const { done, failed } = await compressMany(files, 'photo', (processed, total) => {
      compressProgress.value = `${processed} / ${total}`;
    });

    images.value.push(...done);

    // push не запускает проверку поля: без неё ошибка "добавьте фото" оставалась на экране
    if (done.length && errors.value.images) {
      validateField('images');
    }

    if (failed.length) {
      compressError.value = failed.length === 1 ?
        'Uma foto não pôde ser processada. Tente outro ficheiro.' :
        `${failed.length} fotos não puderam ser processadas. Tente outros ficheiros.`;
    } else {
      compressError.value = '';
    }
  } finally {
    isCompressing.value = false;
  }
};

const compressError = ref('');

const loadFile = () => fileInput.value?.click();

const hasDraftContent = computed(() =>
  !!(category.value || productName.value || price.value || description.value || images.value.length));

const clearFields = () => {
  clearDraft();
  draftId.value = createUuid();
  isClearConfirmVisible.value = false;
  step.value = 1;

  resetForm({
    values: {
      category: '',
      subcategory: '',
      brand: '',
      productName: '',
      price: '',
      description: '',
      images: [],
      cityId: '',
      attributes: {},
    },
  });

  prefillCity();
};

const isLoading = ref(false);
const publishError = ref<PublishError | null>(null);

type PublishedPost = {
  id: string;
  title: string;
  price: string;
  cityName: string;
  image: string;
  // для ссылки на объявление в кнопках шеринга
  rawPrice: string;
  cityId: string;
  categoryId: string;
  subcategoryId: string;
  brandId: string;
};

// экран успеха живёт на этой же странице и не зависит от загрузки страницы
// объявления: раньше на медленной сети был виден только сброс формы
const publishedPost = ref<PublishedPost | null>(null);

const publishedPostShare = computed(() => publishedPost.value && {
  id: publishedPost.value.id,
  title: publishedPost.value.title,
  price: publishedPost.value.rawPrice,
  cityId: publishedPost.value.cityId,
  categoryId: publishedPost.value.categoryId,
  subcategoryId: publishedPost.value.subcategoryId,
  brandId: publishedPost.value.brandId,
});

const publishedPostRoute = computed(() => publishedPost.value && {
  name: 'product-productId',
  params: { productId: publishedPost.value.id },
});

const startNewPost = () => {
  publishedPost.value = null;
  window.scrollTo({ top: 0 });
};

// перезагрузка или закрытие вкладки посреди отправки обрывает загрузку фото
useEventListener('beforeunload', (event) => {
  if (isLoading.value) {
    event.preventDefault();
  }
});

// Enter в поле ввода отправлял всю форму: с шага 2 перекидывал на ошибки
// шага 3, на шаге 3 публиковал. Теперь он только убирает клавиатуру.
const blurOnEnter = (event: KeyboardEvent) => {
  if (event.target instanceof HTMLInputElement) {
    event.preventDefault();
    event.target.blur();
  }
};

const { signOut } = useAuth();

// сессия истекла, но клиент ещё считает себя вошедшим: без signOut
// страница входа сразу вернула бы на главную
const goToLogin = async () => {
  saveDraft();
  await signOut().catch(() => null);
  await navigateTo({ name: 'auth', query: { redirect: '/product/create' } });
};

const phoneBlock = ref<HTMLElement | null>(null);
const isPhoneNoticeVisible = ref(false);

const showPhoneNotice = async () => {
  isPhoneNoticeVisible.value = true;
  await nextTick();
  phoneBlock.value?.scrollIntoView({ behavior: 'smooth', block: 'center' });
};

watch(needPhoneNumber, (isNeeded) => {
  if (!isNeeded) {
    isPhoneNoticeVisible.value = false;
  }
});

const RETRY_HINT = 'O anúncio fica guardado aqui. Se já aparecer em "Meus anúncios", não precisa de repetir.';

const isRetryableError = computed(() =>
  publishError.value?.kind === 'network' || publishError.value?.kind === 'server');

const publishErrorText = computed(() => {
  if (!publishError.value) {
    return '';
  }

  return isRetryableError.value ? `${publishError.value.message} ${RETRY_HINT}` : publishError.value.message;
});

const publishErrorActions = computed(() => {
  if (publishError.value?.kind === 'session') {
    return [{ label: 'Entrar novamente', color: 'neutral' as const, variant: 'outline' as const, onClick: goToLogin }];
  }

  if (isRetryableError.value) {
    return [{ label: 'Ver os meus anúncios', color: 'neutral' as const, variant: 'outline' as const, to: { name: 'my-ads' } }];
  }

  return [];
});

// при невалидном сабмите ошибка может быть на скрытом шаге -
// возвращаем пользователя к самому раннему шагу с проблемой
const onInvalidSubmit = ({ errors: submitErrors }: { errors: Record<string, string> }) => {
  const steps = Object.keys(submitErrors)
    .map(field => FIELD_STEP[field])
    .filter(Boolean);

  if (steps.length) {
    step.value = Math.min(...steps);
  }
};

const createPost = handleSubmit.withControlled(async () => {
  if (isLoading.value) {
    return;
  }

  // гость: сохраняем черновик и уводим на вход - после логина
  // возврат сюда, форма восстановится из черновика
  if (!isLoggedIn.value) {
    pushEvent(PUBLISH_POST_BLOCKED, { reason: 'login' });
    saveDraft();

    return navigateTo({ name: 'auth', query: { redirect: '/product/create' } });
  }

  // без телефона сервер откажет: не гоняем фото впустую
  if (needPhoneNumber.value) {
    pushEvent(PUBLISH_POST_BLOCKED, { reason: 'phone' });

    return showPhoneNotice();
  }

  pushEvent(CLICK_PUBLISH_POST);
  isLoading.value = true;
  publishError.value = null;

  try {
    const preview = await compressOne(
      dataUrlToFile(images.value[0].base64, 'preview'),
      'preview',
    ).catch(() => null);

    const { id } = await api.posts.create({
      id: draftId.value,
      title: productName.value,
      description: description.value,
      price: +price.value,
      categoryId: category.value,
      subcategoryId: subcategory.value,
      brandId: brand.value,
      images: images.value,
      preview,
      location: { cityId: cityId.value },
      attributes: attributes.value,
    });

    publishedPost.value = {
      id,
      title: productName.value,
      price: String(formatCurrency(price.value)),
      cityName: citiesItems.value.find(city => city.value === cityId.value)?.label ?? '',
      image: images.value[0].base64,
      rawPrice: price.value,
      cityId: cityId.value,
      categoryId: category.value,
      subcategoryId: subcategory.value,
      brandId: brand.value,
    };

    pushEvent(PUBLISH_POST_SUCCESS, { 'category_id': category.value, 'photos_count': images.value.length });
    clearFields();
    window.scrollTo({ top: 0 });
  } catch (error: unknown) {
    const failure = getPublishError(error);

    pushEvent(PUBLISH_POST_ERROR, { kind: failure.kind });

    if (failure.kind === 'phone') {
      // блок телефона показывается по профилю, а он мог не загрузиться
      if (!currentUser.value) {
        await fetchProfile().catch(() => null);
      }

      if (currentUser.value) {
        currentUser.value = { ...currentUser.value, phone: null };

        return showPhoneNotice();
      }
    }

    publishError.value = failure;
  } finally {
    isLoading.value = false;
  }
}, onInvalidSubmit);

// Сброс через resetField самого поля, а не setFieldValue: после "Continuar" поле
// помечено как проверенное, и ошибка "обязательное поле" появлялась бы сразу,
// как только показан список. Отметку о проверке снимает только этот сброс.
watch(category, () => {
  if (isRestoringDraft) {
    return;
  }

  resetSubcategory({ value: '' });
  resetBrand({ value: '' });
  setFieldValue('attributes', {}, false);
});

watch(subcategory, () => {
  if (isRestoringDraft) {
    return;
  }

  resetBrand({ value: '' });
  setFieldValue('attributes', {}, false);
});
</script>

<template>
  <div class="mx-auto w-full max-w-3xl space-y-3">
    <div
      v-if="publishedPost"
      class="space-y-5 rounded-2xl border border-default bg-default px-5 py-8 text-center"
    >
      <div class="mx-auto flex size-14 items-center justify-center rounded-full bg-success/10 text-success">
        <UIcon
          name="i-lucide-check"
          class="size-7"
        />
      </div>

      <div>
        <h1 class="text-lg font-bold text-highlighted">
          Anúncio publicado!
        </h1>

        <p class="mt-1 text-sm text-muted">
          Já está visível para os compradores.
        </p>
      </div>

      <div class="flex items-center gap-3 rounded-xl border border-default p-3 text-left">
        <img
          :src="publishedPost.image"
          alt=""
          class="size-16 shrink-0 rounded-lg bg-muted object-cover"
        >

        <div class="min-w-0">
          <p
            class="truncate text-sm font-bold text-highlighted"
            v-text="publishedPost.price"
          />

          <p
            class="truncate text-sm text-toned"
            v-text="publishedPost.title"
          />

          <p
            class="truncate text-xs text-muted"
            v-text="publishedPost.cityName"
          />
        </div>
      </div>

      <div class="space-y-2">
        <p class="text-sm text-muted">
          Partilhe o anúncio para vender mais depressa.
        </p>

        <ProductShareButtons
          v-if="publishedPostShare"
          :post="publishedPostShare"
          placement="post_publish"
        />
      </div>

      <div class="flex gap-2">
        <UButton
          :to="publishedPostRoute ?? undefined"
          color="neutral"
          variant="ghost"
          label="Ver anúncio"
          class="flex-1 justify-center"
        />

        <UButton
          type="button"
          color="neutral"
          variant="ghost"
          icon="i-lucide-plus"
          label="Publicar outro"
          class="flex-1 justify-center"
          @click="startNewPost"
        />
      </div>
    </div>

    <div
      v-if="!publishedPost"
      class="rounded-2xl border border-default bg-default px-5 py-4"
    >
      <h1 class="text-lg font-bold text-highlighted">
        Publicar anúncio
      </h1>

      <p class="mt-0.5 text-sm text-muted">
        Leva menos de um minuto — só o essencial.
      </p>
    </div>

    <form
      v-if="!publishedPost"
      class="space-y-3"
      @submit.prevent="createPost"
      @keydown.enter="blurOnEnter"
    >
      <div class="flex items-center gap-2 rounded-2xl border border-default bg-default px-5 py-3">
        <template
          v-for="(label, index) in WIZARD_STEPS"
          :key="label"
        >
          <div
            v-if="index"
            class="h-px flex-1 bg-accented"
          />

          <div class="flex items-center gap-1.5">
            <span
              class="flex size-6 items-center justify-center rounded-full text-xs font-semibold"
              :class="step > index ? 'bg-primary text-inverted' : 'bg-elevated text-muted'"
              v-text="index + 1"
            />

            <span
              class="text-xs"
              :class="step === index + 1 ? 'font-medium text-highlighted' : 'text-muted'"
              v-text="label"
            />
          </div>
        </template>
      </div>

      <div
        v-if="step === 1"
        class="rounded-2xl border border-default bg-default p-5 space-y-5"
      >
        <div>
          <p class="text-sm font-semibold text-highlighted">
            O que está a vender?
          </p>

          <p
            v-if="errors.category"
            class="mt-1 text-sm text-error"
            v-text="errors.category"
          />

          <div
            v-if="currentCategory"
            class="mt-3 flex items-center gap-2 rounded-xl border border-primary bg-primary/5 px-3 py-2 text-sm font-medium text-primary"
          >
            <UIcon
              :name="currentCategory.icon"
              class="size-5 shrink-0"
            />

            <span
              class="min-w-0 flex-1 truncate"
              v-text="currentCategory.name"
            />

            <UButton
              type="button"
              color="neutral"
              variant="ghost"
              size="xs"
              label="Alterar"
              @click="resetCategory({ value: '' })"
            />
          </div>

          <div
            v-else
            class="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3"
          >
            <button
              v-for="categoryOption in CATEGORIES"
              :key="categoryOption.id"
              type="button"
              class="flex items-center gap-2 rounded-xl border border-default px-3 py-3 text-left text-sm text-toned transition hover:border-accented"
              @click="selectCategory(categoryOption.id)"
            >
              <UIcon
                :name="categoryOption.icon"
                class="size-5 shrink-0"
              />

              <span
                class="leading-snug"
                v-text="categoryOption.name"
              />
            </button>
          </div>
        </div>

        <div v-if="currentCategory?.subcategories?.length">
          <p class="text-sm font-semibold text-highlighted">
            Subcategoria
          </p>

          <p
            v-if="errors.subcategory"
            class="mt-1 text-sm text-error"
            v-text="errors.subcategory"
          />

          <div
            v-if="currentSubcategory"
            class="mt-3 flex items-center gap-2 rounded-xl border border-primary bg-primary/5 px-3 py-2 text-sm font-medium text-primary"
          >
            <UIcon
              v-if="currentSubcategory.icon"
              :name="currentSubcategory.icon"
              class="size-5 shrink-0"
            />

            <span
              class="min-w-0 flex-1 truncate"
              v-text="currentSubcategory.name"
            />

            <UButton
              type="button"
              color="neutral"
              variant="ghost"
              size="xs"
              label="Alterar"
              @click="resetSubcategory({ value: '' })"
            />
          </div>

          <div
            v-else
            class="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3"
          >
            <button
              v-for="subcategoryOption in currentCategory.subcategories"
              :key="subcategoryOption.id"
              type="button"
              class="flex items-center gap-2 rounded-xl border border-default px-3 py-3 text-left text-sm text-toned transition hover:border-accented"
              @click="selectSubcategory(subcategoryOption.id)"
            >
              <UIcon
                v-if="subcategoryOption.icon"
                :name="subcategoryOption.icon"
                class="size-5 shrink-0"
              />

              <span
                class="leading-snug"
                v-text="subcategoryOption.name"
              />
            </button>
          </div>
        </div>

        <div v-if="brandsItems.length">
          <p class="text-sm font-semibold text-highlighted">
            Marca
          </p>

          <p
            v-if="errors.brand"
            class="mt-1 text-sm text-error"
            v-text="errors.brand"
          />

          <div
            v-if="showBrandChips"
            class="mt-3 flex flex-wrap gap-2"
          >
            <button
              v-for="brandOption in brandsItems"
              :key="brandOption.value"
              type="button"
              class="rounded-full border px-3 py-1.5 text-sm transition"
              :class="brand === brandOption.value ?
                'border-primary bg-primary/5 font-medium text-primary' :
                'border-default text-toned hover:border-accented'"
              @click="selectBrand(brandOption.value)"
            >
              {{ brandOption.label }}
            </button>
          </div>

          <USelectMenu
            v-else
            :modelValue="brand"
            :items="brandsItems"
            valueKey="value"
            placeholder="Procurar marca..."
            size="lg"
            class="mt-3 w-full"
            @update:model-value="selectBrand"
          />
        </div>
      </div>

      <div
        v-if="step === 3"
        class="rounded-2xl border border-default bg-default divide-y divide-default overflow-hidden"
      >
        <div class="px-5 py-4">
          <UFormField
            label="Preço"
            :error="errors.price"
            name="price"
            required
          >
            <UInput
              v-model="price"
              name="price"
              type="number"
              min="0"
              inputmode="numeric"
              placeholder="0"
              size="lg"
              class="w-full"
              :ui="{ trailing: 'pointer-events-none' }"
            >
              <template #trailing>
                <span class="text-sm text-muted">kz</span>
              </template>
            </UInput>

            <template #hint>
              <span
                v-if="Number(price) > 0"
                class="text-xs text-muted"
                v-text="formatCurrency(price)"
              />
            </template>
          </UFormField>
        </div>

        <div class="px-5 py-4">
          <UFormField
            label="Cidade"
            :error="errors.cityId"
            name="city"
            required
          >
            <USelect
              v-model="cityId"
              :items="citiesItems"
              valueKey="value"
              labelKey="label"
              placeholder="Selecione uma cidade"
              size="lg"
              class="w-full"
            />
          </UFormField>
        </div>

        <div class="px-5 py-4">
          <UFormField
            label="Descrição"
            :error="errors.description"
            name="description"
            required
          >
            <UTextarea
              v-model="description"
              name="description"
              placeholder="Estado do produto, tempo de uso, motivo da venda, entrega..."
              :rows="5"
              :maxrows="10"
              autoresize
              size="lg"
              class="w-full"
            />
          </UFormField>
        </div>
      </div>

      <ProductAttributesFields
        v-if="step === 3"
        v-model="attributes"
        :fields="attributeFields"
      />

      <div
        v-if="step === 3 && needPhoneNumber"
        ref="phoneBlock"
      >
        <LazyUserPhone :notice="isPhoneNoticeVisible ? PHONE_REQUIRED_TEXT : ''" />
      </div>

      <div
        v-if="step === 2"
        class="rounded-2xl border border-default bg-default p-5 space-y-4"
      >
        <div>
          <div class="flex items-center justify-between gap-3">
            <p class="text-sm font-semibold text-highlighted">
              Fotos
            </p>

            <span
              class="text-xs text-muted"
              v-text="`${images.length}/${MAX_POST_PHOTOS}`"
            />
          </div>

          <p class="mt-0.5 text-xs text-muted">
            A primeira foto é a capa. Toque noutra foto para a tornar capa.
          </p>

          <p
            v-if="errors.images"
            class="mt-1 text-sm text-error"
            v-text="errors.images"
          />
        </div>

        <input
          ref="fileInput"
          class="hidden"
          accept="image/jpeg,image/png,image/webp,image/bmp"
          type="file"
          multiple
          @change="handleFileUpload"
        >

        <p
          v-if="isCompressing"
          class="text-sm text-muted"
        >
          A preparar fotos… {{ compressProgress }}
        </p>

        <p
          v-else-if="compressError"
          class="text-sm text-error"
          v-text="compressError"
        />

        <p
          v-if="photoLimitNotice"
          class="text-sm text-error"
          v-text="photoLimitNotice"
        />

        <div
          v-if="images.length"
          class="grid grid-cols-3 gap-2 sm:grid-cols-4"
        >
          <div
            v-for="(image, index) in images"
            :key="`product_image_${index}`"
            class="group relative"
          >
            <button
              type="button"
              class="block aspect-square w-full overflow-hidden rounded-xl border bg-muted"
              :class="index === 0 ? 'border-primary' : 'border-default'"
              :aria-label="index === 0 ? 'Foto de capa' : 'Tornar capa'"
              @click="makeCover(index)"
            >
              <img
                :src="image.base64"
                :alt="`Foto ${index + 1}`"
                class="size-full object-cover"
              >
            </button>

            <button
              type="button"
              class="absolute right-1.5 top-1.5 flex size-6 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-sm transition hover:bg-black/80"
              aria-label="Remover foto"
              @click="deletePhoto(index)"
            >
              <UIcon
                name="i-lucide-x"
                class="size-3.5"
              />
            </button>

            <span
              v-if="index === 0"
              class="pointer-events-none absolute bottom-1.5 left-1.5 rounded-md bg-primary/90 px-1.5 py-0.5 text-[10px] font-semibold text-white"
            >
              Capa
            </span>
          </div>

          <button
            v-if="images.length < MAX_POST_PHOTOS"
            type="button"
            class="aspect-square rounded-xl border-2 border-dashed border-default flex flex-col items-center justify-center gap-1 text-muted transition hover:border-primary hover:text-primary"
            @click="loadFile"
          >
            <UIcon
              name="i-lucide-plus"
              class="size-5"
            />
          </button>
        </div>

        <UButton
          v-if="!images.length"
          type="button"
          color="neutral"
          variant="soft"
          size="lg"
          icon="i-lucide-image-plus"
          label="Adicionar fotos"
          block
          @click="loadFile"
        />

        <p class="text-xs text-muted">
          Até {{ MAX_POST_PHOTOS }} fotos claras em JPG ou PNG.
        </p>
      </div>

      <div
        v-if="step === 2"
        class="rounded-2xl border border-default bg-default px-5 py-4"
      >
        <UFormField
          label="Título do anúncio"
          :error="errors.productName"
          name="productName"
          required
        >
          <UInput
            v-model="productName"
            name="productName"
            type="text"
            :placeholder="titlePlaceholder"
            maxlength="70"
            size="lg"
            class="w-full"
          />

          <template #hint>
            <span
              class="text-xs text-muted"
              v-text="`${productName.length}/70`"
            />
          </template>
        </UFormField>
      </div>

      <UAlert
        v-if="isLastStep && publishError"
        color="error"
        variant="soft"
        title="Não foi possível publicar o anúncio"
        :description="publishErrorText"
        :actions="publishErrorActions"
      />

      <div class="flex flex-col-reverse gap-2 sm:flex-row">
        <UButton
          v-if="step > 1"
          type="button"
          color="neutral"
          variant="soft"
          size="lg"
          icon="i-lucide-arrow-left"
          label="Voltar"
          class="flex-1 justify-center"
          @click="goBack"
        />

        <UButton
          v-if="!isLastStep"
          type="button"
          color="primary"
          size="lg"
          trailingIcon="i-lucide-arrow-right"
          label="Continuar"
          class="flex-1 justify-center"
          @click="goNext"
        />

        <UButton
          v-else
          type="submit"
          color="primary"
          size="lg"
          :loading="isLoading"
          label="Publicar anúncio"
          class="flex-1 justify-center"
        />
      </div>

      <p
        v-if="isLastStep && !isLoggedIn"
        class="text-center text-xs text-muted"
      >
        Para publicar, inicie sessão no próximo passo — o anúncio fica guardado.
      </p>

      <template v-if="hasDraftContent">
        <UButton
          v-if="!isClearConfirmVisible"
          type="button"
          color="neutral"
          variant="ghost"
          size="lg"
          label="Limpar formulário"
          block
          @click="isClearConfirmVisible = true"
        />

        <div
          v-else
          class="space-y-3 rounded-2xl border border-default bg-default px-5 py-4 text-center"
        >
          <p class="text-sm text-toned">
            Apagar o texto e as fotos deste anúncio?
          </p>

          <div class="flex gap-2">
            <UButton
              type="button"
              color="error"
              variant="soft"
              size="lg"
              label="Sim, limpar"
              class="flex-1 justify-center"
              @click="clearFields"
            />

            <UButton
              type="button"
              color="neutral"
              variant="soft"
              size="lg"
              label="Cancelar"
              class="flex-1 justify-center"
              @click="isClearConfirmVisible = false"
            />
          </div>
        </div>
      </template>
    </form>

    <div
      v-if="isLoading"
      class="fixed inset-0 z-[60] flex flex-col items-center justify-center gap-3 bg-default/90 px-6 text-center backdrop-blur-sm"
      role="status"
      aria-live="polite"
    >
      <UIcon
        name="i-lucide-loader-circle"
        class="size-8 animate-spin text-primary"
      />

      <p class="text-base font-semibold text-highlighted">
        A publicar o anúncio…
      </p>

      <p class="text-sm text-muted">
        Não feche nem atualize a página. Com muitas fotos pode demorar um pouco.
      </p>
    </div>
  </div>
</template>
