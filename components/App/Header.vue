<script setup lang="ts">
import {
  CLICK_CHATS_BUTTON,
  CLICK_FAVORITES_BUTTON,
  CLICK_LOGIN_BUTTON,
  CLICK_MY_ADS_BUTTON,
  CLICK_POST_AD_BUTTON,
  CLICK_SETTINGS_BUTTON,
} from '~/constants/analytics-events';
import { usePosts } from '~/composables/usePosts';
import { useUser } from '~/composables/useUser';
import { useChatUnread } from '~/composables/useChatUnread';
import { getLoginRoute } from '~/utils/authRedirect';


const route = useRoute();
const { pushEvent } = useAnalyticsEvent();

const { cityId, isPriorityCity } = usePosts();

const indexRoute = computed(() => {
  if (isPriorityCity.value) {
    return { name: 'cityId', params: { cityId: cityId.value } };
  }

  return { name: 'index' };
});

const {
  isLoggedIn,
  currentUser,
} = useUser();

const goToLogin = () => {
  pushEvent(CLICK_LOGIN_BUTTON);

  navigateTo(getLoginRoute(route));
};

const goToCreatePage = () => {
  pushEvent(CLICK_POST_AD_BUTTON);

  navigateTo({ name: 'product-create' });
};

// разделы аккаунта: гостю показываем те же ссылки, они ведут на вход
const accountLinks = [
  { label: 'Meus anúncios', icon: 'i-lucide-list', to: { name: 'my-ads' }, event: CLICK_MY_ADS_BUTTON },
  { label: 'Mensagens', icon: 'i-lucide-message-circle', to: { name: 'my-chats' }, event: CLICK_CHATS_BUTTON, hasBadge: true },
  { label: 'Favoritos', icon: 'i-lucide-heart', to: { name: 'my-favorites' }, event: CLICK_FAVORITES_BUTTON },
];

const profileName = computed(() => currentUser.value?.name || 'Conta');
const profileInitial = computed(() => profileName.value.charAt(0).toUpperCase());

const { count: unreadCount, badgeText: unreadBadge } = useChatUnread();

// переписка на мобилке полноэкранная - хедер там не нужен
const isChatDetailPage = computed(() => useRoute().name === 'my-chats-chatId');
</script>

<template>
  <!-- служебная строка не закреплена: при прокрутке остаётся только строка с поиском -->
  <nav
    aria-label="Conta"
    class="hidden bg-default md:block"
  >
    <div class="mx-auto flex h-9 max-w-[1280px] items-center gap-6 px-6">
      <FilterCitySelect variant="bar" />

      <NuxtLink
        v-for="link in accountLinks"
        :key="link.label"
        :to="link.to"
        class="flex items-center gap-1.5 text-sm text-muted transition-colors first-of-type:ml-auto hover:text-highlighted"
        @click="pushEvent(link.event)"
      >
        <UIcon
          :name="link.icon"
          class="size-4"
        />

        {{ link.label }}

        <span
          v-if="link.hasBadge && unreadCount"
          class="flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold leading-none text-inverted"
          v-text="unreadBadge"
        />
      </NuxtLink>
    </div>
  </nav>

  <header
    class="sticky top-0 z-50 border-b border-default bg-default"
    :class="isChatDetailPage ? 'hidden md:block' : ''"
  >
    <div class="mx-auto max-w-[1280px] px-4 sm:px-6">
      <div class="flex flex-wrap items-center gap-x-4 gap-y-2 py-2 lg:h-12 lg:items-stretch lg:py-0">
        <ULink
          :to="indexRoute"
          aria-label="Página inicial"
          class="order-1 shrink-0 lg:flex lg:items-center"
        >
          <img
            src="/icon-logo.svg"
            alt="Ambo Market"
            width="180"
            height="32"
            class="h-6 w-auto dark:invert"
          >
        </ULink>

        <div class="order-2 ml-auto flex shrink-0 items-center gap-2 lg:order-3 lg:ml-0 lg:self-center">
          <UButton
            color="primary"
            icon="i-lucide-plus"
            size="md"
            label="Publicar anúncio"
            class="hidden md:inline-flex"
            @click="goToCreatePage"
          />

          <!-- меню у аватара нет: разделы стоят в служебной строке и нижней навигации, выход лежит в настройках -->
          <UButton
            v-if="isLoggedIn && currentUser"
            :to="{ name: 'my-settings' }"
            aria-label="Configurações"
            color="neutral"
            variant="ghost"
            class="rounded-full p-0"
            @click="pushEvent(CLICK_SETTINGS_BUTTON)"
          >
            <UAvatar
              referrerpolicy="no-referrer"
              :src="currentUser.avatarUrl || undefined"
              :alt="profileName"
              :text="profileInitial"
              size="md"
            />
          </UButton>

          <UButton
            v-else
            label="Entrar"
            color="neutral"
            variant="ghost"
            size="md"
            @click="goToLogin"
          />
        </div>

        <div class="order-3 w-full lg:order-2 lg:flex lg:w-auto lg:flex-1 lg:items-center">
          <FilterSearchBar />
        </div>
      </div>
    </div>
  </header>
</template>
