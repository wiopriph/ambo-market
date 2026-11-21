const MAX_SNIPPET_LENGTH = 150;
// эмодзи, флаги, ZWJ, селектор вариации, keycap и звёздочки форматирования из мессенджеров
const DECORATION_PATTERN = /[\p{Extended_Pictographic}\p{Regional_Indicator}\u200d\ufe0f\u20e3*]/gu;
const EDGE_JUNK_PATTERN = /^[\s\-–—_.,:;!|#~+=•·]+|[\s\-–—_,:;|#~+=•·]+$/gu;
const SENTENCE_END_PATTERN = /[.!?…]$/u;

type PostDescriptionInput = {
  description?: string | null;
  title?: string | null;
  city?: string | null;
};

// режем по границе слова, чтобы описание не обрывалось посреди слова
function cutSnippet(text: string): string {
  if (text.length <= MAX_SNIPPET_LENGTH) {
    return text;
  }

  const head = text.slice(0, MAX_SNIPPET_LENGTH + 1);
  const lastSpace = head.lastIndexOf(' ');
  const cut = lastSpace > 0 ? head.slice(0, lastSpace) : head.slice(0, MAX_SNIPPET_LENGTH);

  return `${cut.replace(/[\s,;:.\-–—]+$/u, '')}…`;
}

// текст объявления одной строкой, без эмодзи и разметки из мессенджеров
export function cleanPostText(text?: string | null): string {
  return (text ?? '')
    .normalize('NFC')
    .replace(DECORATION_PATTERN, ' ')
    .replace(/\s+/g, ' ')
    .replace(EDGE_JUNK_PATTERN, '')
    .trim();
}

/**
 * Meta description объявления: начало его собственного текста и город.
 * Раньше сюда же подклеивался шаблон категории, и описания разных
 * объявлений начинались одинаково.
 */
export function buildPostDescription({ description, title, city }: PostDescriptionInput): string {
  const cleanDescription = cleanPostText(description);

  const snippet = cutSnippet(cleanDescription || (title ?? '').replace(/\s+/g, ' ').trim());

  if (!snippet) {
    return '';
  }

  if (!city) {
    return snippet;
  }

  return `${snippet}${SENTENCE_END_PATTERN.test(snippet) ? '' : '.'} Em ${city}.`;
}
