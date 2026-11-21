import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CATEGORIES } from '../constants/categories';


const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf-8');

// SEO-карты лежат внутри страниц, поэтому проверяем их как текст
const getMapBlock = (source: string, marker: string) => {
  const start = source.indexOf(marker);

  return source.slice(start, source.indexOf('\n};\n', start));
};

const getValues = (block: string, field: string) =>
  [...block.matchAll(new RegExp(`^\\s+${field}: '(.*)',$`, 'gm'))].map(match => match[1]);

describe('названия категорий берутся из справочника', () => {
  it('h1 страниц категорий строится из {name}', () => {
    const block = getMapBlock(read('pages/[cityId]/[categoryId]/index.vue'), 'const CATEGORY_SEO');
    const headings = getValues(block, 'h1');

    expect(headings).toHaveLength(CATEGORIES.length * 2);
    expect(headings.filter(heading => !heading.includes('{name}'))).toEqual([]);
  });

  it('h1 страниц подкатегорий строится из {name}', () => {
    const block = getMapBlock(read('pages/[cityId]/[categoryId]/[subcategoryId]/index.vue'), 'const SUBCATEGORY_SEO');
    const headings = getValues(block, 'h1');
    const subcategoriesCount = CATEGORIES.reduce((total, category) => total + (category.subcategories?.length ?? 0), 0);

    expect(headings).toHaveLength(subcategoriesCount * 2);
    expect(headings.filter(heading => !heading.includes('{name}'))).toEqual([]);
  });

  it('title объявления берёт категорию из {category}', () => {
    const block = getMapBlock(read('components/Product/Page.vue'), 'const PRODUCT_SEO');
    const titles = getValues(block, 'title');

    expect(titles).toHaveLength(CATEGORIES.length * 2);
    expect(titles.filter(title => !title.includes('| {category} | Ambo Market'))).toEqual([]);
  });

  it('в справочнике нет повторяющихся названий категорий', () => {
    const names = CATEGORIES.map(category => category.name);

    expect(new Set(names).size).toBe(names.length);
  });
});
