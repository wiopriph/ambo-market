<script setup lang="ts">
import { useFeedback } from '~/composables/useFeedback';
import { buildPageMeta } from '~/utils/pageMeta';


const SUPPORT_EMAIL = 'support@ambo.market';

const metaTitle = 'Sobre a Ambo Market – Classificados Grátis em Angola';
const metaDescription = 'A Ambo Market é um site de classificados grátis para Angola: publique em menos de um minuto, fale diretamente com o comprador e venda sem comissões.';

const { openFeedback } = useFeedback();

const steps = [
  {
    label: 'Publicar',
    text: 'Tire umas fotos, escreva o título e o preço. Leva menos de um minuto.',
  },
  {
    label: 'Conversar',
    text: 'Quem estiver interessado envia mensagem ou liga diretamente.',
  },
  {
    label: 'Combinar',
    text: 'Comprador e vendedor acertam o preço e o local de encontro entre si.',
  },
].map((step, index) => ({ ...step, number: index + 1 }));

const sections = [
  {
    title: 'Sem comissões',
    text: 'Publicar é grátis e a Ambo não fica com parte da venda. O dinheiro passa diretamente do comprador para o vendedor.',
  },
  {
    title: 'Feito para Angola',
    text: 'Os anúncios estão organizados por cidade: Luanda, Benguela, Huambo, Lobito, Lubango, Malanje, Cabinda e outras. Os preços são em kwanzas e o site foi pensado para funcionar bem no telemóvel, mesmo com internet lenta.',
  },
  {
    title: 'Segurança',
    text: 'Verificamos os anúncios e removemos os que são fraude ou spam. Cada anúncio tem um botão para denunciar. Ainda assim, o melhor cuidado é simples: encontrar-se em locais públicos, ver o produto antes de pagar e nunca enviar dinheiro adiantado.',
  },
];

useHead({ title: metaTitle, meta: buildPageMeta(metaTitle, metaDescription) });
</script>

<template>
  <div class="mx-auto max-w-2xl space-y-10">
    <div>
      <h1 class="text-2xl font-semibold text-highlighted sm:text-3xl">
        Sobre a Ambo Market
      </h1>

      <p class="mt-4 text-base leading-7 text-default">
        A Ambo Market é um site de classificados grátis para Angola. Aqui qualquer pessoa pode vender o que já não
        usa, encontrar um carro, uma casa, um telemóvel ou um emprego, e tratar de tudo diretamente com a outra
        pessoa.
      </p>
    </div>

    <section>
      <h2 class="text-lg font-semibold text-highlighted">
        Como funciona
      </h2>

      <ol class="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <li
          v-for="step in steps"
          :key="step.label"
          class="rounded-xl border border-default p-4"
        >
          <span
            class="flex size-7 items-center justify-center rounded-full bg-elevated text-sm font-medium text-highlighted"
            v-text="step.number"
          />

          <p
            class="mt-3 text-sm font-medium text-highlighted"
            v-text="step.label"
          />

          <p
            class="mt-1 text-sm leading-relaxed text-muted"
            v-text="step.text"
          />
        </li>
      </ol>
    </section>

    <section
      v-for="section in sections"
      :key="section.title"
    >
      <h2
        class="text-lg font-semibold text-highlighted"
        v-text="section.title"
      />

      <p
        class="mt-2 text-sm leading-7 text-default sm:text-base"
        v-text="section.text"
      />
    </section>

    <section class="border-t border-default pt-8">
      <h2 class="text-lg font-semibold text-highlighted">
        Fale connosco
      </h2>

      <p class="mt-2 text-sm leading-7 text-default sm:text-base">
        Tem uma ideia, encontrou um erro ou precisa de ajuda? Escreva para
        <a
          :href="`mailto:${SUPPORT_EMAIL}`"
          class="font-medium text-primary hover:underline"
          v-text="SUPPORT_EMAIL"
        />
        ou deixe a sua opinião aqui mesmo.
      </p>

      <UButton
        type="button"
        color="neutral"
        variant="outline"
        icon="i-lucide-message-square"
        label="Deixe a sua opinião"
        class="mt-4"
        @click="openFeedback('idea')"
      />
    </section>
  </div>
</template>
