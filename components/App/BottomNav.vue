<script setup lang="ts">
import { usePosts } from '~/composables/usePosts';
import { useUser } from '~/composables/useUser';
import { useChatUnread } from '~/composables/useChatUnread';
import { getLoginRoute } from '~/utils/authRedirect';
import {
  CLICK_CHATS_BUTTON,
  CLICK_FAVORITES_BUTTON,
  CLICK_LOGIN_BUTTON,
  CLICK_POST_AD_BUTTON,
  CLICK_USER_BUTTON,
} from '~/constants/analytics-events';


const route = useRoute();
const { pushEvent } = useAnalyticsEvent();
const { isLoggedIn } = useUser();
const { cityId, isPriorityCity } = usePosts();
const { count: unreadCount, badgeText: unreadBadge } = useChatUnread();

const routeName = computed(() => String(route.name ?? ''));

// у страницы товара свой закреплённый блок контактов, а переписка
// на мобилке полноэкранная - навигацию там не показываем
const isHidden = computed(() => routeName.value.includes('productId') || routeName.value === 'my-chats-chatId');

const homeRoute = computed(() => (isPriorityCity.value ?
  { name: 'cityId', params: { cityId: cityId.value } } :
  { name: 'index' }));

const isFavoritesActive = computed(() => routeName.value.startsWith('my-favorites'));
const isChatsActive = computed(() => routeName.value.startsWith('my-chats'));

const tabs = computed(() => [
  {
    label: 'Início',
    icon: 'i-lucide-house',
    to: homeRoute.value,
    isActive: routeName.value === 'index' || routeName.value === 'cityId',
  },
  {
    label: 'Favoritos',
    icon: 'i-lucide-heart',
    to: { name: 'my-favorites' },
    event: CLICK_FAVORITES_BUTTON,
    isActive: isFavoritesActive.value,
  },
  {
    label: 'Vender',
    icon: 'i-lucide-plus',
    to: { name: 'product-create' },
    event: CLICK_POST_AD_BUTTON,
    isAccent: true,
  },
  {
    label: 'Mensagens',
    icon: 'i-lucide-message-circle',
    to: { name: 'my-chats' },
    event: CLICK_CHATS_BUTTON,
    isActive: isChatsActive.value,
    badge: unreadCount.value ? unreadBadge.value : undefined,
  },
  isLoggedIn.value ?
    {
      label: 'Conta',
      icon: 'i-lucide-user',
      to: { name: 'my-ads' },
      event: CLICK_USER_BUTTON,
      // у избранного и сообщений свои вкладки, остальной /my - это аккаунт
      isActive: routeName.value.startsWith('my') && !isFavoritesActive.value && !isChatsActive.value,
    } :
    {
      label: 'Entrar',
      icon: 'i-lucide-user',
      to: getLoginRoute(route),
      event: CLICK_LOGIN_BUTTON,
      isActive: routeName.value.startsWith('auth'),
    },
]);

const onTabClick = (event?: string) => {
  if (event) {
    pushEvent(event);
  }
};
</script>

<template>
  <template v-if="!isHidden">
    <!-- распорка: не даёт фиксированной навигации перекрывать футер -->
    <div class="h-16 md:hidden" />

    <nav class="fixed inset-x-0 bottom-0 z-40 border-t border-default bg-default/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      <div class="grid h-16 grid-cols-5">
        <NuxtLink
          v-for="tab in tabs"
          :key="tab.label"
          :to="tab.to"
          :aria-current="tab.isActive ? 'page' : undefined"
          class="relative flex flex-col items-center justify-end gap-1 pb-2 text-xs font-medium leading-none transition-colors"
          :class="tab.isActive ? 'text-primary' : 'text-muted'"
          @click="onTabClick(tab.event)"
        >
          <span
            v-if="tab.isActive"
            class="absolute -top-px h-0.5 w-8 rounded-full bg-primary"
          />

          <span
            v-if="tab.isAccent"
            class="-mt-2 flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-inverted shadow-lg shadow-primary/40 transition active:scale-95"
          >
            <UIcon
              :name="tab.icon"
              class="size-6"
            />
          </span>

          <span
            v-else
            class="relative"
          >
            <UIcon
              :name="tab.icon"
              class="size-6"
            />

            <span
              v-if="tab.badge"
              class="absolute -right-2 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[9px] font-bold leading-none text-inverted"
              v-text="tab.badge"
            />
          </span>

          <span v-text="tab.label" />
        </NuxtLink>
      </div>
    </nav>
  </template>
</template>
