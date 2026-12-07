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
}>();

const hasViews = computed(() => !!props.viewsCount && props.viewsCount > MIN_VIEWS_TO_SHOW);

const metaLine = computed(() => [
  props.cityName,
  props.date,
  hasViews.value ? `${props.viewsCount} visualizações` : '',
].filter(Boolean).join(' · '));
</script>

<template>
  <div>
    <div class="flex items-start gap-2">
      <p
        class="flex-1 text-3xl font-semibold tracking-tight text-highlighted"
        v-text="price"
      />

      <ProductSummaryActions
        :postId="postId"
        :title="title"
      />
    </div>

    <h1
      class="mt-1.5 text-lg font-medium leading-snug text-highlighted"
      v-text="title"
    />

    <p
      v-if="metaLine"
      class="mt-2 text-sm text-muted"
      v-text="metaLine"
    />
  </div>
</template>
