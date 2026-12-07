import { describe, expect, it } from 'vitest';
import { buildPostSchema } from '../utils/postSchema';
import type { PostSchemaInput } from '../utils/postSchema';


const URL = 'https://ambo.market/luanda/vehicles/cars/toyota/1';

const makeInput = (post: Partial<PostSchemaInput['post']>, extra: Partial<PostSchemaInput> = {}): PostSchemaInput => ({
  post: {
    id: '1',
    title: 'Toyota Hilux',
    description: 'Carro em bom estado',
    images: ['https://cdn.test/1.webp'],
    price: 5000000,
    status: 'open',
    createdAt: '2026-10-29T13:40:34+00:00',
    ...post,
  },
  url: URL,
  cityName: 'Luanda',
  seller: { id: 'seller-1', name: 'João', url: 'https://ambo.market/user/seller-1/open' },
  ...extra,
});

const first = (input: PostSchemaInput) => buildPostSchema(input)[0] as Record<string, any>;

describe('buildPostSchema: товар', () => {
  it('обычный товар размечается как Product с предложением', () => {
    const product = first(makeInput(
      { categoryId: 'electronics', subcategoryId: 'phones', attributes: { storage: '128GB', ram: '8GB', condition: 'used' } },
      { categoryName: 'Eletrónicos', subcategoryName: 'Telemóveis', brandName: 'Apple' },
    ));

    expect(product['@type']).toBe('Product');
    expect(product.category).toBe('Eletrónicos > Telemóveis');
    expect(product.brand).toEqual({ '@type': 'Brand', name: 'Apple' });
    expect(product.itemCondition).toBe('https://schema.org/UsedCondition');

    expect(product.offers).toMatchObject({
      price: 5000000,
      priceCurrency: 'AOA',
      availability: 'https://schema.org/InStock',
      areaServed: { '@type': 'City', name: 'Luanda' },
      seller: { '@type': 'Person', name: 'João', url: 'https://ambo.market/user/seller-1/open' },
    });
  });

  it('атрибуты без своего свойства уходят в additionalProperty, состояние не дублируется', () => {
    const product = first(makeInput({
      categoryId: 'electronics',
      subcategoryId: 'tv-audio-photo',
      attributes: { deviceType: 'tv', screenSize: 55, condition: 'new' },
    }));

    expect(product.additionalProperty).toEqual([
      { '@type': 'PropertyValue', name: 'Tipo de Aparelho', value: 'TV' },
      { '@type': 'PropertyValue', name: 'Tamanho do Ecrã', value: 55, unitText: 'polegadas' },
    ]);
  });

  it('без цены предложения нет', () => {
    expect(first(makeInput({ categoryId: 'home', subcategoryId: 'decor', price: 0 })).offers).toBeUndefined();
  });

  it('закрытое объявление помечается как проданное', () => {
    const product = first(makeInput({ categoryId: 'home', subcategoryId: 'decor', status: 'closed' }));

    expect(product.offers.availability).toBe('https://schema.org/SoldOut');
  });

  it('заголовок и описание отдаются без лишних пробелов, эмодзи и звёздочек', () => {
    const product = first(makeInput({
      categoryId: 'home',
      subcategoryId: 'decor',
      title: '  Sofá   de 3 lugares ',
      description: '🔥 **Sofá** novo\n\nEntrega em Luanda',
    }));

    expect(product.name).toBe('Sofá de 3 lugares');
    expect(product.description).toBe('Sofá novo Entrega em Luanda');
  });

  it('снятое объявление не размечается', () => {
    expect(buildPostSchema(makeInput({ categoryId: 'home', subcategoryId: 'decor', status: 'removed' }))).toEqual([]);
  });
});

describe('buildPostSchema: транспорт', () => {
  it('автомобиль получает составной тип и свои поля', () => {
    const car = first(makeInput({
      categoryId: 'vehicles',
      subcategoryId: 'cars',
      attributes: { year: 2016, mileage: 82000, fuel: 'diesel', transmission: 'automatic', condition: 'used' },
    }));

    expect(car['@type']).toEqual(['Product', 'Car']);
    expect(car.vehicleModelDate).toBe('2016');
    expect(car.mileageFromOdometer).toEqual({ '@type': 'QuantitativeValue', value: 82000, unitCode: 'KMT' });
    expect(car.fuelType).toBe('Diesel');
    expect(car.vehicleTransmission).toBe('Automática');
    expect(car.additionalProperty).toBeUndefined();
  });

  it('пробег, введённый в тысячах, не отдаётся', () => {
    const car = first(makeInput({ categoryId: 'vehicles', subcategoryId: 'cars', attributes: { mileage: 82, condition: 'used' } }));

    expect(car.mileageFromOdometer).toBeUndefined();
  });

  it('у нового автомобиля нулевой пробег допустим', () => {
    const car = first(makeInput({ categoryId: 'vehicles', subcategoryId: 'cars', attributes: { mileage: 0, condition: 'new' } }));

    expect(car.mileageFromOdometer).toMatchObject({ value: 0 });
  });

  it('мотоцикл отдаёт объём двигателя', () => {
    const moto = first(makeInput({ categoryId: 'vehicles', subcategoryId: 'motorcycles', attributes: { engineSize: 150 } }));

    expect(moto['@type']).toEqual(['Product', 'Motorcycle']);
    expect(moto.vehicleEngine.engineDisplacement).toEqual({ '@type': 'QuantitativeValue', value: 150, unitCode: 'CMQ' });
  });

  it('грузовой транспорт отдаёт грузоподъёмность', () => {
    const truck = first(makeInput({ categoryId: 'vehicles', subcategoryId: 'commercial', attributes: { loadCapacity: 5 } }));

    expect(truck['@type']).toEqual(['Product', 'Vehicle']);
    expect(truck.payload).toEqual({ '@type': 'QuantitativeValue', value: 5, unitCode: 'TNE' });
  });

  it('запчасть остаётся обычным товаром', () => {
    const part = first(makeInput({
      categoryId: 'vehicles',
      subcategoryId: 'parts',
      attributes: { partType: 'Pneu', compatibility: 'Toyota Hilux' },
    }));

    expect(part['@type']).toBe('Product');
    expect(part.additionalProperty).toHaveLength(2);
  });
});

