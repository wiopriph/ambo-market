<script setup lang="ts">
// порог, ниже которого счётчик просмотров скорее отпугивает, чем убеждает
const MIN_VIEWS_TO_SHOW = 100;

const props = defineProps<{
  postId: string;
  title: string | null;
  price: string | number;
  cityName: string | null | undefined;
  date: string;
  viewsCount: number | null;
  // на мобилке блок стоит под галереей и цена идёт первой, на десктопе - в сайдбаре с заголовком сверху
  layout: 'mobile' | 'desktop';
}>();

const isMobile = computed(() => props.layout === 'mobile');
const wrapperClass = computed(() => (isMobile.value ? 'lg:hidden' : 'hidden lg:block'));
const hasViews = computed(() => !!props.viewsCount && props.viewsCount > MIN_VIEWS_TO_SHOW);
</script>

<template>
  <div
    class="rounded-2xl border border-default bg-default px-5 py-4"
    :class="wrapperClass"
  >
    <template v-if="isMobile">
      <div class="flex items-start gap-2">
        <p
          class="flex-1 text-2xl font-bold text-primary"
          v-text="price"
        />

        <ProductSummaryActions
          :postId="postId"
          :title="title"
        />
      </div>

      <h1
        class="mt-1 text-lg font-bold leading-snug text-highlighted"
        v-text="title"
      />
    </template>

    <template v-else>
      <div class="flex items-start gap-2">
        <h1
          class="flex-1 text-xl font-bold text-highlighted"
          v-text="title"
        />

        <ProductSummaryActions
          :postId="postId"
          :title="title"
        />
      </div>

      <p
        class="mt-1 text-2xl font-bold text-primary"
        v-text="price"
      />
    </template>

    <div class="mt-2 flex flex-wrap gap-3 text-sm text-muted">
      <span
        v-if="cityName"
        class="flex items-center gap-1"
      >
        <UIcon
          name="i-lucide-map-pin"
          class="size-4"
        />
        {{ cityName }}
      </span>

      <span
        v-if="date"
        class="flex items-center gap-1"
      >
        <UIcon
          name="i-lucide-calendar-days"
          class="size-4"
        />
        {{ date }}
      </span>

      <span
        v-if="hasViews"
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
</template>
