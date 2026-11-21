<script setup lang="ts">
type CarouselApi = {
  scrollTo: (index: number) => void;
};
type CarouselInstance = {
  emblaApi?: CarouselApi | { value?: CarouselApi };
};

const props = withDefaults(defineProps<{
  images: string[];
  title: string | null;
  // бейдж статуса показывается только у недоступного объявления
  statusLabel?: string;
  statusColor?: 'success' | 'warning' | 'neutral';
}>(), {
  statusLabel: '',
  statusColor: 'neutral',
});

const emit = defineEmits<{
  photoClick: [];
}>();

const FALLBACK_IMAGE = '/blog-placeholder.webp';

const carousel = ref<CarouselInstance | null>(null);
const activeImageIndex = ref(0);

const slides = computed(() => props.images.map((url, index) => ({
  url,
  index,
  alt: props.title ? `${props.title} — foto ${index + 1}` : `Foto ${index + 1}`,
})));

const hasImages = computed(() => slides.value.length > 0);
const hasSeveralImages = computed(() => slides.value.length > 1);
const counterText = computed(() => `${activeImageIndex.value + 1} / ${slides.value.length}`);

watch(slides, () => {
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

  // в зависимости от версии Nuxt UI emblaApi приходит ref-ом или самим объектом
  if ('value' in emblaApi) {
    emblaApi.value?.scrollTo(index);

    return;
  }

  (emblaApi as CarouselApi).scrollTo(index);
};

const selectImage = (index: number) => {
  emit('photoClick');

  activeImageIndex.value = index;
  scrollCarouselTo(index);
};

const isLightboxOpen = ref(false);

const openLightbox = (index: number) => {
  emit('photoClick');

  activeImageIndex.value = index;
  isLightboxOpen.value = true;
};

const getThumbClass = (index: number) =>
  (activeImageIndex.value === index ? 'border-primary' : 'border-transparent opacity-60 hover:opacity-100');
</script>

<template>
  <div class="overflow-hidden rounded-2xl border border-default bg-default">
    <div class="relative">
      <UCarousel
        v-if="hasImages"
        ref="carousel"
        v-slot="{ item: slide }"
        :items="slides"
        :arrows="hasSeveralImages"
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
          :src="FALLBACK_IMAGE"
          :alt="title ?? ''"
          class="h-full w-full object-cover"
        >
      </div>

      <div class="absolute bottom-3 left-3 flex gap-2">
        <UBadge
          v-if="hasSeveralImages"
          color="neutral"
          variant="solid"
          class="bg-black/60 text-white backdrop-blur-sm"
        >
          {{ counterText }}
        </UBadge>

        <UBadge
          v-if="statusLabel"
          :color="statusColor"
          variant="subtle"
          class="backdrop-blur-sm"
        >
          {{ statusLabel }}
        </UBadge>
      </div>
    </div>

    <div
      v-if="hasSeveralImages"
      class="hidden gap-2 overflow-x-auto px-4 py-3 md:flex"
    >
      <button
        v-for="thumb in slides"
        :key="thumb.index"
        type="button"
        class="size-14 shrink-0 overflow-hidden rounded-lg border-2 transition"
        :class="getThumbClass(thumb.index)"
        @click="selectImage(thumb.index)"
      >
        <img
          :src="thumb.url"
          :alt="thumb.alt"
          class="h-full w-full object-cover"
          loading="lazy"
        >
      </button>
    </div>

    <ProductGalleryLightbox
      v-model:open="isLightboxOpen"
      :images="slides"
      :startIndex="activeImageIndex"
      @select="selectImage"
    />
  </div>
</template>
