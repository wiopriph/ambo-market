import { describe, expect, it } from 'vitest';
import { buildPostDescription } from '../utils/postDescription';


describe('buildPostDescription', () => {
  it('короткое описание берёт целиком и добавляет город', () => {
    expect(buildPostDescription({ description: 'Sofá de 3 lugares em bom estado', city: 'Luanda' }))
      .toBe('Sofá de 3 lugares em bom estado. Em Luanda.');
  });

  it('не ставит вторую точку после знака конца предложения', () => {
    expect(buildPostDescription({ description: 'Preço negociável!', city: 'Benguela' }))
      .toBe('Preço negociável! Em Benguela.');
  });

  it('длинное описание режет по границе слова около 150 символов', () => {
    const description = 'Hyundai Tucson Serie E caixa automática selada Motor bem selado AC funciona pintura limpa interior limpo Documentos certo preço 9 Milhões kz Negociável localização Viana';
    const result = buildPostDescription({ description, city: 'Luanda' });
    const snippet = result.replace(' Em Luanda.', '');

    expect(result.endsWith('… Em Luanda.')).toBe(true);
    expect(snippet.length).toBeLessThanOrEqual(151);
    expect(description.startsWith(snippet.slice(0, -1))).toBe(true);
    expect(description[snippet.length - 1]).toBe(' ');
  });

  it('убирает переносы строк, эмодзи и звёздочки', () => {
    expect(buildPostDescription({ description: '🔥 *Carro limpo*\n\nMotor   selado ✅', city: 'Huambo' }))
      .toBe('Carro limpo Motor selado. Em Huambo.');
  });

  it('без города отдаёт только текст', () => {
    expect(buildPostDescription({ description: 'Casa T3 com quintal', city: '' })).toBe('Casa T3 com quintal');
  });

  it('без описания берёт заголовок', () => {
    expect(buildPostDescription({ description: '  ', title: 'iPhone 12 128GB', city: 'Luanda' }))
      .toBe('iPhone 12 128GB. Em Luanda.');
  });

  it('без текста и заголовка отдаёт пустую строку', () => {
    expect(buildPostDescription({ description: null, title: null, city: 'Luanda' })).toBe('');
  });
});
