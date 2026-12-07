<script setup lang="ts">
import { useApi } from '~/composables/useApi';
import { useUser } from '~/composables/useUser';


useHead({ title: 'Meus anúncios - Ambo Market' });

const route = useRoute();
const { uid } = useUser();
const api = useApi();

const STATUSES = ['open', 'closed'] as const;

const currentStatus = computed(() => {
  const status = route.query.status as string;

  return STATUSES.includes(status as typeof STATUSES[number]) ? status : 'all';
});

const { data: posts, status: fetchStatus } = await useAsyncData(
  () => `my-posts-${currentStatus.value}`,
  async () => uid.value ?
    api.users.getPosts(uid.value, currentStatus.value === 'all' ? undefined : currentStatus.value) :
    [],
  { watch: [uid, currentStatus] },
);

const isLoading = computed(() => fetchStatus.value === 'pending');

const EMPTY_STATES: Record<string, { title: string; text: string }> = {
  all: { title: 'Ainda não tem anúncios', text: 'Publique o primeiro: é grátis e demora um minuto.' },
  open: { title: 'Nenhum anúncio ativo', text: 'Os anúncios publicados aparecem aqui.' },
  closed: { title: 'Nenhum anúncio vendido', text: 'Os anúncios que fechar aparecem aqui.' },
};

const TABS = [
  { label: 'Todos', status: 'all' },
  { label: 'Ativo', status: 'open' },
  { label: 'Vendido', status: 'closed' },
];

const tabs = computed(() => TABS.map(tab => ({
  label: tab.label,
  to: { name: 'my-ads', query: tab.status === 'all' ? {} : { status: tab.status } },
  isActive: tab.status === currentStatus.value,
})));

const emptyState = computed(() => EMPTY_STATES[currentStatus.value] ?? EMPTY_STATES.all);
const isAllTab = computed(() => currentStatus.value === 'all');
</script>

<template>
  <div class="space-y-4">
    <h1 class="text-xl font-semibold text-highlighted sm:text-2xl">
      Meus anúncios
    </h1>

    <div class="flex gap-2">
      <NuxtLink
        v-for="tab in tabs"
        :key="tab.label"
        v-slot="{ href, navigate }"
        :to="tab.to"
        custom
      >
        <a
          :href="href"
          class="rounded-full px-4 py-1.5 text-sm font-medium transition-colors"
          :class="tab.isActive ? 'bg-inverted text-inverted' : 'bg-elevated text-muted hover:text-highlighted'"
          :aria-current="tab.isActive ? 'page' : undefined"
          @click="navigate"
        >
          {{ tab.label }}
        </a>
      </NuxtLink>
    </div>

    <ProductList
      :list="(posts as any)"
      :isLoading="isLoading"
      :emptyTitle="emptyState?.title"
      :emptyText="emptyState?.text"
      :hasFeedbackLink="false"
    >
      <template
        v-if="isAllTab"
        #emptyAction
      >
        <UButton
          label="Publicar anúncio"
          icon="i-lucide-plus"
          :to="{ name: 'product-create' }"
        />
      </template>
    </ProductList>
  </div>
</template>
