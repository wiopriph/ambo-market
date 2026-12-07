<script setup lang="ts">
import { useUser } from '~/composables/useUser';
import { CLICK_CREATE_ACCOUNT } from '~/constants/analytics-events';
import { AUTH_MODES, type AuthMode } from '~/constants/auth';
import { getSafeRedirectPath } from '~/utils/authRedirect';
import { buildPageMeta } from '~/utils/pageMeta';


definePageMeta({ middleware: 'guest' });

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

// переход в другой режим: вопрос и ссылка под формой вместо вкладок
const MODE_SWITCH: Record<AuthMode, { question: string; label: string; target: AuthMode }> = {
  login: { question: 'Ainda não tem conta?', label: 'Criar conta', target: 'register' },
  register: { question: 'Já tem conta?', label: 'Entrar', target: 'login' },
};

const modeSwitch = computed(() => MODE_SWITCH[mode.value]);
const pageTitle = computed(() => AUTH_MODES[mode.value].pageTitle);

const SUBHEADINGS: Record<AuthMode, string> = {
  login: 'Aceda aos seus anúncios, mensagens e favoritos.',
  register: 'Publique anúncios grátis e fale com compradores.',
};

const subheading = computed(() => (redirectPath.value === '/product/create' ?
  'O seu anúncio está guardado. Entre ou crie uma conta para o publicar.' :
  SUBHEADINGS[mode.value]));

// login - режим по умолчанию, в адресе его не держим
const switchMode = () => {
  const nextMode = modeSwitch.value.target;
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
    <AuthSocialButtons :redirectPath="redirectPath" />

    <USeparator
      label="ou com e-mail"
      class="my-6"
    />

    <AuthEmailForm
      :mode="mode"
      :redirectPath="redirectPath"
    />

    <p class="mt-5 text-center text-sm text-muted">
      {{ modeSwitch.question }}

      <button
        type="button"
        class="font-medium text-primary hover:underline"
        @click="switchMode"
        v-text="modeSwitch.label"
      />
    </p>

    <template #footer>
      Ao continuar, concorda com os
      <ULink
        :to="{ name: 'terms' }"
        target="_blank"
        class="underline underline-offset-2 hover:text-default"
      >
        Termos de Serviço
      </ULink>
      e a
      <ULink
        :to="{ name: 'privacy' }"
        target="_blank"
        class="underline underline-offset-2 hover:text-default"
      >
        Política de Privacidade
      </ULink>
    </template>
  </AuthCard>
</template>
