import type { LocalizedSeo } from './seoListingMeta';


// {name} в h1 подставляется из справочника категорий: название задаётся в одном месте
export const CATEGORY_SEO: Record<string, LocalizedSeo> = {
  vehicles: {
    city: {
      h1: '{name} à venda em {city}',
      title: 'Carros, Motos e Camiões em {city} – Novos e Usados | Ambo Market',
      description: 'Compre ou venda veículos em {city}: carros, motos, camiões, barcos e peças. Anúncios de particulares e concessionárias. Compare preços e negocie grátis.',
    },
    everywhere: {
      h1: '{name} à venda',
      title: 'Carros, Motos e Camiões em Angola – Classificados de Veículos | Ambo Market',
      description: 'Marketplace de veículos em Angola: carros novos e usados, motos, camiões, barcos e peças. Fotos reais, preços competitivos e contacto direto com o vendedor. Anuncie grátis.',
    },
  },
  'real-estate': {
    city: {
      h1: '{name} para venda ou arrendamento em {city}',
      title: 'Casas, Apartamentos e Terrenos para Venda ou Arrendamento em {city} | Ambo Market',
      description: 'Encontre imóveis em {city}: casas, apartamentos, quartos, terrenos e espaços comerciais para comprar ou arrendar. Anúncios de proprietários e agências. Publique grátis.',
    },
    everywhere: {
      h1: '{name} para venda ou arrendamento',
      title: 'Casas, Apartamentos e Terrenos em Angola – Compra e Arrendamento | Ambo Market',
      description: 'Imóveis em Angola: casas para comprar ou arrendar, apartamentos, terrenos e escritórios comerciais. Veja anúncios em Luanda, Benguela, Huambo e todo o país. Publique grátis.',
    },
  },
  electronics: {
    city: {
      h1: '{name} em {city}',
      title: 'Telemóveis, Portáteis, TVs e Eletrónicos em {city} | Ambo Market',
      description: 'Compre ou venda eletrónicos em {city}: smartphones, portáteis, TVs, consolas, eletrodomésticos e acessórios. Novos e segunda mão com garantia. Anuncie grátis.',
    },
    everywhere: {
      h1: '{name}',
      title: 'Telemóveis, Portáteis, TVs e Eletrónicos em Angola | Ambo Market',
      description: 'Eletrónicos em Angola: smartphones iPhone, Samsung, Xiaomi, portáteis, TVs, eletrodomésticos e muito mais. Produtos novos e usados. Compare preços e anuncie grátis.',
    },
  },
  fashion: {
    city: {
      h1: '{name} em {city}',
      title: 'Roupa, Calçado e Acessórios de Moda em {city} | Ambo Market',
      description: 'Compre ou venda moda em {city}: roupas masculinas, femininas e infantis, calçado, malas, perfumes e acessórios. Novos e segunda mão. Anuncie grátis no Ambo Market.',
    },
    everywhere: {
      h1: '{name}',
      title: 'Roupa, Calçado e Acessórios de Moda em Angola | Ambo Market',
      description: 'Moda em Angola: vestuário masculino e feminino, calçado, malas, relógios e acessórios. Marcas originais e preços acessíveis. Compre ou venda com facilidade. Anuncie grátis.',
    },
  },
  jobs: {
    city: {
      h1: '{name} em {city}',
      title: 'Vagas de Emprego e Trabalho em {city} – Oferta e Procura | Ambo Market',
      description: 'Vagas de emprego em {city}: tempo inteiro, meio período, freelance e estágio. Encontre trabalho ou recrute talentos. Publique ou candidate-se gratuitamente.',
    },
    everywhere: {
      h1: '{name}',
      title: 'Vagas de Emprego em Angola – Trabalho para Todos os Perfis | Ambo Market',
      description: 'Emprego em Angola: vagas de tempo inteiro, meio período, remoto e freelance em Luanda, Benguela e todo o país. Encontre trabalho ou recrute. Anuncie grátis no Ambo Market.',
    },
  },
  services: {
    city: {
      h1: '{name} em {city}',
      title: 'Serviços em {city}: Construção, Limpeza, Beleza, Reparações | Ambo Market',
      description: 'Contrate ou ofereça serviços em {city}: construção, eletricidade, canalização, limpeza, beleza, transportes, aulas, informática e mais. Anuncie gratuitamente.',
    },
    everywhere: {
      h1: '{name}',
      title: 'Serviços em Angola: Construção, Limpeza, Beleza, Reparações | Ambo Market',
      description: 'Serviços em Angola: construção e remodelação, eletricidade, canalização, limpeza doméstica, beleza e estética, transportes, aulas e formação. Contrate ou anuncie grátis.',
    },
  },
  animals: {
    city: {
      h1: '{name} em {city}',
      title: 'Animais de Estimação, Gado e Acessórios em {city} | Ambo Market',
      description: 'Compre ou venda animais em {city}: cães, gatos, aves, peixe, gado e aves de capoeira. Ração, gaiolas, coleiras e acessórios para animais. Anuncie grátis no Ambo Market.',
    },
    everywhere: {
      h1: '{name}',
      title: 'Animais de Estimação, Gado e Acessórios em Angola | Ambo Market',
      description: 'Animais em Angola: cães, gatos, aves exóticas, gado bovino e caprino, aves de capoeira. Ração, vacinas e acessórios. Particulares e criadores. Anuncie gratuitamente.',
    },
  },
  hobby: {
    city: {
      h1: '{name} em {city}',
      title: 'Desporto, Música, Jogos e Colecionáveis em {city} | Ambo Market',
      description: 'Compre ou venda artigos de lazer em {city}: instrumentos musicais, material desportivo, jogos de tabuleiro, colecionáveis e equipamento de camping. Anuncie grátis.',
    },
    everywhere: {
      h1: '{name}',
      title: 'Desporto, Música, Jogos e Colecionáveis em Angola | Ambo Market',
      description: 'Artigos de lazer em Angola: instrumentos musicais, bicicletas, material de ginásio, jogos de vídeo, livros e colecionáveis. Compre ou venda com facilidade. Anuncie grátis.',
    },
  },
  kids: {
    city: {
      h1: '{name} em {city}',
      title: 'Brinquedos, Roupas e Móveis para Bebés e Crianças em {city} | Ambo Market',
      description: 'Produtos infantis em {city}: brinquedos, roupas para bebés e crianças, carrinhos, berços, cadeiras e artigos escolares. Novos e segunda mão. Anuncie grátis.',
    },
    everywhere: {
      h1: '{name}',
      title: 'Brinquedos, Roupas e Móveis Infantis em Angola | Ambo Market',
      description: 'Artigos infantis em Angola: brinquedos educativos, roupa de bebé e criança, carrinhos, berços, bicicletas infantis e material escolar. Poupe nas compras. Anuncie grátis.',
    },
  },
  home: {
    city: {
      h1: '{name} em {city}',
      title: 'Móveis, Ferramentas e Decoração em {city} | Ambo Market',
      description: 'Renove a sua casa em {city}: sofás, camas, mesas, ferramentas, iluminação e decoração. Novos e usados de particulares. Anuncie grátis.',
    },
    everywhere: {
      h1: '{name}',
      title: 'Móveis, Ferramentas e Decoração para Casa em Angola | Ambo Market',
      description: 'Artigos para casa em Angola: móveis novos e usados, ferramentas, materiais de construção e decoração. Compre barato ou venda o que não usa. Anuncie grátis.',
    },
  },
};
