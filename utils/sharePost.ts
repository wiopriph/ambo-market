export type ShareChannel = 'whatsapp' | 'copy_link';
export type SharePlacement = 'post_publish' | 'my_ads';

const UTM_MEDIUM = 'share';
const SENTENCE_END_PATTERN = /[.!?…]$/u;

// utm-метки отделяют переходы по расшаренной ссылке: канал в source, место кнопки в campaign
export function buildShareUrl(pageUrl: string, channel: ShareChannel, placement: SharePlacement): string {
  const url = new URL(pageUrl);

  url.searchParams.set('utm_source', channel);
  url.searchParams.set('utm_medium', UTM_MEDIUM);
  url.searchParams.set('utm_campaign', placement);

  return url.toString();
}

type ShareTextInput = {
  title?: string | null;
  price?: string | null;
  url: string;
};

/** Текст сообщения: "{заголовок} — {цена}. {ссылка}"; пустые части пропускаются. */
export function buildShareText({ title, price, url }: ShareTextInput): string {
  const cleanTitle = (title ?? '').replace(/\s+/g, ' ').trim();
  const cleanPrice = (price ?? '').replace(/\s+/g, ' ').trim();
  const lead = [cleanTitle, cleanPrice].filter(Boolean).join(' — ');

  if (!lead) {
    return url;
  }

  return `${lead}${SENTENCE_END_PATTERN.test(lead) ? '' : '.'} ${url}`;
}

// без номера: WhatsApp сам предложит выбрать чат или группу
export function buildWhatsAppLink(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
