<script setup lang="ts">
import type { FormSubmitEvent } from '@nuxt/ui';
import type { InferType } from 'yup';
import { getLoginRoute } from '~/utils/authRedirect';
import { forgotPasswordSchema } from '~/utils/authSchemas';
import { buildPageMeta } from '~/utils/pageMeta';


definePageMeta({ middleware: 'guest' });

const title = 'Recuperar palavra-passe do Ambo Market';
const description = 'Solicite um link para redefinir a palavra-passe da sua conta Ambo Market e volte a gerir os seus classificados.';

useHead({ title, meta: buildPageMeta(title, description, { isNoindex: true }) });

const route = useRoute();
const loginRoute = computed(() => getLoginRoute(route));
const { isPending, errorMessage, sendPasswordReset } = useAuth();

const state = reactive({ email: '' });
const isSent = ref(false);

const submit = async ({ data }: FormSubmitEvent<InferType<typeof forgotPasswordSchema>>) => {
  isSent.value = await sendPasswordReset(data.email);
};
</script>

<template>
  <AuthCard
    v-if="isSent"
    title="Verifique o seu e-mail"
  >
    <div class="space-y-5 text-center">
      <UIcon
        name="i-lucide-mail-check"
        class="size-10 text-primary"
      />

      <p class="text-sm text-muted">
        Se existir uma conta com <span class="font-medium text-default">{{ state.email }}</span>,
        enviámos um link para definir uma nova palavra-passe.
      </p>

      <UButton
        :to="loginRoute"
        label="Voltar a entrar"
        size="lg"
        block
      />
    </div>
  </AuthCard>

  <AuthCard
    v-else
    title="Recuperar palavra-passe"
    description="Indique o seu e-mail e enviamos um link para definir uma nova palavra-passe."
  >
    <UForm
      :schema="forgotPasswordSchema"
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

      <UAlert
        v-if="errorMessage"
        color="error"
        variant="soft"
        icon="i-lucide-circle-alert"
        :description="errorMessage"
      />

      <UButton
        type="submit"
        label="Enviar link"
        :loading="isPending"
        size="lg"
        block
      />

      <UButton
        :to="loginRoute"
        color="neutral"
        variant="ghost"
        icon="i-lucide-arrow-left"
        label="Voltar a entrar"
        size="lg"
        block
      />
    </UForm>
  </AuthCard>
</template>
