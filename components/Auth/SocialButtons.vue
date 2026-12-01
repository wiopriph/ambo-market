<script setup lang="ts">
import IconFb from '~/assets/images/auth/socials/icon-fb.svg?component';
import IconGoogle from '~/assets/images/auth/socials/icon-google.svg?component';
import type { OAuthProvider } from '~/composables/useAuth';
import { CLICK_SOCIAL_LOGIN } from '~/constants/analytics-events';


const props = defineProps<{
  redirectPath: string | null;
}>();

const PROVIDERS: { id: OAuthProvider; label: string; icon: Component }[] = [
  { id: 'google', label: 'Continuar com Google', icon: IconGoogle },
  { id: 'facebook', label: 'Continuar com Facebook', icon: IconFb },
];

const { pushEvent } = useAnalyticsEvent();
const { errorMessage, signInWithProvider } = useAuth();

const signIn = async (provider: OAuthProvider) => {
  pushEvent(CLICK_SOCIAL_LOGIN, { platform: provider });

  await signInWithProvider(provider, props.redirectPath);
};
</script>

<template>
  <div class="space-y-2.5">
    <UButton
      v-for="provider in PROVIDERS"
      :key="provider.id"
      type="button"
      color="neutral"
      variant="outline"
      size="lg"
      block
      @click="signIn(provider.id)"
    >
      <component
        :is="provider.icon"
        class="size-5 shrink-0"
      />

      {{ provider.label }}
    </UButton>

    <UAlert
      v-if="errorMessage"
      color="error"
      variant="soft"
      icon="i-lucide-circle-alert"
      :description="errorMessage"
    />
  </div>
</template>
