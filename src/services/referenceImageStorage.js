const DB_NAME = 'panelforge_reference_images';
const DB_VERSION = 1;
const STORE_NAME = 'images';

// Fallback in-memory blob map when IndexedDB is unavailable (e.g., Node tests)
const memoryFallback = new Map();

function hasIndexedDB() {
  return typeof indexedDB !== 'undefined';
}

function openDatabase() {
  return new Promise((resolve, reject) => {
    if (!hasIndexedDB()) {
      resolve(null);
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'imageId' });
        store.createIndex('projectId', 'projectId', { unique: false });
        store.createIndex('characterId', 'characterId', { unique: false });
      }
    };

    request.onsuccess = (event) => {
      resolve(event.target.result);
    };

    request.onerror = () => {
      reject(
        request.error || new Error('Failed to open IndexedDB image storage.'),
      );
    };
  });
}

export async function saveReferenceImageBlob({
  imageId,
  projectId,
  characterId,
  file,
}) {
  if (!imageId || !projectId || !characterId || !file) {
    throw new Error('Missing required fields to save reference image.');
  }

  const record = {
    imageId,
    projectId,
    characterId,
    blob: file,
    mimeType: file.type || 'image/png',
    size: file.size || 0,
    createdAt: new Date().toISOString(),
  };

  if (!hasIndexedDB()) {
    memoryFallback.set(imageId, record);
    return record;
  }

  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.put(record);

    req.onsuccess = () => resolve(record);
    req.onerror = () =>
      reject(req.error || new Error('Failed to save reference image blob.'));
    tx.oncomplete = () => db.close();
  });
}

export async function getReferenceImageBlob(imageId) {
  if (!imageId) return null;

  if (!hasIndexedDB()) {
    return memoryFallback.get(imageId)?.blob || null;
  }

  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.get(imageId);

    req.onsuccess = () => resolve(req.result?.blob || null);
    req.onerror = () =>
      reject(req.error || new Error('Failed to load reference image.'));
    tx.oncomplete = () => db.close();
  });
}

export async function deleteReferenceImageBlob(imageId) {
  if (!imageId) return;

  if (!hasIndexedDB()) {
    memoryFallback.delete(imageId);
    return;
  }

  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.delete(imageId);

    req.onsuccess = () => resolve();
    req.onerror = () =>
      reject(req.error || new Error('Failed to delete reference image.'));
    tx.oncomplete = () => db.close();
  });
}

async function deleteByIndex(indexName, keyValue) {
  if (!keyValue) return;

  if (!hasIndexedDB()) {
    for (const [id, rec] of memoryFallback.entries()) {
      if (rec[indexName] === keyValue) {
        memoryFallback.delete(id);
      }
    }
    return;
  }

  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const index = store.index(indexName);
    const req = index.openCursor(IDBKeyRange.only(keyValue));

    req.onsuccess = (event) => {
      const cursor = event.target.result;
      if (cursor) {
        cursor.delete();
        cursor.continue();
      }
    };

    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error || new Error('Failed to clean up reference images.'));
    };
  });
}

export async function deleteReferenceImagesByCharacter(characterId) {
  return deleteByIndex('characterId', characterId);
}

export async function deleteReferenceImagesByProject(projectId) {
  return deleteByIndex('projectId', projectId);
}
