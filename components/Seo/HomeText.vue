<script setup lang="ts">
import { getCityById } from '~/constants/cities';


const props = defineProps<{
  cityId: string;
}>();

const everywhere = computed(() => props.cityId === 'all');
const cityName = computed(() => getCityById(props.cityId)?.name ?? '');
const location = computed(() => everywhere.value ? 'Angola' : cityName.value);

type CityContent = {
  intro: string;
  body: string;
  categories: string;
};

const cityContent = computed(():    CityContent => {
  const map: Record<string, CityContent> = {
    luanda: {
      intro: 'Luanda é a maior cidade de Angola e o principal centro económico do país. No Ambo Market encontrará anúncios em Luanda: carros novos e usados, apartamentos para arrendar e comprar em Talatona, Miramar, Kilamba, Viana, Cacuaco e Benfica, telemóveis, emprego e serviços.',
      body: 'Em Luanda, o mercado de classificados é muito ativo. Compre um carro usado diretamente de um particular, arrende um T2 ou T3 em Talatona sem pagar comissão a imobiliária, encontre emprego nas maiores empresas de petróleo, construção civil e tecnologia. Preços em kwanzas (kz), negociados diretamente com o vendedor.',
      categories: 'Categorias populares em Luanda: Carros e Motos, Imóveis, Telemóveis e Eletrónicos, Emprego, Serviços, Roupas e Calçado, Móveis e Eletrodomésticos.',
    },
    benguela: {
      intro: 'Benguela é a segunda maior cidade de Angola, localizada na costa atlântica. No Ambo Market encontrará anúncios em Benguela: carros usados, casas e apartamentos, telemóveis, emprego local e muito mais — tudo a preços acessíveis em kwanzas (kz).',
      body: 'A cidade de Benguela está em crescimento constante. No Ambo Market encontre anúncios de particulares e empresas locais: imóveis próximos da praia, veículos 4x4 e pick-ups, smartphones e eletrónicos. Compre, venda e negocie diretamente — sem intermediários.',
      categories: 'Categorias populares em Benguela: Veículos, Imóveis, Eletrónicos, Emprego e Serviços.',
    },
    huambo: {
      intro: 'Huambo é a terceira maior cidade de Angola, no planalto central. No Ambo Market encontrará classificados em Huambo: carros usados, casas e terrenos, animais de criação, ferramentas agrícolas, emprego e serviços locais — com preços em kwanzas (kz).',
      body: 'Huambo tem um mercado local vibrante. No Ambo Market compre gado e animais de fazenda, venda imóveis no planalto central, encontre emprego ou publique a sua oferta de serviços. Anúncios gratuitos de particulares e empresas da região.',
      categories: 'Categorias populares em Huambo: Animais e Pecuária, Veículos, Imóveis, Emprego, Serviços Locais.',
    },
    lobito: {
      intro: 'Lobito é um importante porto industrial de Angola, próximo de Benguela. No Ambo Market encontrará anúncios em Lobito: imóveis, veículos, eletrónicos, emprego na indústria portuária e serviços — a preços competitivos em kwanzas (kz).',
      body: 'Com o Porto do Lobito e o Corredor do Lobito em expansão, o mercado de trabalho e imóveis está em crescimento. Encontre oportunidades de emprego, compre ou arrende casa perto do porto, ou venda o seu carro rapidamente no Ambo Market.',
      categories: 'Populares em Lobito: Imóveis, Emprego, Veículos, Eletrónicos.',
    },
    lubango: {
      intro: 'Lubango é a capital da Huíla e uma das cidades mais pitorescas de Angola, conhecida pela Serra da Leba. No Ambo Market encontrará classificados em Lubango: veículos, imóveis, animais, produtos agrícolas e emprego — com preços em kwanzas (kz).',
      body: 'Lubango tem uma economia diversificada com agricultura, comércio e serviços. No Ambo Market compre terras e terrenos agrícolas, venda o seu carro, encontre emprego ou publique a sua oferta de serviços para a comunidade da Huíla.',
      categories: 'Populares em Lubango: Animais, Imóveis, Veículos, Emprego.',
    },
    malanje: {
      intro: 'Malanje é uma cidade histórica no nordeste de Angola. No Ambo Market encontrará anúncios em Malanje: veículos usados, imóveis, animais de fazenda, produtos agrícolas e emprego regional — tudo a preços acessíveis em kwanzas (kz).',
      body: 'A região de Malanje tem grande atividade agrícola e pecuária. No Ambo Market compre e venda gado, produtos do campo, ferramentas e imóveis rurais. Anúncios gratuitos de particulares e empresas da província de Malanje.',
      categories: 'Populares em Malanje: Animais e Pecuária, Imóveis, Veículos, Emprego.',
    },
    cabinda: {
      intro: 'Cabinda é o enclave petrolífero de Angola e uma das províncias mais ricas do país. No Ambo Market encontrará classificados em Cabinda: imóveis, veículos, emprego no setor petrolífero e offshore, eletrónicos e serviços — com preços em kwanzas (kz) e USD.',
      body: 'Cabinda tem um mercado muito ativo graças à indústria do petróleo. Encontre emprego em empresas petrolíferas, arrende ou compre apartamentos, compre veículos 4x4 e equipamentos. Publique o seu anúncio gratuitamente no Ambo Market.',
      categories: 'Populares em Cabinda: Emprego (Petróleo/Offshore), Imóveis, Veículos 4x4, Eletrónicos.',
    },
    soyo: {
      intro: 'Soyo é a principal cidade da província do Zaire e um centro chave da indústria petrolífera angolana. No Ambo Market encontrará anúncios em Soyo: emprego no setor energético, imóveis, veículos 4x4 e motos, eletrónicos e serviços — preços em kwanzas (kz) e USD.',
      body: 'Com a presença de grandes empresas petrolíferas internacionais, Soyo tem grande procura por imóveis e emprego. No Ambo Market encontre trabalho em plataformas offshore, arrende apartamentos mobilados, compre um veículo pick-up ou venda os seus equipamentos.',
      categories: 'Populares em Soyo: Emprego (Petróleo), Imóveis, Veículos 4x4, Eletrónicos.',
    },
    namibe: {
      intro: 'Namibe é uma cidade costeira no sul de Angola, conhecida pelas suas paisagens desérticas únicas. No Ambo Market encontrará classificados em Namibe: imóveis, veículos, pesca e atividades marítimas, emprego e serviços locais — em kwanzas (kz).',
      body: 'A cidade de Namibe tem um mercado local ativo, especialmente na pesca e comércio. Compre ou arrende casa, venda o seu carro, encontre emprego ou publique a sua oferta de serviços para a comunidade do Namibe no Ambo Market.',
      categories: 'Populares em Namibe: Imóveis, Veículos, Emprego, Serviços.',
    },
    kuito: {
      intro: 'Kuito é a capital da Bié, no planalto central de Angola. No Ambo Market encontrará classificados em Kuito: veículos usados, imóveis, animais de criação, produtos agrícolas, emprego e serviços — com preços acessíveis em kwanzas (kz).',
      body: 'A região da Bié tem forte atividade agrícola e pecuária. No Ambo Market compre gado e animais, imóveis rurais e urbanos, ferramentas agrícolas e muito mais. Publique o seu anúncio gratuitamente e alcance compradores em toda Angola.',
      categories: 'Populares em Kuito: Animais, Imóveis, Veículos, Emprego.',
    },
  };

  if (!everywhere.value && map[props.cityId]) {
    return map[props.cityId];
  }

  return {
    intro: 'O Ambo Market é um marketplace de classificados grátis em Angola. Compre e venda carros, motos, imóveis, telemóveis, eletrónicos, roupas, emprego, serviços e muito mais — diretamente entre particulares e empresas, sem comissões e sem intermediários.',
    body: 'Encontrará anúncios de várias províncias de Angola: Luanda, Benguela, Huambo, Soyo, Malanje, Cabinda, Lobito, Lubango, Namibe e Kuito. Compre novo ou em segunda mão, com preços em kwanzas (kz).',
    categories: 'Categorias disponíveis: Veículos (carros, motos, camiões), Imóveis (venda e arrendamento), Eletrónicos (telemóveis, computadores, TV), Moda e Vestuário, Emprego, Serviços, Animais, Passatempos, Artigos para Crianças e Casa.',
  };
});
</script>

