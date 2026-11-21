type FetchErrorLike = {
  statusCode?: number;
  status?: number;
  response?: { status?: number };
  statusMessage?: string;
  data?: { statusMessage?: string; message?: string };
};

export function getApiErrorStatus(rawError: unknown): number | undefined {
  const error = (rawError ?? {}) as FetchErrorLike;

  return error.statusCode ?? error.status ?? error.response?.status;
}

// текст берём из тела ответа: в HTTP/2 statusText всегда пустой
export function getApiErrorMessage(rawError: unknown, fallback = ''): string {
  const error = (rawError ?? {}) as FetchErrorLike;

  return error.data?.statusMessage || error.data?.message || error.statusMessage || fallback;
}
