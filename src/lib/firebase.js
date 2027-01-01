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
  setDoc,
  getDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  query,
  where,
  orderBy,
  onSnapshot,
} from 'firebase/firestore';
import { isValidImageSrc } from './imageUpload.js';

const envConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
  firestoreDatabaseId: import.meta.env.VITE_FIREBASE_DATABASE_ID || '(default)',
};

export const SUPER_ADMIN_EMAILS = ['roydhilon@gmail.com'];

export function isSuperAdminUser(user) {
  if (!user || !user.email) return false;
  return Boolean(user.emailVerified && SUPER_ADMIN_EMAILS.includes(user.email.toLowerCase()));
}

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

export async function signInWithGoogle({ returnIdToken = false } = {}) {
  if (!isFirebaseConfigured || !auth) {
    const err = new Error('FIREBASE_NOT_CONFIGURED');
    err.code = 'app/firebase-not-configured';
    throw err;
  }

  const currentUrl = new URL(window.location.href);
  if (currentUrl.hostname === '127.0.0.1') {
    currentUrl.hostname = 'localhost';
    window.location.replace(currentUrl.toString());
    return null;
  }

  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  if (returnIdToken) {
    const oauthCred = GoogleAuthProvider.credentialFromResult(cred);
    return { user: cred.user, idToken: oauthCred?.idToken || '' };
  }
  return cred.user;
}

export async function signInWithGoogleIdToken(idToken) {
  if (!isFirebaseConfigured || !auth) {
    const err = new Error('FIREBASE_NOT_CONFIGURED');
    err.code = 'app/firebase-not-configured';
    throw err;
  }
  const { signInWithCredential } = await import('firebase/auth');
  const credential = GoogleAuthProvider.credential(idToken);
  const result = await signInWithCredential(auth, credential);
  return result.user;
}

export async function logoutUser() {
  if (auth) {
    await signOut(auth);
  }
}

// ---- User account tracking for analytics & roles ----

export async function syncUserAccount(user) {
  if (!db || !user) return;
  const ref = doc(db, 'users', user.uid);
  const now = new Date().toISOString();
  const isAdmin = isSuperAdminUser(user);

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      const currentRole = existing.data().role || 'parent';
      const nextRole = isAdmin ? 'super_admin' : currentRole;
      await updateDoc(ref, {
        displayName: (user.displayName || existing.data().displayName || '').slice(0, 120),
        email: user.emailVerified ? (user.email || '').slice(0, 160) : existing.data().email || '',
        photoURL: (user.photoURL || '').slice(0, 300),
        role: nextRole,
        lastActiveAt: now,
      });
    } else {
      await setDoc(ref, {
        uid: user.uid,
        displayName: (user.displayName || 'Dr. Jibo User').slice(0, 120),
        email: user.emailVerified ? (user.email || '').slice(0, 160) : '',
        photoURL: (user.photoURL || '').slice(0, 300),
        role: isAdmin ? 'super_admin' : 'parent',
        createdAt: now,
        lastActiveAt: now,
      });
    }
  } catch (err) {
    console.warn('Could not sync user profile:', err?.message || err);
  }
}

export async function promoteUserRole(uid, role) {
  if (!db || !auth?.currentUser) throw new Error('AUTH_REQUIRED');
  if (!['parent', 'doctor'].includes(role)) throw new Error('Invalid role');
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), { role });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// ---- Public CMS Site Content ----

export function subscribeSiteContent(onData) {
  if (!db) return () => {};
  const ref = doc(db, 'siteContent', 'home');
  return onSnapshot(
    ref,
    (snap) => {
      if (snap.exists()) {
        onData(snap.data());
      } else {
        onData(null);
      }
    },
    (err) => {
      console.warn('Site content fallback active:', err?.message || err);
    }
  );
}

