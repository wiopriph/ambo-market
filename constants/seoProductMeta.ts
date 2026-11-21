type ProductSeoEntry = { title: string };

// {category} подставляется из справочника категорий: название задаётся в одном месте
export const PRODUCT_SEO: Record<string, { city: ProductSeoEntry; everywhere: ProductSeoEntry }> = {
  vehicles: {
    city: {
      title: 'Comprar {title} em {city} | {category} | Ambo Market',
    },
    everywhere: {
      title: 'Comprar {title} | {category} | Ambo Market',
    },
  },
  'real-estate': {
    city: {
      title: '{title} em {city} | {category} | Ambo Market',
    },
    everywhere: {
      title: '{title} | {category} | Ambo Market',
    },
  },
  electronics: {
    city: {
      title: 'Comprar {title} em {city} | {category} | Ambo Market',
    },
    everywhere: {
      title: 'Comprar {title} | {category} | Ambo Market',
    },
  },
  fashion: {
    city: {
      title: 'Comprar {title} em {city} | {category} | Ambo Market',
    },
    everywhere: {
      title: 'Comprar {title} | {category} | Ambo Market',
    },
  },
  jobs: {
    city: {
      title: '{title} em {city} | {category} | Ambo Market',
    },
    everywhere: {
      title: '{title} | {category} | Ambo Market',
    },
  },
  services: {
    city: {
      title: '{title} em {city} | {category} | Ambo Market',
    },
    everywhere: {
      title: '{title} | {category} | Ambo Market',
    },
  },
  animals: {
    city: {
      title: 'Comprar {title} em {city} | {category} | Ambo Market',
    },
    everywhere: {
      title: 'Comprar {title} | {category} | Ambo Market',
    },
  },
  hobby: {
    city: {
      title: 'Comprar {title} em {city} | {category} | Ambo Market',
    },
    everywhere: {
      title: 'Comprar {title} | {category} | Ambo Market',
    },
  },
  kids: {
    city: {
      title: 'Comprar {title} em {city} | {category} | Ambo Market',
    },
    everywhere: {
      title: 'Comprar {title} | {category} | Ambo Market',
    },
  },
  home: {
    city: {
      title: 'Comprar {title} em {city} | {category} | Ambo Market',
    },
    everywhere: {
      title: 'Comprar {title} | {category} | Ambo Market',
    },
  },
};
