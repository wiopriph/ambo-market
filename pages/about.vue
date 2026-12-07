<script setup lang="ts">
import { buildPageMeta } from '~/utils/pageMeta';


const metaTitle = 'Sobre a Ambo Market – Marketplace de Classificados em Angola';
const metaDescription = 'A Ambo Market é o marketplace de classificados gratuito em Angola: compre e venda carros, imóveis, eletrónicos e muito mais. Simples, seguro e para todos.';

const paragraphs = [
  'Acreditamos que o comércio online deve ser simples, seguro e aberto a todos.',
  'A Ambo foi criada por uma equipa que gosta de construir produtos úteis e resolver problemas reais. Não somos uma grande corporação — somos construtores que querem tornar a compra e venda mais fácil para pessoas comuns.',
  'A nossa missão é criar um marketplace onde pessoas e empresas possam se conectar, negociar e crescer com confiança. Focamos em simplicidade, transparência e confiança porque estes são os fundamentos de toda transação bem-sucedida.',
  'Somos inspirados pelos melhores marketplaces do mundo, mas estamos a construir a Ambo para a realidade das comunidades locais e dos mercados emergentes.',
  'Cada funcionalidade que criamos tem um propósito: ajudar as pessoas a comprar e vender com mais facilidade, mais segurança e menos atrito.',
  'Estamos apenas começando.',
];

const values = [
  {
    label: 'Simples',
    text: 'Sem complicação. Publique um anúncio em minutos e encontre o que precisa rápido.',
  },
  {
    label: 'Seguro',
    text: 'Anúncios transparentes, moderação ativa e confiança real na comunidade.',
  },
  {
    label: 'Aberto a todos',
    text: 'Para pessoas e empresas em Angola e além.',
  },
];

useHead({ title: metaTitle, meta: buildPageMeta(metaTitle, metaDescription) });
</script>

<template>
  <div class="mx-auto max-w-2xl space-y-8">
    <h1 class="text-2xl font-semibold text-highlighted sm:text-3xl">
      Sobre a Ambo
    </h1>

    <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <div
        v-for="value in values"
        :key="value.label"
        class="space-y-1.5 rounded-xl border border-default p-4"
      >
        <p
          class="text-sm font-semibold text-highlighted"
          v-text="value.label"
        />

        <p
          class="text-sm leading-relaxed text-muted"
          v-text="value.text"
        />
      </div>
    </div>

    <div class="space-y-5">
      <p
        v-for="(paragraph, index) in paragraphs"
        :key="index"
        class="text-sm leading-7 text-default sm:text-base"
        v-text="paragraph"
      />
    </div>
  </div>
</template>
