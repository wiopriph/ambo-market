type AuthErrorLike = {
  code?: string;
  status?: number;
  name?: string;
};

const RATE_LIMIT_MESSAGE = 'Demasiadas tentativas. Aguarde um pouco e tente novamente.';
const ACCOUNT_EXISTS_MESSAGE = 'Já existe uma conta com este e-mail. Entre na sua conta.';
const NETWORK_MESSAGE = 'Sem ligação. Verifique a internet e tente novamente.';

export const AUTH_FALLBACK_MESSAGE = 'Algo correu mal. Tente novamente.';

// коды из ответов Supabase Auth: сырые тексты ошибок там на английском
const MESSAGES_BY_CODE: Record<string, string> = {
  'invalid_credentials': 'E-mail ou palavra-passe incorretos.',
  'user_already_exists': ACCOUNT_EXISTS_MESSAGE,
  'email_exists': ACCOUNT_EXISTS_MESSAGE,
  'weak_password': 'A palavra-passe é demasiado fraca. Escolha outra.',
  'same_password': 'A nova palavra-passe tem de ser diferente da anterior.',
  'email_not_confirmed': 'Confirme o seu e-mail através do link que lhe enviámos.',
  'email_address_invalid': 'Este e-mail não é válido.',
  'signup_disabled': 'O registo de novas contas está temporariamente indisponível.',
  'user_banned': 'Esta conta foi bloqueada.',
  'session_expired': 'A sessão expirou. Entre novamente.',
  'over_request_rate_limit': RATE_LIMIT_MESSAGE,
  'over_email_send_rate_limit': RATE_LIMIT_MESSAGE,
};

export function getAuthErrorMessage(rawError: unknown): string {
  const error = (rawError ?? {}) as AuthErrorLike;

  if (error.code && MESSAGES_BY_CODE[error.code]) {
    return MESSAGES_BY_CODE[error.code]!;
  }

  if (error.status === 429) {
    return RATE_LIMIT_MESSAGE;
  }

  // запрос не дошёл до сервера: у supabase-js это AuthRetryableFetchError со статусом 0
  if (error.name === 'AuthRetryableFetchError' || error.status === 0) {
    return NETWORK_MESSAGE;
  }

  return AUTH_FALLBACK_MESSAGE;
}
