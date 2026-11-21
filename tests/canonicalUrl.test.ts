import { describe, expect, it } from 'vitest';
import { buildCanonicalUrl } from '../utils/canonicalUrl';


const BASE = 'https://ambo.market';

describe('buildCanonicalUrl', () => {
  it('первая страница без параметра page', () => {
    expect(buildCanonicalUrl(BASE, '/luanda/vehicles')).toBe('https://ambo.market/luanda/vehicles');
    expect(buildCanonicalUrl(BASE, '/luanda/vehicles', 1)).toBe('https://ambo.market/luanda/vehicles');
  });

  it('вторая и следующие страницы с параметром page', () => {
    expect(buildCanonicalUrl(BASE, '/luanda/vehicles', 2)).toBe('https://ambo.market/luanda/vehicles?page=2');
    expect(buildCanonicalUrl(BASE, '/', 3)).toBe('https://ambo.market/?page=3');
  });

  it('убирает хвостовой слэш у адреса и у базы', () => {
    expect(buildCanonicalUrl('https://ambo.market/', '/luanda/')).toBe('https://ambo.market/luanda');
    expect(buildCanonicalUrl(BASE, '/')).toBe('https://ambo.market/');
  });

  it('/all ведёт на главную', () => {
    expect(buildCanonicalUrl(BASE, '/all')).toBe('https://ambo.market/');
    expect(buildCanonicalUrl(BASE, '/all', 2)).toBe('https://ambo.market/?page=2');
    expect(buildCanonicalUrl(BASE, '/all/vehicles')).toBe('https://ambo.market/all/vehicles');
  });

  it('мусор в page игнорирует', () => {
    expect(buildCanonicalUrl(BASE, '/luanda', Number('abc'))).toBe('https://ambo.market/luanda');
    expect(buildCanonicalUrl(BASE, '/luanda', 2.5)).toBe('https://ambo.market/luanda');
    expect(buildCanonicalUrl(BASE, '/luanda', -1)).toBe('https://ambo.market/luanda');
  });

  it('без базы берёт адрес сайта по умолчанию', () => {
    expect(buildCanonicalUrl(undefined, '/blog', 2)).toBe('https://ambo.market/blog?page=2');
  });
});
