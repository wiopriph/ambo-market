<script setup lang="ts">
import { useDebounceFn, useEventListener } from '@vueuse/core';
import { useField, useForm } from 'vee-validate';
import { useApi } from '~/composables/useApi';
import { dataUrlToFile, useImageCompression } from '~/composables/useImageCompression';
import { usePostPhotos } from '~/composables/usePostPhotos';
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
import { getCityById } from '~/constants/cities';
import {
  createPostFormSchema,
  FIELD_STEP,
  getEmptyPostForm,
  getTitlePlaceholder,
  STEP_FIELDS,
  WIZARD_STEPS,
  type PublishedPost,
} from '~/constants/postForm';
import { getProductAttributeFields } from '~/constants/productAttributes';
import type { ImageInput } from '~/types/post';
import { loadDraftImages, saveDraftImages } from '~/utils/draftImagesStore';
import formatCurrency from '~/utils/formatCurrency';
import { createUuid, MAX_POST_PHOTOS, parsePostId } from '~/utils/postDraft';
import { getPublishError, PHONE_REQUIRED_TEXT, type PublishError } from '~/utils/publishError';


// страница доступна без логина: авторизация запрашивается на шаге "Публикации",
// заполненная форма переживает переход на /auth и обратно через черновик
const { currentUser, isLoggedIn, fetchProfile } = useUser();
const api = useApi();

const isPhoneRequired = computed(() => !!currentUser.value && !currentUser.value.phone);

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
  initialValues: getEmptyPostForm(),
  validationSchema: createPostFormSchema(),
});

const { value: category, resetField: resetCategory } = useField<string>('category');
const { value: subcategory, resetField: resetSubcategory } = useField<string>('subcategory');
const { value: brand, resetField: resetBrand } = useField<string>('brand');
const { value: productName } = useField<string>('productName');
const { value: price } = useField<string>('price');
const { value: description } = useField<string>('description');
const { value: images } = useField<ImageInput[]>('images');
const { value: cityId } = useField<string>('cityId');
const { value: attributes } = useField<Record<string, unknown>>('attributes');

const currentCategory = computed(() => CATEGORIES.find(item => item.id === category.value));
const currentSubcategory = computed(() =>
  currentCategory.value?.subcategories?.find(item => item.id === subcategory.value) ?? null);

const attributeFields = computed(() => getProductAttributeFields(category.value, subcategory.value));
const titlePlaceholder = computed(() => getTitlePlaceholder(category.value));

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

const showClearConfirm = () => {
  isClearConfirmVisible.value = true;
};

const hideClearConfirm = () => {
  isClearConfirmVisible.value = false;
};

watch(step, (currentStep) => {
  isClearConfirmVisible.value = false;
  window.scrollTo({ top: 0 });
  pushEvent(VIEW_POST_FORM_STEP, { step: currentStep });
});

// Текстовые поля лежат в localStorage. Фото (base64) туда не влезают:
// они в IndexedDB, а useState отдаёт их сразу при SPA-возврате с /auth.
const DRAFT_KEY = 'post-draft';

const draftImages = useState<ImageInput[]>('createPostDraftImages', () => []);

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
          ...getEmptyPostForm(),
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

const {
  isCompressing,
  compressProgress,
  compressError,
  photoLimitNotice,
  deletePhoto,
  makeCover,
  addFiles,
} = usePostPhotos(images, () => {
  // push не запускает проверку поля: без неё ошибка "добавьте фото" оставалась на экране
  if (errors.value.images) {
    validateField('images');
  }
});

const hasDraftContent = computed(() =>
  !!(category.value || productName.value || price.value || description.value || images.value.length));

const clearFields = () => {
  clearDraft();
  draftId.value = createUuid();
  isClearConfirmVisible.value = false;
  step.value = 1;

  resetForm({ values: getEmptyPostForm() });

  prefillCity();
};

const { compressOne } = useImageCompression();

const isLoading = ref(false);
const publishError = ref<PublishError | null>(null);

