<script setup lang="ts">
import type { FormSubmitEvent } from '@nuxt/ui';
import type { InferType } from 'yup';
import { CLICK_EMAIL_LOGIN } from '~/constants/analytics-events';
import { AUTH_MODES, type AuthMode } from '~/constants/auth';
import { loginSchema, PASSWORD_MIN_LENGTH, registerSchema } from '~/utils/authSchemas';


const props = defineProps<{
  mode: AuthMode;
  redirectPath: string | null;
}>();

const state = reactive({ email: '', password: '' });

const { pushEvent } = useAnalyticsEvent();
const { isPending, errorMessage, signInWithPassword, signUpWithPassword } = useAuth();

const forms = {
  login: {
    schema: loginSchema,
    autocomplete: 'current-password',
    passwordHelp: undefined,
    send: signInWithPassword,
  },
  register: {
    schema: registerSchema,
    autocomplete: 'new-password',
    passwordHelp: `Pelo menos ${PASSWORD_MIN_LENGTH} caracteres`,
    send: signUpWithPassword,
  },
} as const;

const form = computed(() => forms[props.mode]);
const isLogin = computed(() => props.mode === 'login');

watch(() => props.mode, () => {
  errorMessage.value = '';
});

const submit = async ({ data }: FormSubmitEvent<InferType<typeof loginSchema>>) => {
  if (isLogin.value) {
    pushEvent(CLICK_EMAIL_LOGIN);
  }

  await form.value.send(data.email, data.password);
};
</script>

<template>
  <UForm
    :key="mode"
    :schema="form.schema"
    :state="state"
    class="space-y-4"
    @submit="submit"
  >
    <UFormField
      label="E-mail"
      name="email"
    >
      <UInput
        v-model="state.email"
        type="email"
        autocomplete="email"
        inputmode="email"
        placeholder="nome@exemplo.com"
        size="lg"
        class="w-full"
      />
    </UFormField>

    <UFormField
      label="Palavra-passe"
      name="password"
      :help="form.passwordHelp"
    >
      <template
        v-if="isLogin"
        #hint
      >
        <ULink
          :to="{ name: 'auth-forgot-password', query: redirectPath ? { redirect: redirectPath } : {} }"
          class="text-sm font-medium text-primary"
        >
          Esqueceu-se?
        </ULink>
      </template>

      <AuthPasswordInput
        v-model="state.password"
        :autocomplete="form.autocomplete"
      />
    </UFormField>

    <UAlert
      v-if="errorMessage"
      color="error"
      variant="soft"
      icon="i-lucide-circle-alert"
      :description="errorMessage"
    />

    <UButton
      type="submit"
      :label="AUTH_MODES[mode].label"
      :loading="isPending"
      size="lg"
      block
    />
  </UForm>
</template>
