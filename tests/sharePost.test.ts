import { describe, expect, it } from 'vitest';
import { buildShareText, buildShareUrl, buildWhatsAppLink } from '../utils/sharePost';


const PAGE_URL = 'https://ambo.market/luanda/vehicles/cars/toyota/3f2b8c1a-9d4e-4f6a-8b7c-1234567890ab';

describe('buildShareUrl', () => {
  it('добавляет метки для WhatsApp после публикации', () => {
    expect(buildShareUrl(PAGE_URL, 'whatsapp', 'post_publish'))
      .toBe(`${PAGE_URL}?utm_source=whatsapp&utm_medium=share&utm_campaign=post_publish`);
  });

  it('различает канал и место кнопки', () => {
    expect(buildShareUrl(PAGE_URL, 'copy_link', 'my_ads'))
      .toBe(`${PAGE_URL}?utm_source=copy_link&utm_medium=share&utm_campaign=my_ads`);
  });

  it('сохраняет существующие параметры адреса и не дублирует метки', () => {
    const url = buildShareUrl(`${PAGE_URL}?ref=1&utm_source=old`, 'whatsapp', 'post_publish');

    expect(url).toBe(`${PAGE_URL}?ref=1&utm_source=whatsapp&utm_medium=share&utm_campaign=post_publish`);
  });
});

describe('buildShareText', () => {
  const url = 'https://ambo.market/x';

  it('собирает заголовок, цену и ссылку', () => {
    expect(buildShareText({ title: 'Toyota Corolla 2015', price: '3 500 000 kz', url }))
      .toBe('Toyota Corolla 2015 — 3 500 000 kz. https://ambo.market/x');
  });

  it('схлопывает пробелы, в том числе неразрывные из форматирования цены', () => {
    expect(buildShareText({ title: '  Toyota   Corolla ', price: '3 500 000 kz', url }))
      .toBe('Toyota Corolla — 3 500 000 kz. https://ambo.market/x');
  });

  it('без цены отдаёт заголовок и ссылку', () => {
    expect(buildShareText({ title: 'Electricista ao domicílio', price: '', url }))
      .toBe('Electricista ao domicílio. https://ambo.market/x');
  });

  it('не ставит точку после восклицательного знака', () => {
    expect(buildShareText({ title: 'Casa T3 no Kilamba!', url })).toBe('Casa T3 no Kilamba! https://ambo.market/x');
  });

  it('без заголовка и цены отдаёт только ссылку', () => {
    expect(buildShareText({ title: null, price: null, url })).toBe(url);
  });
});

describe('buildWhatsAppLink', () => {
  it('кодирует текст целиком, включая ссылку с метками', () => {
    const shareUrl = buildShareUrl(PAGE_URL, 'whatsapp', 'post_publish');
    const link = buildWhatsAppLink(buildShareText({ title: 'Sofá & mesa', price: '50 000 kz', url: shareUrl }));

    expect(link.startsWith('https://wa.me/?text=')).toBe(true);
    expect(link).not.toContain(' ');
    expect(link).not.toContain('&utm_medium');

    expect(decodeURIComponent(link.replace('https://wa.me/?text=', '')))
      .toBe(`Sofá & mesa — 50 000 kz. ${shareUrl}`);
  });
});
