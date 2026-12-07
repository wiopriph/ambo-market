import { formatAttributeValue, getProductAttributeFields } from '~/constants/productAttributes';
import type { AttributeField } from '~/constants/productAttributes';
import { POST_STATUSES } from '~/constants/post-statuses';
import { cleanPostText } from './postDescription';


type AttributeValue = string | number | boolean | null | undefined;

export type SchemaEntity = Record<string, unknown>;

export type PostSchemaInput = {
  post: {
    id: string;
    title?: string | null;
    description?: string | null;
    images?: string[] | null;
    price?: number | null;
    status?: string | null;
    createdAt?: string | number | null;
    categoryId?: string | null;
    subcategoryId?: string | null;
    attributes?: Record<string, AttributeValue> | null;
  };
  url: string;
  categoryName?: string;
  subcategoryName?: string;
  brandName?: string;
  cityName?: string;
  seller?: { id?: string; name?: string; url?: string } | null;
};

const CURRENCY = 'AOA';
const MAX_DESCRIPTION_LENGTH = 5000;
// пробег часто вводят в тысячах ("82" вместо 82000): такое значение неверно, лучше не отдавать
const MIN_TRUSTED_MILEAGE_KM = 1000;

const CONDITION_SCHEMA: Record<string, string> = {
  new: 'https://schema.org/NewCondition',
  used: 'https://schema.org/UsedCondition',
  refurbished: 'https://schema.org/RefurbishedCondition',
};

// Google не считает Car подтипом Product, поэтому тип всегда составной
const VEHICLE_SCHEMA_TYPES: Record<string, string> = {
  cars: 'Car',
  motorcycles: 'Motorcycle',
  commercial: 'Vehicle',
  boats: 'Vehicle',
};

const ACCOMMODATION_SUBCATEGORIES = ['rent', 'sale'];

const EMPLOYMENT_TYPES: Record<string, string> = {
  'full-time': 'FULL_TIME',
  'part-time': 'PART_TIME',
  freelance: 'CONTRACTOR',
  internship: 'INTERN',
};

const LEASE_OUT = 'http://purl.org/goodrelations/v1#LeaseOut';

const isFilled = (value: AttributeValue): value is string | number | boolean =>
  value !== undefined && value !== null && value !== '';

const quantity = (value: number, unitCode: string) => ({ '@type': 'QuantitativeValue', value, unitCode });

function getFieldLabel(fields: AttributeField[], key: string, rawValue: AttributeValue): string | undefined {
  const field = fields.find(item => item.key === key);

  return field && isFilled(rawValue) ? formatAttributeValue(field, rawValue) : undefined;
}

type NativeProperties = {
  properties: SchemaEntity;
  usedKeys: string[];
};

function getVehicleProperties(attributes: Record<string, AttributeValue>, fields: AttributeField[]): NativeProperties {
  const { year, mileage, fuel, transmission, engineSize, loadCapacity, condition } = attributes;
  const isMileageTrusted = typeof mileage === 'number' &&
    (mileage >= MIN_TRUSTED_MILEAGE_KM || (condition === 'new' && mileage >= 0));
  const fuelLabel = getFieldLabel(fields, 'fuel', fuel);
  const transmissionLabel = getFieldLabel(fields, 'transmission', transmission);

  return {
    usedKeys: ['year', 'mileage', 'fuel', 'transmission', 'engineSize', 'loadCapacity'],
    properties: {
      ...(isFilled(year) ? { vehicleModelDate: `${year}` } : {}),
      ...(isMileageTrusted ? { mileageFromOdometer: quantity(mileage, 'KMT') } : {}),
      ...(fuelLabel ? { fuelType: fuelLabel } : {}),
      ...(transmissionLabel ? { vehicleTransmission: transmissionLabel } : {}),
      ...(typeof engineSize === 'number' && engineSize > 0 ?
        { vehicleEngine: { '@type': 'EngineSpecification', engineDisplacement: quantity(engineSize, 'CMQ') } } :
        {}),
      ...(typeof loadCapacity === 'number' && loadCapacity > 0 ? { payload: quantity(loadCapacity, 'TNE') } : {}),
    },
  };
}

