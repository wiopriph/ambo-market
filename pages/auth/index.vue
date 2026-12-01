<script setup lang="ts">
import { useUser } from '~/composables/useUser';
import { CLICK_CREATE_ACCOUNT } from '~/constants/analytics-events';
import { AUTH_MODES, type AuthMode } from '~/constants/auth';
import { getSafeRedirectPath } from '~/utils/authRedirect';
import { buildPageMeta } from '~/utils/pageMeta';


definePageMeta({ middleware: 'guest' });

const MODE_TABS = Object.entries(AUTH_MODES).map(([value, { label }]) => ({ value, label }));

const DESCRIPTION = 'Aceda à sua conta Ambo Market ou crie uma nova para publicar classificados grátis e falar com compradores em Angola.';

const route = useRoute();
const { pushEvent } = useAnalyticsEvent();
const { isLoggedIn } = useUser();

const redirectPath = computed(() => getSafeRedirectPath(route.query.redirect));

watch(isLoggedIn, (isNowLoggedIn) => {
  if (isNowLoggedIn) {
    navigateTo(redirectPath.value ?? '/', { replace: true });
  }
});

const mode = computed<AuthMode>(() => (route.query.mode === 'register' ? 'register' : 'login'));
const heading = computed(() => AUTH_MODES[mode.value].label);
const pageTitle = computed(() => AUTH_MODES[mode.value].pageTitle);

const subheading = computed(() => (redirectPath.value === '/product/create' ?
  'O seu anúncio está guardado. Entre ou crie uma conta para o publicar.' :
  'Aceda aos seus anúncios, mensagens e favoritos.'));

// login - режим по умолчанию, в адресе его не держим
const selectMode = (nextMode: string | number) => {
  const isLogin = nextMode === 'login';

  if (!isLogin) {
    pushEvent(CLICK_CREATE_ACCOUNT);
  }

  navigateTo({ query: { ...route.query, mode: isLogin ? undefined : nextMode } }, { replace: true });
};

useHead({
  title: pageTitle,
  meta: computed(() => buildPageMeta(pageTitle.value, DESCRIPTION, { isNoindex: true })),
});
</script>

<template>
  <AuthCard
    :title="heading"
    :description="subheading"
  >
    <UTabs
      :modelValue="mode"
      :items="MODE_TABS"
      :content="false"
      color="neutral"
      class="mb-5 w-full"
      :ui="{ indicator: 'bg-default shadow-sm', trigger: 'data-[state=active]:text-highlighted!' }"
      @update:model-value="selectMode"
    />

    <AuthEmailForm
      :mode="mode"
      :redirectPath="redirectPath"
    />

    <USeparator
      label="ou"
      class="my-5"
    />

    <AuthSocialButtons :redirectPath="redirectPath" />

    <template #footer>
      Ao continuar, concorda com os
      <ULink
        :to="{ name: 'terms' }"
        target="_blank"
        class="font-medium text-primary"
      >
        Termos de Serviço
      </ULink>
      e a
      <ULink
        :to="{ name: 'privacy' }"
        target="_blank"
        class="font-medium text-primary"
      >
        Política de Privacidade
      </ULink>
    </template>
  </AuthCard>
</template>
