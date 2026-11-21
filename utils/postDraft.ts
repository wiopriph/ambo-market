import { POST_STATUSES } from '../constants/post-statuses';


const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

// окно, в котором объявление того же автора с тем же заголовком, ценой
// и категорией считается повторной отправкой, а не новым объявлением
export const DUPLICATE_WINDOW_MS = 10 * 60 * 1000;

export const ACTIVE_POST_STATUSES: string[] = [POST_STATUSES.OPEN, POST_STATUSES.HOLD];

export const MAX_POST_PHOTOS = 10;

export function splitByPhotoLimit<T>(selected: T[], currentCount: number): { accepted: T[]; rejectedCount: number } {
  const freeSlots = Math.max(MAX_POST_PHOTOS - currentCount, 0);

  return {
    accepted: selected.slice(0, freeSlots),
    rejectedCount: Math.max(selected.length - freeSlots, 0),
  };
}

// crypto.randomUUID нет в старых Android WebView и Safari до 15.4
export function createUuid(): string {
  if (typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }

  // биты версии (4) и варианта по RFC 4122
  const hex = Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte, index) => {
    let value = byte;

    if (index === 6) {
      value = (byte & 0x0f) | 0x40;
    }

    if (index === 8) {
      value = (byte & 0x3f) | 0x80;
    }

    return value.toString(16).padStart(2, '0');
  }).join('');

  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20),
  ].join('-');
}

export function parsePostId(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }

  const normalized = value.trim().toLowerCase();

  return UUID_PATTERN.test(normalized) ? normalized : null;
}

type StoredPost = {
  author_id: string | null;
  title: string | null;
  status: string | null;
};

// Пост с id черновика считается повтором, только если это то же активное
// объявление того же автора. Иначе id достался старому черновику, который
// переделали в другое объявление, и возвращать прежний пост нельзя.
export function isRepeatOfPost(post: StoredPost, draft: { authorId: string; title: string }): boolean {
  return post.author_id === draft.authorId &&
    post.title === draft.title &&
    ACTIVE_POST_STATUSES.includes(post.status ?? '');
}