// экран успеха живёт на этой же странице и не зависит от загрузки страницы
// объявления: раньше на медленной сети был виден только сброс формы
const publishedPost = ref<PublishedPost | null>(null);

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

watch(isPhoneRequired, (isNeeded) => {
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
const onInvalidSubmit = ({ errors: submitErrors }: { errors: Partial<Record<string, string>> }) => {
  const steps = Object.keys(submitErrors).flatMap(field => FIELD_STEP[field] ?? []);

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
  if (isPhoneRequired.value) {
    pushEvent(PUBLISH_POST_BLOCKED, { reason: 'phone' });

    return showPhoneNotice();
  }

  pushEvent(CLICK_PUBLISH_POST);
  isLoading.value = true;
  publishError.value = null;

  try {
    const [coverImage] = images.value;

    if (!coverImage) {
      return;
    }

    const preview = await compressOne(
      dataUrlToFile(coverImage.base64, 'preview'),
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
      cityName: getCityById(cityId.value)?.name ?? '',
      image: coverImage.base64,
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

const clearCategory = () => resetCategory({ value: '' });
const clearSubcategory = () => resetSubcategory({ value: '' });

const phoneNotice = computed(() => (isPhoneNoticeVisible.value ? PHONE_REQUIRED_TEXT : ''));
const stepCategoryErrors = computed(() => ({
  category: errors.value.category,
  subcategory: errors.value.subcategory,
  brand: errors.value.brand,
}));
const stepDetailsErrors = computed(() => ({
  price: errors.value.price,
  cityId: errors.value.cityId,
  description: errors.value.description,
}));
const isLoginHintVisible = computed(() => isLastStep.value && !isLoggedIn.value);
const isPublishErrorVisible = computed(() => isLastStep.value && !!publishError.value);
const isPhoneBlockVisible = computed(() => step.value === 3 && isPhoneRequired.value);
const hasPrevStep = computed(() => step.value > 1);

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
    <PostFormPublishedCard
      v-if="publishedPost"
      :post="publishedPost"
      @new-post="startNewPost"
    />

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
      <PostFormStepper
        :steps="WIZARD_STEPS"
        :current="step"
      />

      <PostFormStepCategory
        v-if="step === 1"
        :categoryId="category"
        :subcategoryId="subcategory"
        :brandId="brand"
        :errors="stepCategoryErrors"
        @select-category="selectCategory"
        @select-subcategory="selectSubcategory"
        @select-brand="selectBrand"
        @reset-category="clearCategory"
        @reset-subcategory="clearSubcategory"
      />

      <PostFormStepDetails
        v-if="step === 3"
        v-model:price="price"
        v-model:cityId="cityId"
        v-model:description="description"
        :errors="stepDetailsErrors"
      />

      <ProductAttributesFields
        v-if="step === 3"
        v-model="attributes"
        :fields="attributeFields"
      />

      <div
        v-if="isPhoneBlockVisible"
        ref="phoneBlock"
      >
        <LazyUserPhone :notice="phoneNotice" />
      </div>

      <PostFormStepPhotos
        v-if="step === 2"
        v-model:title="productName"
        :images="images"
        :imagesError="errors.images"
        :isCompressing="isCompressing"
        :compressProgress="compressProgress"
        :compressError="compressError"
        :photoLimitNotice="photoLimitNotice"
        :titleError="errors.productName"
        :titlePlaceholder="titlePlaceholder"
        @add-files="addFiles"
        @make-cover="makeCover"
        @delete-photo="deletePhoto"
      />

      <UAlert
        v-if="isPublishErrorVisible"
        color="error"
        variant="soft"
        title="Não foi possível publicar o anúncio"
        :description="publishErrorText"
        :actions="publishErrorActions"
      />

      <div class="flex flex-col-reverse gap-2 sm:flex-row">
        <UButton
          v-if="hasPrevStep"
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
        v-if="isLoginHintVisible"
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
          @click="showClearConfirm"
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
              @click="hideClearConfirm"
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
