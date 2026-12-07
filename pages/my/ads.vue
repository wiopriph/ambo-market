<script setup lang="ts">
import { useApi } from '~/composables/useApi';
import { useUser } from '~/composables/useUser';
import { POST_STATUSES } from '~/constants/post-statuses';
import type { PostCard } from '~/types/post';
import formatCurrency from '~/utils/formatCurrency';
import { formatFullDate } from '~/utils/formatDate';
import { getPostCardRoute } from '~/utils/getPostRoute';


useHead({ title: 'Meus anúncios - Ambo Market' });

const route = useRoute();
const { uid } = useUser();
const api = useApi();

const STATUSES = ['open', 'closed'] as const;

const currentStatus = computed(() => {
  const status = route.query.status as string;

  return STATUSES.includes(status as typeof STATUSES[number]) ? status : 'all';
});

// грузим все объявления разом: вкладки фильтруют на клиенте и показывают счётчики
const { data: allPosts, status: fetchStatus } = await useAsyncData(
  'my-posts-all',
  async (): Promise<PostCard[]> => (uid.value ? api.users.getPosts(uid.value) : []),
  { watch: [uid] },
);

const isLoading = computed(() => fetchStatus.value === 'pending' && !allPosts.value?.length);

const countByStatus = (status: string) => (allPosts.value ?? []).filter(post => post.status === status).length;

const posts = computed(() => (allPosts.value ?? []).filter(
  post => currentStatus.value === 'all' || post.status === currentStatus.value,
));

const EMPTY_STATES: Record<string, { title: string; text: string }> = {
  all: { title: 'Ainda não tem anúncios', text: 'Publique o primeiro: é grátis e demora um minuto.' },
  open: { title: 'Nenhum anúncio ativo', text: 'Os anúncios publicados aparecem aqui.' },
  closed: { title: 'Nenhum anúncio vendido', text: 'Os anúncios que fechar aparecem aqui.' },
};

const tabs = computed(() => [
  { label: 'Todos', status: 'all', count: (allPosts.value ?? []).length },
  { label: 'Ativos', status: 'open', count: countByStatus(POST_STATUSES.OPEN) },
  { label: 'Vendidos', status: 'closed', count: countByStatus(POST_STATUSES.CLOSED) },
].map(tab => ({
  ...tab,
  to: { name: 'my-ads', query: tab.status === 'all' ? {} : { status: tab.status } },
  isActive: tab.status === currentStatus.value,
})));

const emptyState = computed(() => EMPTY_STATES[currentStatus.value] ?? EMPTY_STATES.all);
const isAllTab = computed(() => currentStatus.value === 'all');

const metaLine = (post: PostCard) => [
  post.createdAt ? formatFullDate(post.createdAt, 'pt') : '',
  post.location?.cityName,
].filter(Boolean).join(' · ');

const closingPostId = ref<string | null>(null);

const openCloseModal = (postId: string) => {
  closingPostId.value = postId;
};

const markPostClosed = () => {
  allPosts.value = (allPosts.value ?? []).map(
    post => (post.id === closingPostId.value ? { ...post, status: POST_STATUSES.CLOSED } : post),
  );
};
</script>

<template>
  <div class="space-y-4">
    <h1 class="text-xl font-semibold text-highlighted sm:text-2xl">
      Meus anúncios
    </h1>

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
            v-if="!isLoading"
            class="opacity-70"
            v-text="tab.count"
          />
        </a>
      </NuxtLink>
    </div>

    <ul
      v-if="isLoading"
      class="divide-y divide-default border-y border-default"
    >
      <li
        v-for="index in 4"
        :key="index"
        class="flex items-center gap-3 py-3"
      >
        <USkeleton class="size-18 shrink-0 rounded-lg" />

        <div class="flex-1">
          <USkeleton class="h-4 w-3/5" />

          <USkeleton class="mt-2 h-4 w-24" />

          <USkeleton class="mt-2 h-3 w-1/3" />
        </div>
      </li>
    </ul>

    <ul
      v-else-if="posts.length"
      class="divide-y divide-default border-y border-default"
    >
      <li
        v-for="post in posts"
        :key="post.id"
        class="flex flex-col gap-3 py-3 sm:flex-row sm:items-center"
      >
        <NuxtLink
          :to="getPostCardRoute(post)"
          class="group flex min-w-0 flex-1 items-center gap-3"
        >
          <div class="relative size-18 shrink-0 overflow-hidden rounded-lg bg-elevated">
            <img
              v-if="post.preview"
              :src="post.preview"
              :alt="post.title || ''"
              width="144"
              height="144"
              loading="lazy"
              class="absolute inset-0 size-full object-cover"
              :class="{ 'opacity-60': post.status === POST_STATUSES.CLOSED }"
            >
          </div>

          <div class="min-w-0 flex-1">
            <div class="truncate text-sm text-default group-hover:text-highlighted">
              {{ post.title }}
            </div>

            <div class="mt-0.5 truncate text-base font-semibold text-highlighted">
              {{ formatCurrency(post.price) }}
            </div>

            <div class="mt-0.5 truncate text-xs text-muted">
              {{ metaLine(post) }}
            </div>
          </div>
        </NuxtLink>

        <UButton
          v-if="post.status === POST_STATUSES.OPEN"
          label="Marcar como vendido"
          color="neutral"
          variant="outline"
          size="sm"
          class="justify-center sm:shrink-0"
          @click="openCloseModal(post.id)"
        />

        <span
          v-else
          class="text-sm text-muted sm:shrink-0"
        >
          Vendido
        </span>
      </li>
    </ul>

    <div
      v-else
      class="flex flex-col items-center gap-3 pb-10"
    >
      <UEmpty
        icon="i-lucide-package-search"
        :title="emptyState?.title"
        :description="emptyState?.text"
        class="pb-0 sm:pb-0"
      />

      <UButton
        v-if="isAllTab"
        label="Publicar anúncio"
        icon="i-lucide-plus"
        :to="{ name: 'product-create' }"
      />
    </div>

    <LazyProductCloseModal
      v-if="closingPostId"
      :postId="closingPostId"
      @change-status="markPostClosed"
      @close="closingPostId = null"
    />
  </div>
</template>
