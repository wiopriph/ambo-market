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
} from '~/constants/analytics-events';
import { CITIES, getCityById } from '~/constants/cities';
import {
  createPostFormSchema,
  FIELD_ANCHOR,
  FIELD_ORDER,
  getEmptyPostForm,
  getTitlePlaceholder,
  TITLE_MAX_LENGTH,
  type PostFormValues,
  type PublishedPost,
} from '~/constants/postForm';
import { getProductAttributeFields } from '~/constants/productAttributes';
import type { ImageInput } from '~/types/post';
import { loadDraftImages, saveDraftImages } from '~/utils/draftImagesStore';
import formatCurrency from '~/utils/formatCurrency';
import { createUuid, MAX_POST_PHOTOS, parsePostId } from '~/utils/postDraft';
import { getPublishError, PHONE_REQUIRED_TEXT, type PublishError } from '~/utils/publishError';
import { buildPageMeta } from '~/utils/pageMeta';


// страница доступна без логина: авторизация запрашивается при публикации,
// заполненная форма переживает переход на /auth и обратно через черновик
const { currentUser, isLoggedIn, fetchProfile } = useUser();
const api = useApi();

const isPhoneRequired = computed(() => !!currentUser.value && !currentUser.value.phone);

const metaTitle = 'Publicar anúncio grátis - Ambo Market';
const metaDescription = 'Crie um anúncio classificado grátis na Ambo Market. Adicione cidade, categoria, preço, descrição e fotos em poucos passos.';

useHead({ title: metaTitle, meta: buildPageMeta(metaTitle, metaDescription, { isNoindex: true }) });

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

const { value: category } = useField<string>('category');
const { value: subcategory } = useField<string>('subcategory');
const { value: brand } = useField<string>('brand');
const { value: productName } = useField<string>('productName');
const { value: price } = useField<string>('price');
const { value: description } = useField<string>('description');
const { value: images } = useField<ImageInput[]>('images');
const { value: cityId } = useField<string>('cityId');
const { value: attributes } = useField<Record<string, unknown>>('attributes');

const attributeFields = computed(() => getProductAttributeFields(category.value, subcategory.value));
const titlePlaceholder = computed(() => getTitlePlaceholder(category.value));

// город почти всегда совпадает с выбранным на сайте; если там "вся страна",
// подставляем Луанду: оттуда большинство объявлений
const DEFAULT_CITY_ID = 'luanda';

const citiesItems = CITIES
  .filter(city => city.id !== 'all')
  .map(city => ({ value: city.id, label: city.name }));

const { location } = usePosts();

const prefillCity = () => {
  if (cityId.value) {
    return;
  }

  const siteCityId = location.value.cityId;

  cityId.value = siteCityId && siteCityId !== 'all' ? siteCityId : DEFAULT_CITY_ID;
};

// категория, подкатегория и бренд приходят из шторки одним выбором
const applyCategory = (selection: { categoryId: string; subcategoryId: string; brandId: string }) => {
  const isSameGroup = selection.categoryId === category.value && selection.subcategoryId === subcategory.value;

  setFieldValue('category', selection.categoryId);
  setFieldValue('subcategory', selection.subcategoryId);
  setFieldValue('brand', selection.brandId);

  // набор характеристик зависит от подкатегории
  if (!isSameGroup) {
    setFieldValue('attributes', {}, false);
  }
};

const isDetailsOpen = ref(false);

const toggleDetails = () => {
  isDetailsOpen.value = !isDetailsOpen.value;
};

const { pushEvent } = useAnalyticsEvent();

const isClearConfirmVisible = ref(false);

const showClearConfirm = () => {
  isClearConfirmVisible.value = true;
};

const hideClearConfirm = () => {
  isClearConfirmVisible.value = false;
};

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
  };

  // город подставляется сам, поэтому один он черновиком не считается
  const { id: _id, cityId: _cityId, ...fields } = draft;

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

onMounted(() => {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    const draft = raw ? JSON.parse(raw) : null;

    draftId.value = parsePostId(draft?.id) ?? createUuid();

    if (draft || draftImages.value.length) {
      // step остался в черновиках времён пошаговой формы
      const { step: _legacyStep, id: _savedId, ...draftFields } = draft ?? {};

      resetForm({
        values: {
          ...getEmptyPostForm(),
          ...draftFields,
          images: draftImages.value,
        },
      });

      // заполненные характеристики не должны прятаться в свёрнутом блоке
      isDetailsOpen.value = Object.keys(draftFields.attributes ?? {}).length > 0;
    }
  } catch {
    localStorage.removeItem(DRAFT_KEY);
    draftId.value = createUuid();
  }

  prefillCity();
  restoreDraftImages();
});

