const LS_CUSTOM_KEY = 'drinks-catalog:custom-drinks';    
const LS_LEGACY_SAVED_KEY = 'drinks-catalog:saved-cocktails'; 
const LS_MIGRATED_FLAG = 'drinks-catalog:migrated-to-idb';

function saveToLocalStorage(items, key = LS_CUSTOM_KEY) {
    try {
        localStorage.setItem(key, JSON.stringify(items));
    } catch (error) {
        console.error('Не вдалося зберегти в localStorage:', error);
    }
}

function loadFromLocalStorage(key = LS_CUSTOM_KEY) {
    try {
        const raw = localStorage.getItem(key);
        if (raw === null) return [];
        const data = JSON.parse(raw);
        return Array.isArray(data) ? data : [];
    } catch (error) {
        console.error('Пошкоджені дані в localStorage, їх буде проігноровано:', error);
        return [];
    }
}

const DB_NAME = 'drinks-catalog';
const DB_VERSION = 1;
const STORE_NAME = 'cocktails';

let dbPromise = null;

function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
        if (!('indexedDB' in window)) {
            reject(new Error('IndexedDB не підтримується цим браузером'));
            return;
        }
        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = () => {
            const db = request.result;
            if (!db.objectStoreNames.contains(STORE_NAME)) {
                db.createObjectStore(STORE_NAME, { keyPath: 'id' });
                console.log(`IndexedDB: створено сховище "${STORE_NAME}"`);
            }
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
        request.onblocked = () => reject(new Error('Відкриття бази заблоковано іншою вкладкою'));
    });
    dbPromise.catch(() => { dbPromise = null; });
    return dbPromise;
}

async function runRequest(mode, operation) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, mode);
        const store = tx.objectStore(STORE_NAME);
        const request = operation(store);
        tx.oncomplete = () => resolve(request.result);
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
    });
}

function addItem(item) {
    return runRequest('readwrite', store => store.put(item));
}

function updateItem(item) {
    return runRequest('readwrite', store => store.put({ ...item, updatedAt: new Date().toISOString() }));
}

function getAllItems() {
    return runRequest('readonly', store => store.getAll());
}

function getItem(id) {
    return runRequest('readonly', store => store.get(id));
}

function deleteItem(id) {
    return runRequest('readwrite', store => store.delete(id));
}

async function migrateFromLocalStorage() {
    if (localStorage.getItem(LS_MIGRATED_FLAG) === 'true') return 0;

    const existing = await getAllItems();
    const legacy = loadFromLocalStorage(LS_LEGACY_SAVED_KEY);
    let moved = 0;

    if (existing.length === 0 && legacy.length > 0) {
        for (const item of legacy) {
            if (item && item.id) {
                await addItem(item);
                moved++;
            }
        }
        localStorage.removeItem(LS_LEGACY_SAVED_KEY);
        console.log(`Міграція: перенесено ${moved} рецепт(ів) з localStorage в IndexedDB`);
    }
    localStorage.setItem(LS_MIGRATED_FLAG, 'true');
    return moved;
}
