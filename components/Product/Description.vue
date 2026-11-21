<script setup lang="ts">
defineProps<{
  description: string | null;
  details: { label: string; value: string; icon: string }[];
}>();
</script>

<template>
  <div
    v-if="description"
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
        v-text="description"
      />
    </div>
  </div>

  <div
    v-if="details.length"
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
        v-for="item in details"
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
</template>
