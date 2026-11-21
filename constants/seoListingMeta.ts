export type SeoEntry = { h1: string; title: string; description: string };

export type LocalizedSeo = { city: SeoEntry; everywhere: SeoEntry };

// поиск внутри категории, подкатегории или бренда
export const SEARCH_SEO: LocalizedSeo = {
  city: {
    h1: 'Anúncios para «{q}» em {city}',
    title: '{q} em {city} – Anúncios de Particulares e Empresas | Ambo Market',
    description: 'Veja anúncios de {q} em {city}: novos e segunda mão, com fotos, preços e avaliações. Compre ou venda com segurança. Publique grátis no Ambo Market.',
  },
  everywhere: {
    h1: 'Anúncios para «{q}»',
    title: '{q} à Venda em Angola – Classificados Grátis | Ambo Market',
    description: 'Encontre {q} em toda Angola – Luanda, Benguela, Huambo e mais. Produtos novos e usados de particulares e empresas. Anuncie gratuitamente no Ambo Market.',
  },
};

// главная и страница города: у них свои тексты, в том числе для поиска
export const HOME_SEO: { search: LocalizedSeo; listing: LocalizedSeo } = {
  search: {
    city: {
      h1: 'Resultados para «{q}» em {city}',
      title: '{q} em {city} – Compre Novo e Usado com os Melhores Preços | Ambo Market',
      description: 'Encontre «{q}» em {city}: anúncios de particulares e empresas com fotos, preços e avaliações. Compre, venda e negocie com segurança no Ambo Market.',
    },
    everywhere: {
      h1: 'Resultados para «{q}»',
      title: '{q} à venda em Angola – Classificados Grátis | Ambo Market',
      description: 'Veja anúncios de «{q}» em toda Angola: Luanda, Benguela, Huambo e mais. Compre novo ou usado com segurança. Publique o seu anúncio grátis no Ambo Market.',
    },
  },
  listing: {
    city: {
      h1: 'Compra e venda em {city}',
      title: 'Classificados em {city} – Carros, Imóveis, Emprego e Mais | Ambo Market',
      description: 'Compre e venda em {city}: carros, imóveis, eletrónicos, roupas, emprego e serviços. Anúncios grátis de particulares e empresas. Publique o seu no Ambo Market!',
    },
    everywhere: {
      h1: 'Compra e venda em toda Angola',
      title: 'Classificados em Angola – Carros, Imóveis, Emprego | Anuncie Grátis | Ambo Market',
      description: 'Marketplace de classificados grátis em Angola: carros novos e usados, imóveis, eletrónicos, emprego, serviços e muito mais. Compre, venda e negocie online com segurança.',
    },
  },
};

export const CITY_SEO: { search: LocalizedSeo; listing: LocalizedSeo } = {
  search: {
    city: {
      h1: 'Resultados para «{q}» em {city} – Compre ou Venda',
      title: '{q} em {city} – Anúncios de Particulares e Empresas | Ambo Market',
      description: 'Veja anúncios de {q} em {city}: produtos novos e segunda mão, com fotos, preços e avaliações. Compre ou venda com segurança no Ambo Market.',
    },
    everywhere: {
      h1: 'Resultados para «{q}» – Compre ou Venda Agora',
      title: '{q} à Venda em Angola – Melhores Ofertas | Ambo Market',
      description: 'Anúncios de {q} em toda Angola – Luanda, Benguela, Huambo e mais. Produtos novos e usados de particulares e empresas. Publique grátis no Ambo Market.',
    },
  },
  listing: {
    city: {
      h1: 'Compre e Venda em {city} – Todos os Anúncios',
      title: 'Classificados em {city} – Carros, Imóveis, Emprego, Eletrónicos | Ambo Market',
      description: 'Encontre ou publique anúncios em {city}: carros novos e usados, imóveis para arrendar ou comprar, emprego, eletrónicos, serviços e roupas. Grátis no Ambo Market!',
    },
    everywhere: {
      h1: 'Compre e Venda Online – Todos os Classificados',
      title: 'Classificados Grátis em Angola – Carros, Imóveis, Emprego | Ambo Market',
      description: 'Compre e venda em Angola: carros, motos, imóveis, smartphones, emprego, roupas e serviços. Anúncios grátis de particulares e empresas. Negocie com segurança.',
    },
  },
};
