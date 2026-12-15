const DRAFT_STORAGE_KEY = 'clinsight_doctor_verification_draft';
const IDB_NAME = 'clinsight-doctor-verification';
const IDB_VERSION = 1;
const IDB_STORE = 'files';

export interface VerificationDraftTextFields {
  specialization: string;
  yearsOfExperience: string;
  hospitalName: string;
  address: string;
  city: string;
  state: string;
  nin: string;
  licenseExpiryDate: string;
}

export interface VerificationDraftFiles {
  passportPhoto: File | null;
  medicalDegree: File | null;
  mdcnLicense: File | null;
}

const DEFAULT_TEXT_FIELDS: VerificationDraftTextFields = {
  specialization: '',
  yearsOfExperience: '',
  hospitalName: '',
  address: '',
  city: '',
  state: '',
  nin: '',
  licenseExpiryDate: '',
};

const DEFAULT_FILES: VerificationDraftFiles = {
  passportPhoto: null,
  medicalDegree: null,
  mdcnLicense: null,
};

const FILE_KEYS: Array<keyof VerificationDraftFiles> = [
  'passportPhoto',
  'medicalDegree',
  'mdcnLicense',
];

export function loadVerificationDraft(): Partial<VerificationDraftTextFields> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return {};

    const result: Partial<VerificationDraftTextFields> = {};
    (Object.keys(DEFAULT_TEXT_FIELDS) as Array<keyof VerificationDraftTextFields>).forEach(
      (key) => {
        if (typeof parsed[key] === 'string') {
          result[key] = parsed[key];
        }
      },
    );
    return result;
  } catch {
    return {};
  }
}

export function saveVerificationDraft(textFields: Partial<VerificationDraftTextFields>): void {
  if (typeof window === 'undefined') return;
  try {
    const existing = loadVerificationDraft();
    const merged: Partial<VerificationDraftTextFields> = {
      ...existing,
      ...textFields,
    };
    window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(merged));
  } catch {
    // Ignore storage quota or serialization errors
  }
}

function openVerificationDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }

  return new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(IDB_NAME, IDB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function loadVerificationFiles(): Promise<VerificationDraftFiles> {
  const db = await openVerificationDb();
  if (!db) return { ...DEFAULT_FILES };

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const result: VerificationDraftFiles = { ...DEFAULT_FILES };

      FILE_KEYS.forEach((key) => {
        const req = store.get(key);
        req.onsuccess = () => {
          result[key] = req.result instanceof File ? req.result : null;
        };
      });

      tx.oncomplete = () => {
        db.close();
        resolve(result);
      };
      tx.onerror = () => {
        db.close();
        resolve({ ...DEFAULT_FILES });
      };
      tx.onabort = () => {
        db.close();
        resolve({ ...DEFAULT_FILES });
      };
    } catch {
      db.close();
      resolve({ ...DEFAULT_FILES });
    }
  });
}

export async function saveVerificationFiles(
  files: Partial<VerificationDraftFiles>,
): Promise<void> {
  const entries = FILE_KEYS.filter((key) => key in files);
  if (entries.length === 0) return;

  const db = await openVerificationDb();
  if (!db) return;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);

      entries.forEach((key) => {
        const file = files[key];
        if (file instanceof File) {
          store.put(file, key);
        } else {
          store.delete(key);
        }
      });

      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
      tx.onabort = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

export async function clearVerificationStorage(): Promise<void> {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }

  const db = await openVerificationDb();
  if (!db) return;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      store.clear();

      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
      tx.onabort = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}
