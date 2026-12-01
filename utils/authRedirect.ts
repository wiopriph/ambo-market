const STORAGE_KEY = 'auth-redirect';

export const AUTH_REDIRECT_TTL_MS = 30 * 60 * 1000;

// только внутренние пути: '//host' и '/\host' браузер трактует как внешний адрес
export function getSafeRedirectPath(value: unknown): string | null {
  if (typeof value !== 'string' || !value.startsWith('/')) {
    return null;
  }

  return value.startsWith('//') || value.startsWith('/\\') ? null : value;
}

type RouteLike = {
  name?: unknown;
  fullPath: string;
  query: Record<string, unknown>;
};

// на страницах авторизации текущий URL в redirect не заворачиваем:
// иначе каждый клик по "Entrar" вкладывает redirect в redirect
export function getLoginRoute(route: RouteLike) {
  const isAuthPage = String(route.name ?? '').startsWith('auth');
  const redirect = isAuthPage ? getSafeRedirectPath(route.query.redirect) : route.fullPath;

  return { name: 'auth', query: redirect ? { redirect } : {} };
}

export function serializeAuthRedirect(value: unknown, now: number): string | null {
  const path = getSafeRedirectPath(value);

  return path ? JSON.stringify({ path, savedAt: now }) : null;
}

export function parseAuthRedirect(raw: string | null, now: number): string | null {
  if (!raw) {
    return null;
  }

  try {
    const { path, savedAt } = JSON.parse(raw);
    const isFresh = typeof savedAt === 'number' && now - savedAt >= 0 && now - savedAt <= AUTH_REDIRECT_TTL_MS;

    return isFresh ? getSafeRedirectPath(path) : null;
  } catch {
    return null;
  }
}

// Вход через Google и Facebook уводит со страницы и возвращает на главную,
// поэтому путь возврата переживает переход в localStorage.
// localStorage бывает недоступен (приватный режим): тогда просто без возврата.
export function rememberAuthRedirect(value: unknown): void {
  try {
    const serialized = serializeAuthRedirect(value, Date.now());

    if (serialized) {
      localStorage.setItem(STORAGE_KEY, serialized);
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    return;
  }
}

export function takeAuthRedirect(): string | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);

    localStorage.removeItem(STORAGE_KEY);

    return parseAuthRedirect(raw, Date.now());
  } catch {
    return null;
  }
}
