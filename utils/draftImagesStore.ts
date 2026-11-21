import type { ImageInput } from '~/types/post';


// Фото черновика объявления в IndexedDB: в localStorage они не помещаются,
// а без хранилища терялись при перезагрузке и входе через Google или Facebook.
// IndexedDB бывает недоступен (приватный режим): тогда фото живут только в памяти.

export type DraftImage = ImageInput;

const DB_NAME = 'ambo-post-draft';
const STORE_NAME = 'images';
const RECORD_KEY = 'current';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);

    request.onupgradeneeded = () => {
      request.result.createObjectStore(STORE_NAME);
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function runInStore<T>(
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const database = await openDatabase();

  try {
    return await new Promise<T>((resolve, reject) => {
      const request = action(database.transaction(STORE_NAME, mode).objectStore(STORE_NAME));

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  } finally {
    database.close();
  }
}

export async function loadDraftImages(): Promise<DraftImage[]> {
  try {
    const stored = await runInStore<unknown>('readonly', store => store.get(RECORD_KEY));

    return Array.isArray(stored) ? stored : [];
  } catch {
    return [];
  }
}

export async function saveDraftImages(images: DraftImage[]): Promise<void> {
  // реактивные прокси Vue не клонируются в IndexedDB, нужны плоские объекты
  const plainImages = images.map(({ base64, mimeType }) => ({ base64, mimeType }));

  try {
    await runInStore('readwrite', store => plainImages.length ?
      store.put(plainImages, RECORD_KEY) :
      store.delete(RECORD_KEY));
  } catch {
    return;
  }
}
