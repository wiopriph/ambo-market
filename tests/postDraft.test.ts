import { afterEach, describe, expect, it, vi } from 'vitest';
import { createUuid, isRepeatOfPost, MAX_POST_PHOTOS, parsePostId, splitByPhotoLimit } from '../utils/postDraft';


const UUID_V4_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe('createUuid', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('возвращает UUID v4', () => {
    expect(createUuid()).toMatch(UUID_V4_PATTERN);
  });

  it('без crypto.randomUUID собирает валидный UUID v4 из случайных байтов', () => {
    vi.stubGlobal('crypto', {
      getRandomValues: (bytes: Uint8Array) => bytes.fill(0xff),
    });

    const uuid = createUuid();

    expect(uuid).toBe('ffffffff-ffff-4fff-bfff-ffffffffffff');
    expect(parsePostId(uuid)).toBe(uuid);
  });

  it('не повторяется между вызовами', () => {
    expect(createUuid()).not.toBe(createUuid());
  });
});

describe('parsePostId', () => {
  it('принимает UUID и приводит к нижнему регистру', () => {
    expect(parsePostId(' 3F2B8C1A-9D4E-4F6A-8B7C-1234567890AB ')).toBe('3f2b8c1a-9d4e-4f6a-8b7c-1234567890ab');
  });

  it('отклоняет всё, что не UUID', () => {
    expect(parsePostId('')).toBeNull();
    expect(parsePostId('not-a-uuid')).toBeNull();
    expect(parsePostId('3f2b8c1a-9d4e-4f6a-8b7c-1234567890ab/../x')).toBeNull();
    expect(parsePostId(undefined)).toBeNull();
    expect(parsePostId(42)).toBeNull();
  });
});

describe('isRepeatOfPost', () => {
  const draft = { authorId: 'author-1', title: 'Samsung Galaxy A12' };
  const post = { 'author_id': 'author-1', title: 'Samsung Galaxy A12', status: 'open' };

  it('считает повтором то же активное объявление того же автора', () => {
    expect(isRepeatOfPost(post, draft)).toBe(true);
    expect(isRepeatOfPost({ ...post, status: 'hold' }, draft)).toBe(true);
  });

  it('не считает повтором чужое объявление', () => {
    expect(isRepeatOfPost({ ...post, 'author_id': 'author-2' }, draft)).toBe(false);
  });

  it('не считает повтором черновик, переделанный в другое объявление', () => {
    expect(isRepeatOfPost(post, { ...draft, title: 'iPhone 12' })).toBe(false);
  });

  it('не считает повтором закрытое или удалённое объявление', () => {
    expect(isRepeatOfPost({ ...post, status: 'closed' }, draft)).toBe(false);
    expect(isRepeatOfPost({ ...post, status: 'removed' }, draft)).toBe(false);
    expect(isRepeatOfPost({ ...post, status: null }, draft)).toBe(false);
  });
});

describe('splitByPhotoLimit', () => {
  const photos = (count: number) => Array.from({ length: count }, (_item, index) => `photo-${index}`);

  it('пропускает всё, пока есть место', () => {
    expect(splitByPhotoLimit(photos(3), 2)).toEqual({ accepted: photos(3), rejectedCount: 0 });
  });

  it('берёт только свободные места и считает лишние', () => {
    const result = splitByPhotoLimit(photos(12), 4);

    expect(result.accepted).toEqual(photos(MAX_POST_PHOTOS - 4));
    expect(result.rejectedCount).toBe(6);
  });

  it('при заполненном лимите не берёт ничего', () => {
    expect(splitByPhotoLimit(photos(2), MAX_POST_PHOTOS)).toEqual({ accepted: [], rejectedCount: 2 });
  });
});
