interface Brand {
  id: string;
  name: string;
}

interface Subcategory {
  id: string;
  name: string;
  /** подпись под плиткой категории: ширина там на одно-два коротких слова */
  shortName?: string;
  icon: string;
  brands?: Brand[];
}

interface Category {
  id: string;
  name: string;
  shortName?: string;
  icon: string;
  subcategories?: Subcategory[];
}

export const CATEGORIES: Category[] = [
  {
    id: 'electronics',
    name: 'Eletrónicos',
    icon: 'i-lucide-smartphone',
    subcategories: [
      {
        id: 'phones',
        name: 'Telemóveis',
        icon: 'i-lucide-smartphone',
        // По популярности: Apple лидирует в наших объявлениях, Transsion - на рынке Африки.
        brands: [
          { id: 'apple', name: 'Apple' },
          { id: 'samsung', name: 'Samsung' },
          { id: 'tecno', name: 'Tecno' },
          { id: 'itel', name: 'iTel' },
          { id: 'infinix', name: 'Infinix' },
          { id: 'xiaomi', name: 'Xiaomi' },
          { id: 'huawei', name: 'Huawei' },
          { id: 'oppo', name: 'Oppo' },
          { id: 'honor', name: 'Honor' },
          { id: 'other', name: 'Outro' },
        ],
      },
      {
        id: 'computers',
        name: 'Computadores e Portáteis',
        shortName: 'Portáteis',
        icon: 'i-lucide-laptop',
        // По популярности в наших объявлениях.
        brands: [
          { id: 'lenovo', name: 'Lenovo' },
          { id: 'hp', name: 'HP' },
          { id: 'dell', name: 'Dell' },
          { id: 'apple', name: 'Apple' },
          { id: 'asus', name: 'Asus' },
          { id: 'acer', name: 'Acer' },
          { id: 'msi', name: 'MSI' },
          { id: 'huawei', name: 'Huawei' },
          { id: 'other', name: 'Outro' },
        ],
      },
      {
        id: 'gaming',
        name: 'Consolas e Videojogos',
        shortName: 'Consolas',
        icon: 'i-lucide-gamepad-2',
        brands: [
          { id: 'sony', name: 'Sony' },
          { id: 'microsoft', name: 'Microsoft' },
          { id: 'nintendo', name: 'Nintendo' },
          { id: 'valve', name: 'Valve' },
          { id: 'other', name: 'Outro' },
        ],
      },
      { id: 'tv-audio-photo', name: 'TV, Áudio e Foto', shortName: 'TV e Áudio', icon: 'i-lucide-tv' },
      { id: 'appliances', name: 'Eletrodomésticos', icon: 'i-lucide-washing-machine' },
      { id: 'accessories-electronics', name: 'Acessórios', icon: 'i-lucide-cable' },
    ],
  },

  {
    id: 'vehicles',
    name: 'Veículos',
    icon: 'i-lucide-car',
    subcategories: [
      {
        id: 'cars',
        name: 'Carros',
        icon: 'i-lucide-car',
        // По популярности на рынке Анголы (продажи + наши объявления).
        brands: [
          { id: 'toyota', name: 'Toyota' },
          { id: 'hyundai', name: 'Hyundai' },
          { id: 'suzuki', name: 'Suzuki' },
          { id: 'kia', name: 'Kia' },
          { id: 'mitsubishi', name: 'Mitsubishi' },
          { id: 'nissan', name: 'Nissan' },
          { id: 'ford', name: 'Ford' },
          { id: 'maxus', name: 'Maxus' },
          { id: 'gac', name: 'GAC' },
          { id: 'chery', name: 'Chery' },
          { id: 'mercedes', name: 'Mercedes-Benz' },
          { id: 'bmw', name: 'BMW' },
          { id: 'volkswagen', name: 'Volkswagen' },
          { id: 'honda', name: 'Honda' },
          { id: 'jetour', name: 'Jetour' },
          { id: 'jac', name: 'JAC' },
          { id: 'changan', name: 'Changan' },
          { id: 'chevrolet', name: 'Chevrolet' },
          { id: 'renault', name: 'Renault' },
          { id: 'other', name: 'Outro' },
        ],
      },
      {
        id: 'motorcycles',
        name: 'Motos e Scooters',
        shortName: 'Motos',
        icon: 'i-lucide-bike',
        // По популярности: Bajaj/Haojue/Haojin - больше половины продаж мото в Анголе.
        brands: [
          { id: 'bajaj', name: 'Bajaj' },
          { id: 'haojue', name: 'Haojue' },
          { id: 'haojin', name: 'Haojin' },
          { id: 'tvs', name: 'TVS' },
          { id: 'honda', name: 'Honda' },
          { id: 'yamaha', name: 'Yamaha' },
          { id: 'suzuki', name: 'Suzuki' },
          { id: 'kawasaki', name: 'Kawasaki' },
          { id: 'vespa', name: 'Vespa' },
          { id: 'bmw-motorrad', name: 'BMW Motorrad' },
          { id: 'harley-davidson', name: 'Harley Davidson' },
          { id: 'ducati', name: 'Ducati' },
          { id: 'aprilia', name: 'Aprilia' },
          { id: 'other', name: 'Outro' },
        ],
      },
      { id: 'commercial', name: 'Veículos Comerciais', shortName: 'Comerciais', icon: 'i-lucide-truck' },
      { id: 'boats', name: 'Barcos', icon: 'i-lucide-ship' },
      { id: 'parts', name: 'Peças e Acessórios', shortName: 'Peças', icon: 'i-lucide-cog' },
    ],
  },

  {
    id: 'services',
    name: 'Serviços',
    icon: 'i-lucide-wrench',
    subcategories: [
      { id: 'construction', name: 'Construção e Remodelação', shortName: 'Construção', icon: 'i-lucide-hard-hat' },
      { id: 'it-dev', name: 'TI e Desenvolvimento', shortName: 'TI', icon: 'i-lucide-code' },
      { id: 'education', name: 'Educação', icon: 'i-lucide-graduation-cap' },
      { id: 'beauty', name: 'Beleza e Saúde', shortName: 'Beleza', icon: 'i-lucide-scissors' },
      { id: 'other-services', name: 'Outros Serviços', shortName: 'Outros', icon: 'i-lucide-ellipsis' },
    ],
  },

  {
    id: 'real-estate',
    name: 'Imóveis',
    icon: 'i-lucide-house',
    subcategories: [
      { id: 'rent', name: 'Arrendamento', icon: 'i-lucide-key-round' },
      { id: 'sale', name: 'Venda', icon: 'i-lucide-badge-dollar-sign' },
      { id: 'commercial-property', name: 'Imóveis Comerciais', shortName: 'Comerciais', icon: 'i-lucide-building-2' },
      { id: 'land', name: 'Terrenos', icon: 'i-lucide-map' },
    ],
  },

  {
    id: 'animals',
    name: 'Animais',
    icon: 'i-lucide-paw-print',
    subcategories: [
      { id: 'pets', name: 'Cães e Gatos', icon: 'i-lucide-paw-print' },
      { id: 'other-animals', name: 'Outros Animais', shortName: 'Outros', icon: 'i-lucide-bone' },
      { id: 'supplies', name: 'Rações e Acessórios', shortName: 'Rações', icon: 'i-lucide-package' },
    ],
  },

  {
    id: 'fashion',
    name: 'Moda',
    icon: 'i-lucide-shirt',
    subcategories: [
      { id: 'men', name: 'Moda Masculina', shortName: 'Homem', icon: 'i-lucide-user-round' },
      { id: 'women', name: 'Moda Feminina', shortName: 'Mulher', icon: 'i-lucide-users-round' },
      { id: 'shoes', name: 'Calçado', icon: 'i-lucide-footprints' },
      { id: 'bags', name: 'Malas e Mochilas', shortName: 'Malas', icon: 'i-lucide-shopping-bag' },
      { id: 'accessories-fashion', name: 'Acessórios', icon: 'i-lucide-watch' },
      { id: 'beauty-products', name: 'Produtos de Beleza', shortName: 'Beleza', icon: 'i-lucide-sparkles' },
    ],
  },

  {
    id: 'home',
    name: 'Casa e Jardim',
    shortName: 'Casa',
    icon: 'i-lucide-house',
    subcategories: [
      { id: 'furniture', name: 'Móveis', icon: 'i-lucide-sofa' },
      { id: 'tools', name: 'Ferramentas', icon: 'i-lucide-hammer' },
      { id: 'decor', name: 'Decoração', icon: 'i-lucide-lamp' },
      { id: 'other-home', name: 'Outros Artigos para Casa', shortName: 'Outros', icon: 'i-lucide-boxes' },
    ],
  },

  {
    id: 'hobby',
    name: 'Lazer e Passatempos',
    shortName: 'Lazer',
    icon: 'i-lucide-palette',
    subcategories: [
      { id: 'sport', name: 'Desporto e Lazer', shortName: 'Desporto', icon: 'i-lucide-dumbbell' },
      { id: 'music', name: 'Música e Instrumentos', shortName: 'Música', icon: 'i-lucide-music' },
      { id: 'games', name: 'Livros e Jogos', shortName: 'Livros', icon: 'i-lucide-dice-5' },
      { id: 'collectibles', name: 'Colecionáveis e Antiguidades', shortName: 'Coleções', icon: 'i-lucide-trophy' },
      { id: 'other-hobby', name: 'Outros Passatempos', shortName: 'Outros', icon: 'i-lucide-puzzle' },
    ],
  },

  {
    id: 'kids',
    name: 'Bebés e Crianças',
    shortName: 'Crianças',
    icon: 'i-lucide-baby',
    subcategories: [
      { id: 'clothes', name: 'Roupa Infantil', shortName: 'Roupa', icon: 'i-lucide-shirt' },
      { id: 'toys', name: 'Brinquedos', icon: 'i-lucide-blocks' },
      { id: 'furniture', name: 'Móveis Infantis', shortName: 'Móveis', icon: 'i-lucide-armchair' },
      { id: 'other-kids', name: 'Outros Artigos Infantis', shortName: 'Outros', icon: 'i-lucide-baby' },
    ],
  },

  {
    id: 'jobs',
    name: 'Emprego',
    icon: 'i-lucide-briefcase-business',
    subcategories: [
      { id: 'vacancies', name: 'Ofertas de Emprego', shortName: 'Vagas', icon: 'i-lucide-clipboard-list' },
      { id: 'resumes', name: 'Currículos', icon: 'i-lucide-file-user' },
    ],
  },
];


const categoryMap = new Map<string, Category>(CATEGORIES.map(category => [category.id, category]));

export const TYPES: string[] = [...categoryMap.keys()];

export function getCategoryById(categoryId: string): Category | undefined {
  return categoryMap.get(categoryId);
}

export function getCategoryName(categoryId: string): string {
  return getCategoryById(categoryId)?.name ?? '';
}

export function getSubcategoryName(categoryId: string, subcategoryId: string): string {
  const cat = getCategoryById(categoryId);

  return cat?.subcategories?.find(s => s.id === subcategoryId)?.name ?? '';
}

export function getBrandName(categoryId: string, subcategoryId: string, brandId: string): string {
  const cat = getCategoryById(categoryId);
  const sub = cat?.subcategories?.find(s => s.id === subcategoryId);

  return sub?.brands?.find(b => b.id === brandId)?.name ?? '';
}
