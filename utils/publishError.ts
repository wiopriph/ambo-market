export type PublishErrorKind = 'network' | 'session' | 'phone' | 'validation' | 'server';

export type PublishError = {
  kind: PublishErrorKind;
  message: string;
};

type FetchErrorLike = {
  statusCode?: number;
  status?: number;
  response?: { status?: number };
  statusMessage?: string;
  message?: string;
  data?: { statusMessage?: string; message?: string };
};

export const PHONE_REQUIRED_TEXT = 'Adicione o seu telefone para publicar o anúncio.';

const PHONE_REQUIRED = 'Phone number is required to create a post';
const SESSION_PATTERN = /auth session|jwt/i;
const PAYLOAD_TOO_LARGE = 413;

const VALIDATION_TEXTS: Record<string, string> = {
  'Missing required fields': 'Preencha todos os campos obrigatórios.',
  'Price must be a valid number': 'Indique um preço válido.',
  'City is required': 'Escolha a cidade.',
  'Location must be an object': 'Escolha a cidade.',
};

const MESSAGES = {
  network: 'Sem ligação ao servidor. Verifique a internet e tente novamente.',
  session: 'A sua sessão expirou. Entre novamente para publicar.',
  phone: PHONE_REQUIRED_TEXT,
  validation: 'Verifique os dados do anúncio e tente novamente.',
  tooLarge: 'As fotos são demasiado pesadas. Remova algumas e tente novamente.',
  server: 'Ocorreu um erro do nosso lado. Tente novamente dentro de instantes.',
};

// текст берём из тела ответа: в HTTP/2 statusText всегда пустой
function getServerMessage(error: FetchErrorLike): string {
  return error.data?.statusMessage || error.data?.message || error.statusMessage || '';
}

export function getPublishError(rawError: unknown): PublishError {
  const error = (rawError ?? {}) as FetchErrorLike;
  const status = error.statusCode ?? error.status ?? error.response?.status;
  const serverMessage = getServerMessage(error);

  if (!status) {
    return { kind: 'network', message: MESSAGES.network };
  }

  // сессию проверяет библиотека Supabase и отвечает 500 с текстом вроде "Auth session missing!"
  if (status === 401 || SESSION_PATTERN.test(serverMessage)) {
    return { kind: 'session', message: MESSAGES.session };
  }

  if (status === PAYLOAD_TOO_LARGE) {
    return { kind: 'validation', message: MESSAGES.tooLarge };
  }

  if (status === 400) {
    if (serverMessage === PHONE_REQUIRED) {
      return { kind: 'phone', message: MESSAGES.phone };
    }

    // остальные тексты 400 сервер уже отдаёт на португальском
    return {
      kind: 'validation',
      message: VALIDATION_TEXTS[serverMessage] ?? (serverMessage || MESSAGES.validation),
    };
  }

  return { kind: 'server', message: MESSAGES.server };
}
