import { describe, expect, it } from 'vitest';
import { CATEGORIES } from '../constants/categories';
import { CATEGORY_SEO } from '../constants/seoCategoryMeta';
import { PRODUCT_SEO } from '../constants/seoProductMeta';
import { SUBCATEGORY_SEO } from '../constants/seoSubcategoryMeta';


describe('названия категорий берутся из справочника', () => {
  it('h1 страниц категорий строится из {name}', () => {
    const headings = Object.values(CATEGORY_SEO).flatMap(seo => [seo.city.h1, seo.everywhere.h1]);

    expect(headings).toHaveLength(CATEGORIES.length * 2);
    expect(headings.filter(heading => !heading.includes('{name}'))).toEqual([]);
  });

  it('h1 страниц подкатегорий строится из {name}', () => {
    const headings = Object.values(SUBCATEGORY_SEO)
      .flatMap(subcategories => Object.values(subcategories))
      .flatMap(seo => [seo.city.h1, seo.everywhere.h1]);
    const subcategoriesCount = CATEGORIES.reduce((total, category) => total + (category.subcategories?.length ?? 0), 0);

    expect(headings).toHaveLength(subcategoriesCount * 2);
    expect(headings.filter(heading => !heading.includes('{name}'))).toEqual([]);
  });

  it('title объявления берёт категорию из {category}', () => {
    const titles = Object.values(PRODUCT_SEO).flatMap(seo => [seo.city.title, seo.everywhere.title]);

    expect(titles).toHaveLength(CATEGORIES.length * 2);
    expect(titles.filter(title => !title.includes('| {category} | Ambo Market'))).toEqual([]);
  });

  it('в справочнике нет повторяющихся названий категорий', () => {
    const names = CATEGORIES.map(category => category.name);

    expect(new Set(names).size).toBe(names.length);
  });
});
