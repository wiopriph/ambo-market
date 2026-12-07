<script setup lang="ts">
import { TITLE_MAX_LENGTH } from '~/constants/postForm';
import type { ImageInput } from '~/types/post';
import { MAX_POST_PHOTOS } from '~/utils/postDraft';


const props = defineProps<{
  images: ImageInput[];
  imagesError?: string;
  isCompressing: boolean;
  compressProgress: string;
  compressError: string;
  photoLimitNotice: string;
  titleError?: string;
  titlePlaceholder: string;
}>();

const emit = defineEmits<{
  addFiles: [files: File[]];
  makeCover: [index: number];
  deletePhoto: [index: number];
}>();

const title = defineModel<string>('title', { required: true });

const fileInput = ref<HTMLInputElement | null>(null);

const openFileDialog = () => fileInput.value?.click();

const onFilesSelected = (event: Event) => {
  const input = event.target as HTMLInputElement;
  const files = Array.from(input.files ?? []);

  // без сброса повторный выбор того же файла не вызвал бы change
  input.value = '';

  if (files.length) {
    emit('addFiles', files);
  }
};

const photos = computed(() => props.images.map((image, index) => ({
  src: image.base64,
  index,
  isCover: index === 0,
  alt: `Foto ${index + 1}`,
  coverLabel: index === 0 ? 'Foto de capa' : 'Tornar capa',
})));

const photosCounter = computed(() => `${props.images.length}/${MAX_POST_PHOTOS}`);
const canAddMore = computed(() => props.images.length < MAX_POST_PHOTOS);
const titleCounter = computed(() => `${title.value.length}/${TITLE_MAX_LENGTH}`);
</script>

<template>
  <div class="space-y-4">
    <div>
      <div class="flex items-baseline justify-between gap-3">
        <p class="text-base font-semibold text-highlighted">
          Fotos
        </p>

        <span
          class="text-sm text-muted"
          v-text="photosCounter"
        />
      </div>

      <p class="mt-0.5 text-sm text-muted">
        A primeira foto é a capa. Toque noutra foto para a tornar capa.
      </p>

      <p
        v-if="imagesError"
        class="mt-1 text-sm text-error"
        v-text="imagesError"
      />
    </div>

    <input
      ref="fileInput"
      class="hidden"
      accept="image/jpeg,image/png,image/webp,image/bmp"
      type="file"
      multiple
      @change="onFilesSelected"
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
      v-if="photos.length"
      class="grid grid-cols-3 gap-2 sm:grid-cols-4"
    >
      <div
        v-for="photo in photos"
        :key="`product_image_${photo.index}`"
        class="group relative"
      >
        <button
          type="button"
          class="block aspect-square w-full overflow-hidden rounded-xl bg-elevated"
          :aria-label="photo.coverLabel"
          @click="emit('makeCover', photo.index)"
        >
          <img
            :src="photo.src"
            :alt="photo.alt"
            class="size-full object-cover"
          >
        </button>

        <button
          type="button"
          class="absolute right-1.5 top-1.5 flex size-6 items-center justify-center rounded-full bg-black/60 text-white transition-colors hover:bg-black/80"
          aria-label="Remover foto"
          @click="emit('deletePhoto', photo.index)"
        >
          <UIcon
            name="i-lucide-x"
            class="size-3.5"
          />
        </button>

        <span
          v-if="photo.isCover"
          class="pointer-events-none absolute bottom-1.5 left-1.5 rounded-md bg-black/60 px-1.5 py-0.5 text-[11px] font-medium text-white"
        >
          Capa
        </span>
      </div>

      <button
        v-if="canAddMore"
        type="button"
        class="flex aspect-square items-center justify-center rounded-xl border border-dashed border-accented text-muted transition-colors hover:bg-elevated/50 hover:text-highlighted"
        aria-label="Adicionar fotos"
        @click="openFileDialog"
      >
        <UIcon
          name="i-lucide-plus"
          class="size-5"
        />
      </button>
    </div>

    <button
      v-if="!photos.length"
      type="button"
      class="flex w-full flex-col items-center gap-2 rounded-xl border border-dashed border-accented px-4 py-10 text-center transition-colors hover:bg-elevated/50"
      @click="openFileDialog"
    >
      <UIcon
        name="i-lucide-image-plus"
        class="size-7 text-muted"
      />

      <span class="text-sm font-medium text-highlighted">
        Adicionar fotos
      </span>

      <span class="text-xs text-muted">
        Até {{ MAX_POST_PHOTOS }} fotos claras em JPG ou PNG
      </span>
    </button>
  </div>

  <div>
    <UFormField
      label="Título do anúncio"
      :error="titleError"
      name="productName"
      required
    >
      <UInput
        v-model="title"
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
  </div>
</template>