<template>
  <div class="space-y-3 text-sm leading-6 text-muted">
    <h2 class="text-base font-semibold text-highlighted">
      Classificados Grátis em {{ location }} – Compre e Venda no Ambo Market
    </h2>

    <p>
      {{ cityContent.intro }}
    </p>

    <p>
      {{ cityContent.body }}
    </p>

    <p>
      {{ cityContent.categories }}
    </p>

    <h3 class="text-base font-semibold text-highlighted">
      Por que usar o Ambo Market em {{ location }}?
    </h3>

    <ol class="list-decimal space-y-2 pl-5">
      <li>
        <p class="font-medium text-highlighted">
          100% Gratuito – Sem Taxas, Sem Comissões
        </p>

        <p>
          Publique quantos anúncios quiser sem pagar nada. Adicione fotos, defina o preço em kwanzas (kz) e receba
          contactos diretos de compradores.
        </p>
      </li>

      <li>
        <p class="font-medium text-highlighted">
          O Seu Contacto Fica Protegido
        </p>

        <p>
          O número de telefone não aparece na página do anúncio. É mostrado apenas quando o comprador clica em
          "Mostrar contacto", o que dificulta a recolha automática de números por terceiros.
        </p>
      </li>

      <li>
        <p class="font-medium text-highlighted">
          Anúncios com Denúncia em Um Clique
        </p>

        <p>
          Todos os anúncios têm um botão "Denunciar". As nossas Regras definem o que pode e não pode ser publicado, e
          removemos os anúncios que as violem.
        </p>
      </li>

      <li>
        <p class="font-medium text-highlighted">
          Negociação Direta entre Comprador e Vendedor
        </p>

        <p>
          Sem intermediários e sem comissões. Contacte o vendedor, negoceie o preço e feche o negócio diretamente.
        </p>
      </li>

      <li>
        <p class="font-medium text-highlighted">
          Para Particulares e Empresas
        </p>

        <p>
          Qualquer pessoa pode publicar um anúncio: particular, pequeno negócio, concessionária de carros, imobiliária,
          loja de eletrónicos ou empresa de serviços.
        </p>
      </li>
    </ol>

    <h3 class="text-base font-semibold text-highlighted">
      Como Publicar um Anúncio Grátis em {{ location }}?
    </h3>

    <ol class="list-decimal space-y-1 pl-5">
      <li>
        Registe-se gratuitamente ou entre na sua conta do Ambo Market.
      </li>

      <li>
        Clique em "Publicar Anúncio" e escolha a categoria do seu produto ou serviço.
      </li>

      <li>
        Adicione fotos de qualidade, uma descrição clara e o preço em kwanzas (kz).
      </li>

      <li>
        Indique a sua cidade e os dados de contacto para receber propostas.
      </li>

      <li>
        Publique e comece a receber contactos de compradores interessados.
      </li>
    </ol>

    <p>
      O Ambo Market é um marketplace de classificados em Angola — rápido, gratuito e pensado para a realidade
      angolana. Antes de fechar qualquer negócio, leia as nossas dicas de Segurança.
    </p>
  </div>
</template>
