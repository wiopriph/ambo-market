import { describe, expect, it } from 'vitest';
import { getPublishError } from '../utils/publishError';


describe('getPublishError', () => {
  it('ответа нет: проблема сети', () => {
    expect(getPublishError(new TypeError('Failed to fetch')).kind).toBe('network');
    expect(getPublishError(undefined).kind).toBe('network');
  });

  it('401 и ошибка сессии Supabase с кодом 500: сессия истекла', () => {
    expect(getPublishError({ statusCode: 401 }).kind).toBe('session');
    expect(getPublishError({ statusCode: 500, data: { statusMessage: 'Auth session missing!' } }).kind).toBe('session');
    expect(getPublishError({ statusCode: 500, data: { statusMessage: 'invalid JWT' } }).kind).toBe('session');
  });

  it('узнаёт отказ из-за телефона по телу ответа, когда statusText пустой (HTTP/2)', () => {
    const error = {
      statusCode: 400,
      statusMessage: '',
      data: { statusMessage: 'Phone number is required to create a post' },
    };

    expect(getPublishError(error).kind).toBe('phone');
  });

  it('переводит английские тексты валидации', () => {
    expect(getPublishError({ statusCode: 400, data: { statusMessage: 'Missing required fields' } })).toEqual({
      kind: 'validation',
      message: 'Preencha todos os campos obrigatórios.',
    });
  });

  it('португальский текст сервера показывает как есть', () => {
    const error = { status: 400, data: { statusMessage: 'Máximo de 10 fotos por anúncio' } };

    expect(getPublishError(error).message).toBe('Máximo de 10 fotos por anúncio');
  });

  it('400 без текста и 413 получают общий текст', () => {
    expect(getPublishError({ statusCode: 400 }).message).toBe('Verifique os dados do anúncio e tente novamente.');

    expect(getPublishError({ response: { status: 413 } })).toEqual({
      kind: 'validation',
      message: 'As fotos são demasiado pesadas. Remova algumas e tente novamente.',
    });
  });

  it('остальные коды: ошибка сервера без английского текста', () => {
    const result = getPublishError({ statusCode: 500, data: { statusMessage: 'Failed to create a post' } });

    expect(result).toEqual({
      kind: 'server',
      message: 'Ocorreu um erro do nosso lado. Tente novamente dentro de instantes.',
    });
  });
});
