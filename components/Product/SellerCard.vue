<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router';
import type { PostSeller } from '~/types/post';
import { formatFullDate } from '~/utils/formatDate';


const props = defineProps<{
  seller: PostSeller;
  profileRoute?: RouteLocationRaw;
}>();

const memberSince = computed(() =>
  (props.seller.createdAt ? `Membro desde ${formatFullDate(props.seller.createdAt, 'pt')}` : ''));

const activePosts = computed(() => {
  const activeCount = props.seller.activePostsCount;

  if (!activeCount) {
    return '';
  }

  return activeCount === 1 ? '1 anúncio ativo' : `${activeCount} anúncios ativos`;
});

const hasMeta = computed(() => !!memberSince.value || !!activePosts.value);

const avatar = computed(() => ({
  src: props.seller.avatarUrl ?? undefined,
  alt: props.seller.name ?? undefined,
  text: props.seller.name?.slice(0, 2).toUpperCase(),
}));

const sellerName = computed(() => props.seller.name ?? undefined);
</script>

<template>
  <div class="rounded-2xl border border-default bg-default divide-y divide-default overflow-hidden">
    <div class="px-5 py-4">
      <UUser
        :name="sellerName"
        :avatar="avatar"
        :to="profileRoute"
        size="lg"
      >
        <template
          v-if="hasMeta"
          #description
        >
          <span
            v-if="memberSince"
            class="block"
            v-text="memberSince"
          />

          <span
            v-if="activePosts"
            class="block"
            v-text="activePosts"
          />
        </template>

        <template
          v-else
          #description
        >
          Vendedor
        </template>
      </UUser>
    </div>

    <slot />
  </div>
</template>
