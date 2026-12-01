<script setup lang="ts">
import type { FormSubmitEvent } from '@nuxt/ui';
import type { InferType } from 'yup';
import { newPasswordSchema, PASSWORD_MIN_LENGTH } from '~/utils/authSchemas';
import { buildPageMeta } from '~/utils/pageMeta';


const title = 'Definir nova palavra-passe do Ambo Market';
const description = 'Crie uma nova palavra-passe para a sua conta Ambo Market e recupere o acesso seguro aos seus classificados.';

useHead({ title, meta: buildPageMeta(title, description, { isNoindex: true }) });

const route = useRoute();
const toast = useToast();
const { isPending, errorMessage, verifyRecoveryToken, updatePassword } = useAuth();

const linkStatus = ref<'checking' | 'valid' | 'invalid'>('checking');
const state = reactive({ password: '' });

// ссылка из письма: /auth/reset-password?token=<token_hash>&type=recovery
onMounted(async () => {
  const isValid = await verifyRecoveryToken(String(route.query.token ?? ''));

  linkStatus.value = isValid ? 'valid' : 'invalid';
});

const submit = async ({ data }: FormSubmitEvent<InferType<typeof newPasswordSchema>>) => {
  const isUpdated = await updatePassword(data.password);

  if (isUpdated) {
    toast.add({
      title: 'Palavra-passe atualizada',
      color: 'success',
      icon: 'i-lucide-circle-check',
    });

    await navigateTo('/', { replace: true });
  }
};
</script>

<template>
  <div
    v-if="linkStatus === 'checking'"
    class="flex justify-center py-16"
  >
    <UIcon
      name="i-lucide-loader-circle"
      class="size-8 animate-spin text-muted"
    />
  </div>

  <AuthCard
    v-else-if="linkStatus === 'invalid'"
    title="O link expirou"
    description="Este link já foi usado ou deixou de ser válido. Peça um novo para definir a palavra-passe."
  >
    <UButton
      :to="{ name: 'auth-forgot-password' }"
      label="Pedir novo link"
      size="lg"
      block
    />
  </AuthCard>

  <AuthCard
    v-else
    title="Nova palavra-passe"
    description="Escolha uma nova palavra-passe para a sua conta."
  >
    <UForm
      :schema="newPasswordSchema"
      :state="state"
      class="space-y-4"
      @submit="submit"
    >
      <UFormField
        label="Nova palavra-passe"
        name="password"
        :help="`Pelo menos ${PASSWORD_MIN_LENGTH} caracteres`"
      >
        <AuthPasswordInput
          v-model="state.password"
          autocomplete="new-password"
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
        label="Guardar palavra-passe"
        :loading="isPending"
        size="lg"
        block
      />
    </UForm>
  </AuthCard>
</template>
