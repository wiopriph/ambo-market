<script setup lang="ts">
const props = withDefaults(defineProps<{
  expandOnMount?: boolean;
}>(), {
  expandOnMount: false,
});

const contentRef = ref<HTMLElement | null>(null);
const isExpanded = ref(props.expandOnMount);
const isOverflowing = ref(false);

const heightClass = computed(() => {
  if (isExpanded.value) {
    return 'max-h-none';
  }

  return isOverflowing.value ? 'max-h-[300px]' : '';
});

onMounted(() => {
  if (contentRef.value) {
    isOverflowing.value = contentRef.value.scrollHeight > 300;
  }
});
</script>

<template>
  <div class="relative">
    <div
      ref="contentRef"
      class="overflow-hidden transition-[max-height] duration-300"
      :class="heightClass"
    >
      <slot />
    </div>

    <div
      v-if="isOverflowing && !isExpanded"
      class="absolute bottom-0 left-0 right-0 flex justify-center bg-gradient-to-t from-default pb-1 pt-8"
    >
      <UButton
        label="Mostrar mais"
        color="neutral"
        variant="outline"
        size="sm"
        class="rounded-full"
        @click="isExpanded = true"
      />
    </div>
  </div>
</template>
