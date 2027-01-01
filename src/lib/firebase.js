import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  query,
  where,
  orderBy,
  onSnapshot,
} from 'firebase/firestore';

const envConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
  firestoreDatabaseId: import.meta.env.VITE_FIREBASE_DATABASE_ID || '(default)',
};

export const isFirebaseConfigured = Boolean(
  envConfig.apiKey &&
    envConfig.authDomain &&
    envConfig.projectId &&
    envConfig.appId &&
    !envConfig.apiKey.startsWith('your_')
);

let app = null;
let auth = null;
let db = null;

if (isFirebaseConfigured) {
  app = getApps().length ? getApps()[0] : initializeApp(envConfig);
  auth = getAuth(app);
  db =
    envConfig.firestoreDatabaseId && envConfig.firestoreDatabaseId !== '(default)'
      ? getFirestore(app, envConfig.firestoreDatabaseId)
      : getFirestore(app);
}

export { auth, db, onAuthStateChanged };

export const OperationType = {
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write',
};

export function handleFirestoreError(error, operationType, path) {
  const u = auth?.currentUser;
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: u?.uid || null,
      email: u?.email || null,
      emailVerified: u?.emailVerified ?? null,
      isAnonymous: u?.isAnonymous ?? null,
      tenantId: u?.tenantId || null,
      providerInfo:
        u?.providerData?.map((p) => ({
          providerId: p.providerId,
          email: p.email,
        })) || [],
    },
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function getStandaloneUrl() {
  const url = new URL(window.location.href);
  if (url.hostname === '127.0.0.1') {
    url.hostname = 'localhost';
  }
  return url.toString();
}

export function isEmbeddedFrame() {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export async function signInWithGoogle() {
  if (!isFirebaseConfigured || !auth) {
    const err = new Error('FIREBASE_NOT_CONFIGURED');
    err.code = 'app/firebase-not-configured';
    throw err;
  }

  // Firebase Auth pre-authorizes localhost, not 127.0.0.1
  const currentUrl = new URL(window.location.href);
  if (currentUrl.hostname === '127.0.0.1') {
    currentUrl.hostname = 'localhost';
    window.location.replace(currentUrl.toString());
    return null;
  }

  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  return cred.user;
}

export async function logoutUser() {
  if (auth) {
    await signOut(auth);
  }
}

// ---- Firestore CRUD helpers (owner-scoped) ----

export function subscribeAppointments(userId, onData, onError) {
  if (!db || !userId) return () => {};
  const q = query(
    collection(db, 'appointments'),
    where('ownerId', '==', userId),
    orderBy('createdAt', 'desc')
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    },
    (err) => {
      if (onError) onError(err);
      handleFirestoreError(err, OperationType.LIST, 'appointments');
    }
  );
}

export async function createAppointment(payload) {
  if (!db || !auth?.currentUser) {
    throw new Error('AUTH_REQUIRED');
  }
  const path = 'appointments';
  try {
    const docRef = await addDoc(collection(db, path), {
      ...payload,
      ownerId: auth.currentUser.uid,
      parentEmail: auth.currentUser.emailVerified ? (auth.currentUser.email || '') : '',
      status: 'confirmed',
      createdAt: new Date().toISOString(),
    });
    return docRef.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateAppointmentStatus(id, status) {
  if (!db || !auth?.currentUser) {
    throw new Error('AUTH_REQUIRED');
  }
  const path = `appointments/${id}`;
  try {
    await updateDoc(doc(db, 'appointments', id), { status });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export function subscribeChildren(userId, onData, onError) {
  if (!db || !userId) return () => {};
  const q = query(collection(db, 'children'), where('ownerId', '==', userId));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    },
    (err) => {
      if (onError) onError(err);
      handleFirestoreError(err, OperationType.LIST, 'children');
    }
  );
}

export async function addChildProfile(payload) {
  if (!db || !auth?.currentUser) {
    throw new Error('AUTH_REQUIRED');
  }
  const path = 'children';
  try {
    const docRef = await addDoc(collection(db, path), {
      ...payload,
      ownerId: auth.currentUser.uid,
      createdAt: new Date().toISOString(),
    });
    return docRef.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function removeChildProfile(id) {
  if (!db || !auth?.currentUser) {
    throw new Error('AUTH_REQUIRED');
  }
  const path = `children/${id}`;
  try {
    await deleteDoc(doc(db, 'children', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function saveAiMessage(payload) {
  if (!db || !auth?.currentUser) return null;
  const path = 'aiMessages';
  try {
    const ref = await addDoc(collection(db, path), {
      ...payload,
      ownerId: auth.currentUser.uid,
      createdAt: new Date().toISOString(),
    });
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function loadAiMessages(userId) {
  if (!db || !userId) return [];
  const path = 'aiMessages';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', userId),
      orderBy('createdAt', 'asc')
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function logCallSession(payload) {
  if (!db || !auth?.currentUser) return null;
  const path = 'callSessions';
  try {
    const ref = await addDoc(collection(db, path), {
      ...payload,
      ownerId: auth.currentUser.uid,
      createdAt: new Date().toISOString(),
    });
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}
