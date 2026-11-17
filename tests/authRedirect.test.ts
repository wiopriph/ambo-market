import { describe, expect, it } from 'vitest';
import {
  AUTH_REDIRECT_TTL_MS,
  getSafeRedirectPath,
  parseAuthRedirect,
  serializeAuthRedirect,
} from '../utils/authRedirect';


const NOW = 1_800_000_000_000;

describe('getSafeRedirectPath', () => {
  it('пропускает внутренние пути', () => {
    expect(getSafeRedirectPath('/product/create')).toBe('/product/create');
    expect(getSafeRedirectPath('/all/vehicles?price=1')).toBe('/all/vehicles?price=1');
  });

  it('отклоняет внешние адреса и мусор', () => {
    expect(getSafeRedirectPath('https://evil.example')).toBeNull();
    expect(getSafeRedirectPath('//evil.example')).toBeNull();
    expect(getSafeRedirectPath('/\\evil.example')).toBeNull();
    expect(getSafeRedirectPath('product/create')).toBeNull();
    expect(getSafeRedirectPath(undefined)).toBeNull();
    expect(getSafeRedirectPath(['/a'])).toBeNull();
  });
});

describe('serializeAuthRedirect и parseAuthRedirect', () => {
  it('возвращают сохранённый путь, пока он свежий', () => {
    const raw = serializeAuthRedirect('/product/create', NOW);

    expect(parseAuthRedirect(raw, NOW + 60_000)).toBe('/product/create');
    expect(parseAuthRedirect(raw, NOW + AUTH_REDIRECT_TTL_MS)).toBe('/product/create');
  });

  it('не сохраняют небезопасный путь', () => {
    expect(serializeAuthRedirect('//evil.example', NOW)).toBeNull();
  });

  it('просроченный путь не возвращается', () => {
    const raw = serializeAuthRedirect('/product/create', NOW);

    expect(parseAuthRedirect(raw, NOW + AUTH_REDIRECT_TTL_MS + 1)).toBeNull();
  });

  it('подменённое или битое значение не возвращается', () => {
    expect(parseAuthRedirect(JSON.stringify({ path: '//evil.example', savedAt: NOW }), NOW)).toBeNull();
    expect(parseAuthRedirect(JSON.stringify({ path: '/a' }), NOW)).toBeNull();
    expect(parseAuthRedirect('{broken', NOW)).toBeNull();
    expect(parseAuthRedirect(null, NOW)).toBeNull();
  });
});