export async function saveSiteContent(content) {
  if (!db || !auth?.currentUser) throw new Error('AUTH_REQUIRED');
  const path = 'siteContent/home';
  try {
    await setDoc(doc(db, 'siteContent', 'home'), {
      ...content,
      updatedAt: new Date().toISOString(),
      updatedBy: auth.currentUser.email || auth.currentUser.uid,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// ---- Public Doctors Directory + Super Admin CRUD ----

export function subscribeDoctors(onData) {
  if (!db) return () => {};
  return onSnapshot(
    collection(db, 'doctors'),
    (snap) => {
      onData(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    },
    (err) => {
      console.warn('Doctors catalog fallback active:', err?.message || err);
    }
  );
}

export async function upsertDoctor(doctor) {
  if (!db || !auth?.currentUser) throw new Error('AUTH_REQUIRED');
  const safeId = String(doctor.id || '')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  if (!safeId) throw new Error('Valid doctor ID is required.');

  const expNum = Number(doctor.experienceYears);
  const feeNum = Number(doctor.feeBdt);
  const ratingNum = Number(doctor.rating);
  const revNum = Number(doctor.reviewsCount);

  const safeSlots = Array.isArray(doctor.slots)
    ? doctor.slots.map((s) => String(s).trim().slice(0, 24)).filter(Boolean).slice(0, 10)
    : ['10:00 AM', '5:00 PM'];

  const safePhoto =
    doctor.photo && isValidImageSrc(doctor.photo)
      ? doctor.photo
      : '/images/doc-anika.jpg';

  const path = `doctors/${safeId}`;
  try {
    await setDoc(doc(db, 'doctors', safeId), {
      ...doctor,
      id: safeId,
      photo: safePhoto,
      slots: safeSlots.length ? safeSlots : ['10:00 AM', '5:00 PM'],
      experienceYears: Number.isFinite(expNum) && expNum >= 0 ? Math.min(80, expNum) : 0,
      feeBdt: Number.isFinite(feeNum) && feeNum >= 0 ? Math.min(1000000, feeNum) : 0,
      rating: Number.isFinite(ratingNum) && ratingNum >= 0 && ratingNum <= 5 ? ratingNum : 4.9,
      reviewsCount: Number.isFinite(revNum) && revNum >= 0 ? Math.min(1000000, revNum) : 0,
      availableToday: Boolean(doctor.availableToday),
      videoReady: Boolean(doctor.videoReady),
      createdAt: doctor.createdAt || new Date().toISOString(),
    });
    return safeId;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteDoctorRecord(doctorId) {
  if (!db || !auth?.currentUser) throw new Error('AUTH_REQUIRED');
  const path = `doctors/${doctorId}`;
  try {
    await deleteDoc(doc(db, 'doctors', doctorId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ---- Doctor Applications (separate doctor signup flow) ----

export async function submitDoctorApplication(payload) {
  if (!db || !auth?.currentUser) throw new Error('AUTH_REQUIRED');
  const path = `doctorApplications/${auth.currentUser.uid}`;
  const expNum = Number(payload.experienceYears);
  const feeNum = Number(payload.feeBdt);
  const safePhoto = payload.photo && isValidImageSrc(payload.photo) ? payload.photo : '';
  try {
    await setDoc(doc(db, 'doctorApplications', auth.currentUser.uid), {
      ...payload,
      photo: safePhoto,
      ownerId: auth.currentUser.uid,
      email: auth.currentUser.emailVerified ? (auth.currentUser.email || '').slice(0, 160) : '',
      languages: (payload.languages || []).map((l) => String(l).trim().slice(0, 40)).filter(Boolean).slice(0, 10),
      experienceYears: Number.isFinite(expNum) && expNum >= 0 ? Math.min(80, expNum) : 0,
      feeBdt: Number.isFinite(feeNum) && feeNum >= 0 ? Math.min(1000000, feeNum) : 0,
      status: 'pending',
      createdAt: new Date().toISOString(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function getMyDoctorApplication(userId) {
  if (!db || !userId) return null;
  try {
    const snap = await getDoc(doc(db, 'doctorApplications', userId));
    return snap.exists() ? { id: snap.id, ...snap.data() } : null;
  } catch {
    return null;
  }
}

export async function updateDoctorApplicationStatus(appId, status) {
  if (!db || !auth?.currentUser) throw new Error('AUTH_REQUIRED');
  const path = `doctorApplications/${appId}`;
  try {
    await updateDoc(doc(db, 'doctorApplications', appId), { status });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// ---- Super Admin Analytics Queries ----

export async function loadAdminSnapshot() {
  if (!db || !auth?.currentUser) return { users: [], appointments: [], applications: [] };
  const [usersSnap, apptsSnap, appsSnap] = await Promise.all([
    getDocs(collection(db, 'users')),
    getDocs(collection(db, 'appointments')),
    getDocs(collection(db, 'doctorApplications')),
  ]);
  return {
    users: usersSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
    appointments: apptsSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
    applications: appsSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
  };
}

// ---- Parent-owned Firestore CRUD helpers ----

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
  const safeDocPhoto =
    payload.doctorPhoto && /^\/images\/[a-zA-Z0-9_-]+([.][a-zA-Z0-9_-]+)*$/.test(payload.doctorPhoto)
      ? payload.doctorPhoto
      : '';
  try {
    const docRef = await addDoc(collection(db, path), {
      ...payload,
      doctorPhoto: safeDocPhoto,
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
