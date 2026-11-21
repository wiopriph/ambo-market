import { array, object, string } from 'yup';
import { CATEGORIES } from '~/constants/categories';
import type { ImageInput } from '~/types/post';


export type PostFormValues = {
  category: string;
  subcategory: string;
  brand: string;
  productName: string;
  price: string;
  description: string;
  images: ImageInput[];
  cityId: string;
  attributes: Record<string, unknown>;
};

/** Данные экрана "Anúncio publicado": форма к этому моменту уже очищена. */
export type PublishedPost = {
  id: string;
  title: string;
  price: string;
  cityName: string;
  image: string;
  // для ссылки на объявление в кнопках шеринга
  rawPrice: string;
  cityId: string;
  categoryId: string;
  subcategoryId: string;
  brandId: string;
};

export const TITLE_MAX_LENGTH = 70;

// функция, а не объект: vee-validate мутирует значения, общий объект протёк бы между сбросами формы
export const getEmptyPostForm = (): PostFormValues => ({
  category: '',
  subcategory: '',
  brand: '',
  productName: '',
  price: '',
  description: '',
  images: [],
  cityId: '',
  attributes: {},
});

export const WIZARD_STEPS = ['Categoria', 'Fotos', 'Detalhes'];

// поля, которые должны быть валидны для перехода с шага дальше
export const STEP_FIELDS: Record<number, (keyof PostFormValues)[]> = {
  1: ['category', 'subcategory', 'brand'],
  2: ['images', 'productName'],
};

export const FIELD_STEP: Record<string, number> = {
  category: 1,
  subcategory: 1,
  brand: 1,
  images: 2,
  productName: 2,
  price: 3,
  cityId: 3,
  description: 3,
};

// пример названия под выбранную категорию вместо абстрактной подсказки
const TITLE_EXAMPLES: Record<string, string> = {
  vehicles: 'Ex: Toyota Corolla 2015 automático',
  'real-estate': 'Ex: Apartamento T3 no Talatona',
  electronics: 'Ex: iPhone 12 128GB azul',
  fashion: 'Ex: Ténis Nike Air Max 42 novos',
  jobs: 'Ex: Motorista com carta de condução',
  services: 'Ex: Eletricista ao domicílio',
  animals: 'Ex: Pastor Alemão 3 meses vacinado',
  hobby: 'Ex: Guitarra acústica Yamaha',
  kids: 'Ex: Carrinho de bebé pouco usado',
  home: 'Ex: Sofá de 3 lugares em pele',
};

export const getTitlePlaceholder = (categoryId: string) => TITLE_EXAMPLES[categoryId] || 'Ex: iPhone 12 128GB azul';

const REQUIRED_TEXT = 'Este campo é obrigatório';

const findSubcategory = (categoryId: string, subcategoryId: string) =>
  CATEGORIES.find(category => category.id === categoryId)
    ?.subcategories?.find(subcategory => subcategory.id === subcategoryId);

// подкатегория и бренд обязательны, только если у выбранного уровня они есть
export const createPostFormSchema = () => object({
  category: string().required(REQUIRED_TEXT),
  subcategory: string()
    .test('subcategory-required', REQUIRED_TEXT, function(value) {
      const category = CATEGORIES.find(item => item.id === this.parent.category);

      return category?.subcategories?.length ? !!value : true;
    }),
  brand: string()
    .test('brand-required', REQUIRED_TEXT, function(value) {
      const subcategory = findSubcategory(this.parent.category, this.parent.subcategory);

      return subcategory?.brands?.length ? !!value : true;
    }),
  productName: string()
    .required(REQUIRED_TEXT)
    .max(TITLE_MAX_LENGTH, `Ultrapassou o limite de ${TITLE_MAX_LENGTH} caracteres.`),
  price: string().required(REQUIRED_TEXT),
  description: string().required(REQUIRED_TEXT),
  images: array().min(1, 'Por favor, adicione pelo menos uma foto'),
  cityId: string().required(REQUIRED_TEXT),
});