// "T2" - типология жилья: число спален; "T5+" - пять и больше
function getBedrooms(rooms: AttributeValue): number | SchemaEntity | undefined {
  const match = /^T(\d+)(\+?)$/.exec(`${rooms ?? ''}`);

  if (!match) {
    return undefined;
  }

  const count = Number(match[1]);

  return match[2] ? { '@type': 'QuantitativeValue', minValue: count } : count;
}

function getAccommodationProperties(attributes: Record<string, AttributeValue>): NativeProperties {
  const { area, rooms, bathrooms } = attributes;
  const bedrooms = getBedrooms(rooms);

  return {
    usedKeys: ['area', 'rooms', 'bathrooms'],
    properties: {
      ...(typeof area === 'number' && area > 0 ? { floorSize: quantity(area, 'MTK') } : {}),
      ...(bedrooms === undefined ? {} : { numberOfBedrooms: bedrooms }),
      ...(typeof bathrooms === 'number' && bathrooms > 0 ? { numberOfBathroomsTotal: bathrooms } : {}),
    },
  };
}

// всё, чему нет своего свойства в schema.org, уходит парами "название - значение"
function getAdditionalProperties(
  attributes: Record<string, AttributeValue>,
  fields: AttributeField[],
  usedKeys: string[],
): SchemaEntity[] {
  return fields
    .filter(field => !usedKeys.includes(field.key) && isFilled(attributes[field.key]))
    .map((field) => {
      const rawValue = attributes[field.key];
      const isMeasured = field.type === 'number' && typeof rawValue === 'number';

      return {
        '@type': 'PropertyValue',
        name: field.label,
        value: isMeasured ? rawValue : formatAttributeValue(field, rawValue).trim(),
        ...(isMeasured && field.unit ? { unitText: field.unit } : {}),
      };
    });
}

function getSeller(seller: PostSchemaInput['seller']): SchemaEntity | undefined {
  if (!seller?.name) {
    return undefined;
  }

  return {
    '@type': 'Person',
    name: seller.name,
    ...(seller.id ? { identifier: seller.id } : {}),
    ...(seller.url ? { url: seller.url } : {}),
  };
}

type CommonFields = {
  name: string;
  description: string;
  images: string[];
  price: number;
  isOpen: boolean;
  area?: SchemaEntity;
  seller?: SchemaEntity;
};

function getCommonFields({ post, cityName, seller }: PostSchemaInput): CommonFields {
  const price = Number(post.price ?? 0);

  return {
    name: `${post.title ?? ''}`.replace(/\s+/g, ' ').trim(),
    description: cleanPostText(post.description).slice(0, MAX_DESCRIPTION_LENGTH),
    images: post.images ?? [],
    price: Number.isFinite(price) ? price : 0,
    isOpen: post.status === POST_STATUSES.OPEN,
    area: cityName ? { '@type': 'City', name: cityName } : undefined,
    seller: getSeller(seller),
  };
}

function buildJobPosting(input: PostSchemaInput, common: CommonFields): SchemaEntity {
  const employmentType = EMPLOYMENT_TYPES[`${input.post.attributes?.employmentType ?? ''}`];

  return {
    '@type': 'JobPosting',
    title: common.name,
    // описание в объявлении необязательно, а в JobPosting без него разметка невалидна
    description: common.description || common.name,
    datePosted: input.post.createdAt,
    url: input.url,
    ...(employmentType ? { employmentType } : {}),
    hiringOrganization: {
      '@type': 'Organization',
      name: input.seller?.name,
    },
    jobLocation: {
      '@type': 'Place',
      address: {
        '@type': 'PostalAddress',
        addressLocality: input.cityName || 'Angola',
        addressCountry: 'AO',
      },
    },
    ...(common.price > 0 ?
      {
        baseSalary: {
          '@type': 'MonetaryAmount',
          currency: CURRENCY,
          value: { '@type': 'QuantitativeValue', value: common.price, unitText: 'MONTH' },
        },
      } :
      {}),
    directApply: false,
  };
}

