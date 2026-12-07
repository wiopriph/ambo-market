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

const EMPTY_STATES: Record<string, { title: string; text: string }> = {
  all: { title: 'Ainda sem anúncios', text: 'Este vendedor ainda não publicou nada.' },
  open: { title: 'Sem anúncios ativos', text: 'De momento este vendedor não tem nada à venda.' },
  closed: { title: 'Sem anúncios vendidos', text: 'Os anúncios que o vendedor fechar aparecem aqui.' },
};

// полный список уже загружен родительской страницей профиля
const { data: allPosts } = useNuxtData<{ status: string }[]>(`user-posts-all-${userId.value}`);

const countByStatus = (status: string) => (allPosts.value ?? []).filter(post => post.status === status).length;

const tabs = computed(() => [
  { label: 'Todos', status: undefined, count: (allPosts.value ?? []).length },
  { label: 'Ativos', status: 'open', count: countByStatus('open') },
  { label: 'Vendidos', status: 'closed', count: countByStatus('closed') },
].map(tab => ({
  ...tab,
  to: { name: 'user-userId-status', params: { userId: userId.value, status: tab.status } },
  isActive: (tab.status ?? 'all') === currentStatus.value,
})));

const emptyState = computed(() => EMPTY_STATES[currentStatus.value] ?? EMPTY_STATES.all);
</script>

<template>
  <div class="space-y-5">
    <div class="flex gap-2 overflow-x-auto">
      <NuxtLink
        v-for="tab in tabs"
        :key="tab.label"
        v-slot="{ href, navigate }"
        :to="tab.to"
        custom
      >
        <a
          :href="href"
          class="flex shrink-0 items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-medium transition-colors"
          :class="tab.isActive ? 'bg-inverted text-inverted' : 'bg-elevated text-muted hover:text-highlighted'"
          :aria-current="tab.isActive ? 'page' : undefined"
          @click="navigate"
        >
          {{ tab.label }}

          <span
            class="opacity-70"
            v-text="tab.count"
          />
        </a>
      </NuxtLink>
    </div>

    <ProductList
      :list="posts ?? []"
      :emptyTitle="emptyState?.title"
      :emptyText="emptyState?.text"
      :hasFeedbackLink="false"
    />
  </div>
</template>
