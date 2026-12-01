import { describe, expect, it } from 'vitest';
import { AUTH_FALLBACK_MESSAGE, getAuthErrorMessage } from '../utils/authErrors';


describe('getAuthErrorMessage', () => {
  it('переводит известные коды Supabase', () => {
    expect(getAuthErrorMessage({ code: 'invalid_credentials', status: 400 }))
      .toBe('E-mail ou palavra-passe incorretos.');

    expect(getAuthErrorMessage({ code: 'user_already_exists' }))
      .toBe(getAuthErrorMessage({ code: 'email_exists' }));
  });

  it('узнаёт лимит запросов по статусу, даже без кода', () => {
    expect(getAuthErrorMessage({ status: 429 }))
      .toBe(getAuthErrorMessage({ code: 'over_request_rate_limit' }));
  });

  it('отличает обрыв сети от прочих ошибок', () => {
    const networkMessage = getAuthErrorMessage({ name: 'AuthRetryableFetchError', status: 0 });

    expect(networkMessage).not.toBe(AUTH_FALLBACK_MESSAGE);
    expect(networkMessage).toContain('internet');
  });

  it('не показывает сырой текст неизвестной ошибки', () => {
    expect(getAuthErrorMessage({ code: 'something_new', message: 'Raw english text' })).toBe(AUTH_FALLBACK_MESSAGE);
    expect(getAuthErrorMessage(null)).toBe(AUTH_FALLBACK_MESSAGE);
    expect(getAuthErrorMessage(new Error('boom'))).toBe(AUTH_FALLBACK_MESSAGE);
  });
});