function buildService(input: PostSchemaInput, common: CommonFields): SchemaEntity {
  return {
    '@type': 'Service',
    identifier: input.post.id,
    name: common.name,
    url: input.url,
    ...(common.images.length ? { image: common.images } : {}),
    ...(common.description ? { description: common.description } : {}),
    ...(input.subcategoryName ? { serviceType: input.subcategoryName } : {}),
    ...(input.categoryName ? { category: input.categoryName } : {}),
    ...(common.seller ? { provider: common.seller } : {}),
    ...(common.area ? { areaServed: common.area } : {}),
    // у услуги нет "наличия": закрытое объявление остаётся без предложения
    ...(common.price > 0 && common.isOpen ?
      { offers: { '@type': 'Offer', url: input.url, price: common.price, priceCurrency: CURRENCY } } :
      {}),
  };
}

function buildProduct(input: PostSchemaInput, common: CommonFields): SchemaEntity[] {
  const { post, url } = input;
  const attributes = post.attributes ?? {};
  const fields = getProductAttributeFields(post.categoryId, post.subcategoryId);
  const condition = CONDITION_SCHEMA[`${attributes.condition ?? ''}`];
  const isRealEstate = post.categoryId === 'real-estate';
  const isAccommodation = isRealEstate && ACCOMMODATION_SUBCATEGORIES.includes(post.subcategoryId ?? '');
  const vehicleType = post.categoryId === 'vehicles' ? VEHICLE_SCHEMA_TYPES[post.subcategoryId ?? ''] : undefined;
  const extraType = vehicleType ?? (isAccommodation ? 'Accommodation' : undefined);

  let native: NativeProperties = { properties: {}, usedKeys: [] };

  if (vehicleType) {
    native = getVehicleProperties(attributes, fields);
  } else if (isAccommodation) {
    native = getAccommodationProperties(attributes);
  }

  const additionalProperties = getAdditionalProperties(
    attributes,
    fields,
    condition ? [...native.usedKeys, 'condition'] : native.usedKeys,
  );
  const category = [input.categoryName, input.subcategoryName].filter(Boolean).join(' > ');
  const productId = `${url}#product`;

  const product: SchemaEntity = {
    '@type': extraType ? ['Product', extraType] : 'Product',
    ...(isRealEstate ? { '@id': productId } : {}),
    identifier: post.id,
    name: common.name,
    url,
    ...(common.images.length ? { image: common.images } : {}),
    ...(common.description ? { description: common.description } : {}),
    ...(category ? { category } : {}),
    ...(input.brandName ? { brand: { '@type': 'Brand', name: input.brandName } } : {}),
    ...(condition ? { itemCondition: condition } : {}),
    ...native.properties,
    ...(additionalProperties.length ? { additionalProperty: additionalProperties } : {}),
    // без цены Offer не размечаем ("preço a combinar")
    ...(common.price > 0 ?
      {
        offers: {
          '@type': 'Offer',
          url,
          price: common.price,
          priceCurrency: CURRENCY,
          availability: common.isOpen ? 'https://schema.org/InStock' : 'https://schema.org/SoldOut',
          ...(condition ? { itemCondition: condition } : {}),
          ...(post.subcategoryId === 'rent' && isRealEstate ? { businessFunction: LEASE_OUT } : {}),
          ...(common.area ? { areaServed: common.area } : {}),
          ...(common.seller ? { seller: common.seller } : {}),
        },
      } :
      {}),
  };

  if (!isRealEstate) {
    return [product];
  }

  return [
    product,
    {
      '@type': 'RealEstateListing',
      name: common.name,
      url,
      datePosted: post.createdAt,
      mainEntity: { '@id': productId },
    },
  ];
}

// резюме не размечаем: подходящего типа нет, а Product выдал бы человека за товар
export function buildPostSchema(input: PostSchemaInput): SchemaEntity[] {
  const { post } = input;

  if (!post.id || post.status === POST_STATUSES.REMOVED) {
    return [];
  }

  const common = getCommonFields(input);

  if (post.categoryId === 'jobs') {
    return post.subcategoryId === 'vacancies' ? [buildJobPosting(input, common)] : [];
  }

  if (post.categoryId === 'services') {
    return [buildService(input, common)];
  }

  return buildProduct(input, common);
}
