import type { SupabaseClient } from '@supabase/supabase-js';
import { describe, expect, it } from 'vitest';
import { findExistingPost } from '../server/utils/postDuplicates';
import { DUPLICATE_WINDOW_MS } from '../utils/postDraft';


type PostRow = Record<string, string | number>;

// минимальная замена query builder: только те вызовы, что делает findExistingPost
function createFakeClient(posts: PostRow[]): SupabaseClient {
  const from = () => {
    const filters: Array<(row: PostRow) => boolean> = [];
    const getRows = () => posts
      .filter(row => filters.every(matches => matches(row)))
      .sort((first, second) => String(second.created_at).localeCompare(String(first.created_at)));

    const builder = {
      select: () => builder,
      order: () => builder,
      limit: () => builder,
      eq: (column: string, value: string | number) => {
        filters.push(row => row[column] === value);

        return builder;
      },
      in: (column: string, values: Array<string | number>) => {
        filters.push(row => values.includes(row[column] as string));

        return builder;
      },
      gte: (column: string, value: string) => {
        filters.push(row => String(row[column]) >= value);

        return builder;
      },
      maybeSingle: async () => ({ data: getRows()[0] ?? null }),
      then: (resolve: (result: { data: PostRow[] }) => void) => resolve({ data: getRows() }),
    };

    return builder;
  };

  return { from } as unknown as SupabaseClient;
}

const NOW = Date.parse('2026-11-17T12:00:00.000Z');
const DRAFT_ID = '3f2b8c1a-9d4e-4f6a-8b7c-1234567890ab';

const minutesAgo = (minutes: number) => new Date(NOW - minutes * 60 * 1000).toISOString();

const storedPost = (overrides: PostRow = {}): PostRow => ({
  id: DRAFT_ID,
  'author_id': 'author-1',
  title: 'Samsung Galaxy A12',
  price: 70000,
  'category_id': 'electronics',
  status: 'open',
  'created_at': minutesAgo(2),
  ...overrides,
});

const draft = {
  authorId: 'author-1',
  requestedId: DRAFT_ID,
  title: 'Samsung Galaxy A12',
  price: 70000,
  categoryId: 'electronics',
};

describe('findExistingPost', () => {
  it('ничего не находит для нового объявления', async () => {
    const result = await findExistingPost(createFakeClient([]), draft, NOW);

    expect(result).toEqual({ existingId: null, isRequestedIdFree: true });
  });

  it('повтор с тем же id черновика возвращает созданное объявление без ограничения по времени', async () => {
    const client = createFakeClient([storedPost({ 'created_at': minutesAgo(600) })]);

    expect(await findExistingPost(client, draft, NOW)).toEqual({ existingId: DRAFT_ID, isRequestedIdFree: false });
  });

  it('id занят другим объявлением: повтора нет, id использовать нельзя', async () => {
    const client = createFakeClient([storedPost({ title: 'iPhone 12', 'created_at': minutesAgo(600) })]);

    expect(await findExistingPost(client, draft, NOW)).toEqual({ existingId: null, isRequestedIdFree: false });
  });

  it('чужое объявление с тем же id не возвращается', async () => {
    const client = createFakeClient([storedPost({ 'author_id': 'author-2' })]);

    expect(await findExistingPost(client, draft, NOW)).toEqual({ existingId: null, isRequestedIdFree: false });
  });

  it('форма заполнена заново: находит свежее объявление по содержимому', async () => {
    const client = createFakeClient([storedPost({ id: 'other-id' })]);

    expect(await findExistingPost(client, draft, NOW)).toEqual({ existingId: 'other-id', isRequestedIdFree: true });
  });

  it('работает без id черновика (старый клиент из кеша)', async () => {
    const client = createFakeClient([storedPost({ id: 'other-id' })]);

    expect(await findExistingPost(client, { ...draft, requestedId: null }, NOW))
      .toEqual({ existingId: 'other-id', isRequestedIdFree: true });
  });

  it('по содержимому не совпадает, если отличается цена, категория или автор', async () => {
    const client = createFakeClient([
      storedPost({ id: 'price', price: 65000 }),
      storedPost({ id: 'category', 'category_id': 'fashion' }),
      storedPost({ id: 'author', 'author_id': 'author-2' }),
    ]);

    expect((await findExistingPost(client, draft, NOW)).existingId).toBeNull();
  });

  it('по содержимому не совпадает за пределами окна и для закрытых объявлений', async () => {
    const outsideWindow = new Date(NOW - DUPLICATE_WINDOW_MS - 1000).toISOString();
    const client = createFakeClient([
      storedPost({ id: 'old', 'created_at': outsideWindow }),
      storedPost({ id: 'closed', status: 'closed' }),
    ]);

    expect((await findExistingPost(client, draft, NOW)).existingId).toBeNull();
  });
});
