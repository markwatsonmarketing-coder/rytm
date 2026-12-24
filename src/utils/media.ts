/**
 * Audio sources for the wake-up song.
 * A source is either a direct link to an audio file (.mp3/.wav/...), a file
 * bundled with the app (e.g. "/songs/hej-miski-czas-wstac.mp3"), or the
 * special value "idb:song" that points to a file the user picked on this device
 * (kept in the browser's IndexedDB, nothing leaves the device).
 */

export const LOCAL_SONG_URL = 'idb:song';

const DB_NAME = 'rytm-media';
const STORE = 'files';
const KEY = 'wake-song';

export function isDirectAudioUrl(url: string): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (trimmed === LOCAL_SONG_URL) return true;
  return /\.(mp3|wav|ogg|m4a|aac)(\?.*)?$/i.test(trimmed);
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveLocalSong(file: Blob): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(file, KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export async function deleteLocalSong(): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).delete(KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export async function loadLocalSong(): Promise<Blob | null> {
  const db = await openDb();
  const blob = await new Promise<Blob | null>((resolve, reject) => {
    const req = db.transaction(STORE).objectStore(STORE).get(KEY);
    req.onsuccess = () => resolve((req.result as Blob | undefined) ?? null);
    req.onerror = () => reject(req.error);
  });
  db.close();
  return blob;
}

/** Turns a stored source into something an <audio> element can play. */
export async function resolveSongUrl(source: string): Promise<string | null> {
  if (source.trim() !== LOCAL_SONG_URL) return source;
  try {
    const blob = await loadLocalSong();
    return blob ? URL.createObjectURL(blob) : null;
  } catch {
    return null;
  }
}
