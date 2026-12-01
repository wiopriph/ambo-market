export type AuthMode = 'login' | 'register';

export const AUTH_MODES: Record<AuthMode, { label: string; pageTitle: string }> = {
  login: { label: 'Entrar', pageTitle: 'Entrar no Ambo Market' },
  register: { label: 'Criar conta', pageTitle: 'Criar conta no Ambo Market' },
};