watch(
  [category, subcategory, brand, productName, price, description, cityId, attributes, images],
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
  isDetailsOpen.value = false;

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

// Enter в поле ввода публиковал бы недозаполненную форму: он только убирает клавиатуру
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

// после неудачной отправки показываем самое верхнее поле с ошибкой
const onInvalidSubmit = ({ errors: submitErrors }: { errors: Partial<Record<string, string>> }) => {
  const failedFields = Object.keys(submitErrors).map(field => FIELD_ANCHOR[field as keyof PostFormValues] ?? field);
  const firstField = FIELD_ORDER.find(field => failedFields.includes(field));

  if (firstField) {
    document.querySelector(`[data-field="${firstField}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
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

const phoneNotice = computed(() => (isPhoneNoticeVisible.value ? PHONE_REQUIRED_TEXT : ''));
const categoryError = computed(() => errors.value.category || errors.value.subcategory || errors.value.brand);
const titleCounter = computed(() => `${productName.value.length}/${TITLE_MAX_LENGTH}`);
// подсказка под ценой: введённое число в читаемом виде, "1 500 000 kz"
const priceHint = computed(() => (Number(price.value) > 0 ? formatCurrency(price.value) : ''));
const hasAttributeFields = computed(() => attributeFields.value.length > 0);
const detailsIcon = computed(() => (isDetailsOpen.value ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'));
const isLoginHintVisible = computed(() => !isLoggedIn.value);
</script>

<template>
  <div class="mx-auto w-full max-w-2xl pb-20 lg:pb-0">
    <PostFormPublishedCard
      v-if="publishedPost"
      :post="publishedPost"
      @new-post="startNewPost"
    />

    <form
      v-else
      class="space-y-6"
      @submit.prevent="createPost"
      @keydown.enter="blurOnEnter"
    >
      <div>
        <h1 class="text-xl font-semibold text-highlighted sm:text-2xl">
          Publicar anúncio
        </h1>

        <p class="mt-1 text-sm text-muted">
          Grátis e em menos de um minuto.
        </p>
      </div>

      <PostFormPhotos
        data-field="images"
        :images="images"
        :imagesError="errors.images"
        :isCompressing="isCompressing"
        :compressProgress="compressProgress"
        :compressError="compressError"
        :photoLimitNotice="photoLimitNotice"
        @add-files="addFiles"
        @make-cover="makeCover"
        @delete-photo="deletePhoto"
      />

      <UFormField
        data-field="productName"
        label="Título"
        :error="errors.productName"
        name="productName"
        required
      >
        <UInput
          v-model="productName"
          name="productName"
          type="text"
          :placeholder="titlePlaceholder"
          :maxlength="TITLE_MAX_LENGTH"
          size="lg"
          class="w-full"
        />

        <template #hint>
          <span
            class="text-xs text-muted"
            v-text="titleCounter"
          />
        </template>
      </UFormField>

      <PostFormCategoryField
        data-field="category"
        :categoryId="category"
        :subcategoryId="subcategory"
        :brandId="brand"
        :error="categoryError"
        @select="applyCategory"
      />

      <div class="grid gap-6 sm:grid-cols-2">
        <UFormField
          data-field="price"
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
              v-if="priceHint"
              class="text-xs text-muted"
              v-text="priceHint"
            />
          </template>
        </UFormField>

        <UFormField
          data-field="cityId"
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

      <UFormField
        label="Descrição"
        hint="Opcional"
        :error="errors.description"
        name="description"
      >
        <UTextarea
          v-model="description"
          name="description"
          placeholder="Estado, tempo de uso, entrega..."
          :rows="3"
          :maxrows="10"
          autoresize
          size="lg"
          class="w-full"
        />
      </UFormField>

      <div
        v-if="hasAttributeFields"
        class="border-t border-default pt-4"
      >
        <button
          type="button"
          class="flex w-full items-center gap-3 text-left"
          :aria-expanded="isDetailsOpen"
          @click="toggleDetails"
        >
          <span class="min-w-0 flex-1">
            <span class="block text-sm font-medium text-highlighted">
              Mais detalhes
            </span>

            <span class="block text-sm text-muted">
              Opcional — ajuda a vender mais depressa
            </span>
          </span>

          <UIcon
            :name="detailsIcon"
            class="size-5 shrink-0 text-muted"
          />
        </button>

        <ProductAttributesFields
          v-if="isDetailsOpen"
          v-model="attributes"
          :fields="attributeFields"
          class="mt-4"
        />
      </div>

      <div
        v-if="isPhoneRequired"
        ref="phoneBlock"
      >
        <LazyUserPhone :notice="phoneNotice" />
      </div>

      <UAlert
        v-if="publishError"
        color="error"
        variant="soft"
        title="Não foi possível publicar o anúncio"
        :description="publishErrorText"
        :actions="publishErrorActions"
      />

      <p
        v-if="isLoginHintVisible"
        class="text-center text-xs text-muted lg:text-left"
      >
        Para publicar, inicie sessão no próximo passo — o anúncio fica guardado.
      </p>

      <!-- на мобилке кнопка закреплена на месте нижней навигации -->
      <div class="fixed inset-x-0 bottom-0 z-20 border-t border-default bg-default px-4 pb-[env(safe-area-inset-bottom)] max-lg:m-0 lg:static lg:z-auto lg:border-t-0 lg:px-0 lg:pb-0">
        <div class="flex h-16 items-center lg:h-auto">
          <UButton
            type="submit"
            color="primary"
            size="lg"
            :loading="isLoading"
            label="Publicar anúncio"
            class="w-full justify-center lg:w-auto lg:px-8"
          />
        </div>
      </div>

      <template v-if="hasDraftContent">
        <UButton
          v-if="!isClearConfirmVisible"
          type="button"
          color="neutral"
          variant="ghost"
          size="sm"
          label="Limpar formulário"
          class="mx-auto flex text-muted lg:mx-0"
          @click="showClearConfirm"
        />

        <div
          v-else
          class="space-y-3 rounded-xl border border-default px-5 py-4 text-center"
        >
          <p class="text-sm text-default">
            Apagar o texto e as fotos deste anúncio?
          </p>

          <div class="flex gap-2">
            <UButton
              type="button"
              color="error"
              variant="soft"
              label="Sim, limpar"
              class="flex-1 justify-center"
              @click="clearFields"
            />

            <UButton
              type="button"
              color="neutral"
              variant="outline"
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
      class="fixed inset-0 z-[60] flex flex-col items-center justify-center gap-3 bg-default/95 px-6 text-center"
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
