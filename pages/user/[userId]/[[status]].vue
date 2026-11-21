<script setup lang="ts">
import { useApi } from '~/composables/useApi';


definePageMeta({
  middleware: defineNuxtRouteMiddleware((to) => {
    const { status } = to.params;

    if (!status || ['open', 'closed'].includes(status as string)) {
      return;
    }

    throw createError({ statusCode: 404, statusMessage: 'Page Not Found' });
  }),
});

const route = useRoute();
const api = useApi();

const userId = computed(() => route.params.userId as string);
const currentStatus = computed(() => route.params.status as string || 'all');

const { data: posts } = await useAsyncData(
  () => `posts-${userId.value}-${currentStatus.value}`,
  () => api.users.getPosts(userId.value, route.params.status ? String(route.params.status) : undefined),
  { watch: [() => route.params] },
);

const EMPTY_TEXTS: Record<string, string> = {
  all: 'Ainda não há anúncios.',
  open: 'Nenhum anúncio ativo.',
  closed: 'Nenhum anúncio vendido.',
};

const tabs = computed(() => [
  { label: 'Todos', to: { name: 'user-userId-status', params: { userId: userId.value, status: undefined } } },
  { label: 'Ativo', to: { name: 'user-userId-status', params: { userId: userId.value, status: 'open' } } },
  { label: 'Vendido', to: { name: 'user-userId-status', params: { userId: userId.value, status: 'closed' } } },
]);

const emptyText = computed(() => EMPTY_TEXTS[currentStatus.value] ?? EMPTY_TEXTS.all);
</script>

<template>
  <div class="space-y-5">
    <div class="grid grid-cols-3 gap-1 rounded-xl bg-elevated p-1">
      <NuxtLink
        v-for="tab in tabs"
        :key="tab.label"
        v-slot="{ isExactActive, href, navigate }"
        :to="tab.to"
        custom
      >
        <a
          :href="href"
          class="flex items-center justify-center rounded-lg py-2 text-sm font-medium transition-colors"
          :class="isExactActive
            ? 'bg-default shadow-sm text-highlighted'
            : 'text-muted hover:text-highlighted'"
          @click="navigate"
        >
          {{ tab.label }}
        </a>
      </NuxtLink>
    </div>

    <ProductList
      :list="posts ?? []"
      :emptyText="emptyText"
    />
  </div>
</template>