describe('buildPostSchema: недвижимость', () => {
  it('аренда жилья: площадь, спальни, санузлы и пометка "сдаётся"', () => {
    const [home, listing] = buildPostSchema(makeInput({
      categoryId: 'real-estate',
      subcategoryId: 'rent',
      attributes: { area: 95.7, rooms: 'T2', bathrooms: 1, furnished: true },
    })) as Record<string, any>[];

    expect(home['@type']).toEqual(['Product', 'Accommodation']);
    expect(home.floorSize).toEqual({ '@type': 'QuantitativeValue', value: 95.7, unitCode: 'MTK' });
    expect(home.numberOfBedrooms).toBe(2);
    expect(home.numberOfBathroomsTotal).toBe(1);
    expect(home.additionalProperty).toEqual([{ '@type': 'PropertyValue', name: 'Mobilado', value: 'Sim' }]);
    expect(home.offers.businessFunction).toBe('http://purl.org/goodrelations/v1#LeaseOut');
    expect(listing).toMatchObject({ '@type': 'RealEstateListing', mainEntity: { '@id': home['@id'] } });
  });

  it('продажа: "T5+" отдаётся как минимум пять спален, незнакомое состояние идёт текстом', () => {
    const home = first(makeInput({
      categoryId: 'real-estate',
      subcategoryId: 'sale',
      attributes: { rooms: 'T5+', condition: 'under-construction' },
    }));

    expect(home.numberOfBedrooms).toEqual({ '@type': 'QuantitativeValue', minValue: 5 });
    expect(home.itemCondition).toBeUndefined();
    expect(home.offers.businessFunction).toBeUndefined();
    expect(home.additionalProperty).toEqual([{ '@type': 'PropertyValue', name: 'Estado', value: 'Em construção' }]);
  });

  it('земля остаётся товаром, площадь уходит в additionalProperty', () => {
    const land = first(makeInput({
      categoryId: 'real-estate',
      subcategoryId: 'land',
      attributes: { area: 1350, landType: 'commercial', documented: true },
    }));

    expect(land['@type']).toBe('Product');
    expect(land.floorSize).toBeUndefined();
    expect(land.additionalProperty[0]).toEqual({ '@type': 'PropertyValue', name: 'Área', value: 1350, unitText: 'm²' });
  });
});

describe('buildPostSchema: услуги и работа', () => {
  it('услуга размечается как Service с исполнителем', () => {
    const service = first(makeInput(
      { categoryId: 'services', subcategoryId: 'construction', attributes: { experienceYears: 5 } },
      { categoryName: 'Serviços', subcategoryName: 'Construção e Remodelação' },
    ));

    expect(service['@type']).toBe('Service');
    expect(service.serviceType).toBe('Construção e Remodelação');
    expect(service.provider).toMatchObject({ '@type': 'Person', name: 'João' });
    expect(service.areaServed).toEqual({ '@type': 'City', name: 'Luanda' });
    expect(service.offers).toEqual({ '@type': 'Offer', url: URL, price: 5000000, priceCurrency: 'AOA' });
  });

  it('закрытая услуга остаётся без предложения', () => {
    const service = first(makeInput({ categoryId: 'services', subcategoryId: 'it-dev', status: 'closed' }));

    expect(service.offers).toBeUndefined();
  });

  it('вакансия размечается как JobPosting', () => {
    const job = first(makeInput({
      categoryId: 'jobs',
      subcategoryId: 'vacancies',
      price: 300000,
      attributes: { employmentType: 'full-time' },
    }));

    expect(job['@type']).toBe('JobPosting');
    expect(job.employmentType).toBe('FULL_TIME');
    expect(job.jobLocation.address).toMatchObject({ addressLocality: 'Luanda', addressCountry: 'AO' });
    expect(job.baseSalary.value).toMatchObject({ value: 300000, unitText: 'MONTH' });
  });

  it('резюме не размечается', () => {
    expect(buildPostSchema(makeInput({ categoryId: 'jobs', subcategoryId: 'resumes' }))).toEqual([]);
  });
});

describe('buildPostSchema: объявление без описания', () => {
  it('у товара поле description не выводится', () => {
    const product = first(makeInput({ categoryId: 'electronics', description: null }));

    expect(product['@type']).toBe('Product');
    expect(product).not.toHaveProperty('description');
  });

  it('у вакансии описанием становится заголовок', () => {
    const job = first(makeInput({ categoryId: 'jobs', subcategoryId: 'vacancies', title: 'Motorista', description: '' }));

    expect(job['@type']).toBe('JobPosting');
    expect(job.description).toBe('Motorista');
  });
});
