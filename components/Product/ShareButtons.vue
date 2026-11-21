<script setup lang="ts">
import { SHARE_CLICK } from '~/constants/analytics-events';
import formatCurrency from '~/utils/formatCurrency';
import { resolveBaseUrl } from '~/utils/baseUrl';
import { getPostRoute } from '~/utils/getPostRoute';
import {
  buildShareText,
  buildShareUrl,
  buildWhatsAppLink,
  type ShareChannel,
  type SharePlacement,
} from '~/utils/sharePost';


type SharedPost = {
  id: string;
  title?: string | null;
  price?: number | string | null;
  cityId?: string | null;
  categoryId: string;
  subcategoryId?: string | null;
  brandId?: string | null;
};

const props = defineProps<{
  post: SharedPost;
  placement: SharePlacement;
}>();

const router = useRouter();
const config = useRuntimeConfig();
const toast = useToast();
const { pushEvent } = useAnalyticsEvent();

const baseUrl = resolveBaseUrl(config.public.appBaseUrl);

const pageUrl = computed(() => {
  const route = getPostRoute({
    cityId: props.post.cityId || 'all',
    categoryId: props.post.categoryId,
    subcategoryId: props.post.subcategoryId ?? undefined,
    brandId: props.post.brandId ?? undefined,
    productId: props.post.id,
  });

  return `${baseUrl}${router.resolve(route).href}`;
});

const priceText = computed(() => Number(props.post.price) > 0 ? String(formatCurrency(props.post.price ?? '')) : '');

const whatsappLink = computed(() => buildWhatsAppLink(buildShareText({
  title: props.post.title,
  price: priceText.value,
  url: buildShareUrl(pageUrl.value, 'whatsapp', props.placement),
})));

const trackShare = (channel: ShareChannel) => {
  pushEvent(SHARE_CLICK, { channel, 'product_id': props.post.id, placement: props.placement });
};

const copyLink = async () => {
  trackShare('copy_link');

  try {
    await navigator.clipboard.writeText(buildShareUrl(pageUrl.value, 'copy_link', props.placement));

    toast.add({ title: 'Link copiado', color: 'success', icon: 'i-lucide-check' });
  } catch {
    // буфер обмена недоступен без HTTPS и в некоторых встроенных браузерах
    toast.add({ title: 'Não foi possível copiar o link', color: 'error', icon: 'i-lucide-x' });
  }
};
</script>

<template>
  <div class="flex flex-col gap-2">
    <UButton
      :to="whatsappLink"
      target="_blank"
      rel="noopener noreferrer"
      color="primary"
      size="lg"
      icon="i-simple-icons-whatsapp"
      label="Partilhar no WhatsApp"
      class="justify-center"
      @click="trackShare('whatsapp')"
    />

    <UButton
      type="button"
      color="neutral"
      variant="soft"
      size="lg"
      icon="i-lucide-link"
      label="Copiar link"
      class="justify-center"
      @click="copyLink"
    />
  </div>
</template>
