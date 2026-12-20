import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

const LOCAL_DB_PATH = path.join(import.meta.dirname, 'firestore-local.json');

let firestoreInstance = null;
let dbMode = 'firestore_local_store';

function initFirebase() {
  const saPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH || process.env.GOOGLE_APPLICATION_CREDENTIALS;
  const saJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;

  try {
    if (saJson) {
      const parsed = JSON.parse(saJson);
      if (parsed.private_key) {
        parsed.private_key = parsed.private_key.replace(/\\n/g, '\n');
      }
      if (!getApps().length) {
        initializeApp({ credential: cert(parsed) });
      }
      firestoreInstance = getFirestore();
      dbMode = 'firebase_firestore_cloud';
      return;
    }
    if (saPath && fs.existsSync(saPath)) {
      const parsed = JSON.parse(fs.readFileSync(saPath, 'utf-8'));
      if (!getApps().length) {
        initializeApp({ credential: cert(parsed) });
      }
      firestoreInstance = getFirestore();
      dbMode = 'firebase_firestore_cloud';
      return;
    }
    if (process.env.FIRESTORE_EMULATOR_HOST && process.env.FIREBASE_PROJECT_ID) {
      if (!getApps().length) {
        initializeApp({ projectId: process.env.FIREBASE_PROJECT_ID });
      }
      firestoreInstance = getFirestore();
      dbMode = 'firebase_firestore_emulator';
    }
  } catch (err) {
    console.warn('[Firestore] Falling back to local Firestore store:', err.message);
  }
}

initFirebase();

// Persistent local Firestore-compatible store when cloud credentials are not configured
function loadLocalStore() {
  if (!fs.existsSync(LOCAL_DB_PATH)) {
    fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify({}), 'utf-8');
  }
  try {
    return JSON.parse(fs.readFileSync(LOCAL_DB_PATH, 'utf-8'));
  } catch {
    return {};
  }
}

function saveLocalStore(data) {
  fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(data, null, 2), 'utf-8');
}

class LocalDocSnapshot {
  constructor(id, data) {
    this.id = id;
    this._data = data;
    this.exists = data !== undefined && data !== null;
  }
  data() {
    return this._data ? { ...this._data } : undefined;
  }
}

class LocalQuerySnapshot {
  constructor(docs) {
    this.docs = docs;
    this.empty = docs.length === 0;
    this.size = docs.length;
  }
}

class LocalQuery {
  constructor(collectionName, filters = [], order = null, limitCount = null) {
    this.collectionName = collectionName;
    this.filters = filters;
    this.order = order;
    this.limitCount = limitCount;
  }

  where(field, op, value) {
    return new LocalQuery(this.collectionName, [...this.filters, { field, op, value }], this.order, this.limitCount);
  }

  orderBy(field, direction = 'asc') {
    return new LocalQuery(this.collectionName, this.filters, { field, direction }, this.limitCount);
  }

  limit(n) {
    return new LocalQuery(this.collectionName, this.filters, this.order, n);
  }

  async get() {
    const store = loadLocalStore();
    const col = store[this.collectionName] || {};
    let entries = Object.entries(col).map(([id, data]) => new LocalDocSnapshot(id, data));

    for (const f of this.filters) {
      entries = entries.filter((doc) => {
        const val = doc.data()[f.field];
        if (f.op === '==') return val === f.value;
        if (f.op === '!=') return val !== f.value;
        if (f.op === 'in') return Array.isArray(f.value) && f.value.includes(val);
        if (f.op === '>=') return val >= f.value;
        if (f.op === '<=') return val <= f.value;
        return true;
      });
    }

    if (this.order) {
      const { field, direction } = this.order;
      entries.sort((a, b) => {
        const av = a.data()[field] ?? '';
        const bv = b.data()[field] ?? '';
        if (av < bv) return direction === 'desc' ? 1 : -1;
        if (av > bv) return direction === 'desc' ? -1 : 1;
        return 0;
      });
    }

    if (this.limitCount !== null) {
      entries = entries.slice(0, this.limitCount);
    }

    return new LocalQuerySnapshot(entries);
  }
}

class LocalDocRef {
  constructor(collectionName, id) {
    this.collectionName = collectionName;
    this.id = id;
  }

  async get() {
    const store = loadLocalStore();
    const data = store[this.collectionName]?.[this.id];
    return new LocalDocSnapshot(this.id, data);
  }

  async set(data) {
    const store = loadLocalStore();
    if (!store[this.collectionName]) store[this.collectionName] = {};
    store[this.collectionName][this.id] = { ...data };
    saveLocalStore(store);
  }

  async update(partial) {
    const store = loadLocalStore();
    if (!store[this.collectionName]?.[this.id]) {
      throw new Error(`Document ${this.collectionName}/${this.id} not found`);
    }
    store[this.collectionName][this.id] = {
      ...store[this.collectionName][this.id],
      ...partial,
    };
    saveLocalStore(store);
  }
}

class LocalCollectionRef extends LocalQuery {
  constructor(collectionName) {
    super(collectionName);
  }

  doc(id = crypto.randomUUID()) {
    return new LocalDocRef(this.collectionName, String(id));
  }

  async add(data) {
    const id = crypto.randomUUID();
    const ref = this.doc(id);
    await ref.set(data);
    return ref;
  }
}

const localDb = {
  collection(name) {
    return new LocalCollectionRef(name);
  },
  batch() {
    const ops = [];
    return {
      set(docRef, data) {
        ops.push({ type: 'set', docRef, data });
      },
      update(docRef, data) {
        ops.push({ type: 'update', docRef, data });
      },
      async commit() {
        const store = loadLocalStore();
        for (const op of ops) {
          if (!store[op.docRef.collectionName]) store[op.docRef.collectionName] = {};
          if (op.type === 'set') {
            store[op.docRef.collectionName][op.docRef.id] = { ...op.data };
          } else {
            store[op.docRef.collectionName][op.docRef.id] = {
              ...(store[op.docRef.collectionName][op.docRef.id] || {}),
              ...op.data,
            };
          }
        }
        saveLocalStore(store);
      },
    };
  },
};

export const db = firestoreInstance || localDb;
export const getDbMode = () => dbMode;
