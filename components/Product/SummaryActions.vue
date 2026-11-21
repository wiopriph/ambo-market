<script setup lang="ts">
import { useFavorites } from '~/composables/useFavorites';
import { CLICK_AD_FAVORITE } from '~/constants/analytics-events';


const props = defineProps<{
  postId: string;
  title: string | null;
}>();

const route = useRoute();
const runtimeConfig = useRuntimeConfig();
const toast = useToast();
const { pushEvent } = useAnalyticsEvent();
const { isFavorite, toggleFavorite } = useFavorites();

const isPostFavorite = computed(() => isFavorite(props.postId));
const favoriteClass = computed(() => (isPostFavorite.value ? 'text-red-500' : ''));
const favoriteLabel = computed(() => (isPostFavorite.value ? 'Remover dos favoritos' : 'Adicionar aos favoritos'));

const onFavoriteClick = () => {
  pushEvent(CLICK_AD_FAVORITE, { 'product_id': props.postId });
  toggleFavorite(props.postId);
};

const shareUrl = computed(() => {
  const baseUrl = runtimeConfig.public.appBaseUrl;

  if (!baseUrl) {
    return route.fullPath;
  }

  return new URL(route.fullPath, baseUrl).toString();
});

const copyShareLink = async () => {
  if (!import.meta.client || !navigator.clipboard) {
    return;
  }

  await navigator.clipboard.writeText(shareUrl.value);

  toast.add({
    title: 'Link copiado',
    color: 'success',
    icon: 'i-lucide-check',
  });
};

const shareMenuItems = computed(() => {
  const encodedUrl = encodeURIComponent(shareUrl.value);
  const encodedText = encodeURIComponent(`${props.title || ''} ${shareUrl.value}`.trim());

  return [[
    { label: 'WhatsApp', icon: 'i-simple-icons-whatsapp', to: `https://wa.me/?text=${encodedText}`, target: '_blank' },
    {
      label: 'Facebook',
      icon: 'i-simple-icons-facebook',
      to: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
      target: '_blank',
    },
    { label: 'Copiar link', icon: 'i-lucide-link', onSelect: copyShareLink },
  ]];
});
</script>

<template>
  <UButton
    icon="i-lucide-heart"
    color="neutral"
    variant="ghost"
    size="sm"
    :class="favoriteClass"
    :aria-label="favoriteLabel"
    @click="onFavoriteClick"
  />

  <UDropdownMenu :items="shareMenuItems">
    <UButton
      icon="i-lucide-share-2"
      color="neutral"
      variant="ghost"
      size="sm"
      aria-label="Partilhar anúncio"
    />
  </UDropdownMenu>
</template>
