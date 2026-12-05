import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut as fbSignOut,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  doc,
  getDoc,
  setDoc,
  getDocFromServer,
  collection,
  onSnapshot,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

// Initialize Firebase App
const app = initializeApp(firebaseConfig);

// Initialize Firestore with long-polling fallback for iframe/proxy environments
if (typeof window !== 'undefined') {
  try {
    initializeFirestore(app, {
      experimentalForceLongPolling: true,
    }, firebaseConfig.firestoreDatabaseId);
  } catch {
    // If already initialized, ignore
  }
}

export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId); /* CRITICAL: The app will break without this line */
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

// Google Workspace Scopes configured via set_up_oauth
export const SCOPES = [
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/documents',
  'https://www.googleapis.com/auth/spreadsheets',
  'https://www.googleapis.com/auth/calendar.events',
  'https://www.googleapis.com/auth/tasks',
  'https://www.googleapis.com/auth/fitness.activity.read',
];

SCOPES.forEach((scope) => {
  googleProvider.addScope(scope);
});

const TOKEN_SESSION_KEY = 'synergy_google_access_token';

// In-memory access token cache with sessionStorage fallback for active session
let isSigningIn = false;
let cachedAccessToken: string | null = typeof window !== 'undefined' ? sessionStorage.getItem(TOKEN_SESSION_KEY) : null;

export const getAccessToken = async (): Promise<string | null> => {
  if (!cachedAccessToken && typeof window !== 'undefined') {
    cachedAccessToken = sessionStorage.getItem(TOKEN_SESSION_KEY);
  }
  return cachedAccessToken;
};

export const setCachedAccessToken = (token: string | null) => {
  cachedAccessToken = token;
  if (typeof window !== 'undefined') {
    if (token) {
      sessionStorage.setItem(TOKEN_SESSION_KEY, token);
    } else {
      sessionStorage.removeItem(TOKEN_SESSION_KEY);
    }
  }
};

export const initWorkspaceAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, async (user: User | null) => {
    if (user) {
      const token = await getAccessToken();
      if (token) {
        if (onAuthSuccess) onAuthSuccess(user, token);
      } else if (!isSigningIn) {
        setCachedAccessToken(null);
        if (onAuthFailure) onAuthFailure();
      }
    } else {
      setCachedAccessToken(null);
      if (onAuthFailure) onAuthFailure();
    }
  });
};

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: boolean | string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errMsg = error instanceof Error ? error.message : String(error);
  const errCode = (error as { code?: string })?.code;
  const isOfflineOrUnavailable =
    errCode === 'unavailable' ||
    errMsg.toLowerCase().includes('offline') ||
    errMsg.toLowerCase().includes('failed to get document') ||
    errMsg.toLowerCase().includes('unavailable') ||
    errMsg.toLowerCase().includes('could not reach cloud firestore');

  if (isOfflineOrUnavailable) {
    console.warn(`Firestore offline or network unavailable during ${operationType} on [${path}]:`, errMsg);
    return;
  }

  const errInfo: FirestoreErrorInfo = {
    error: errMsg,
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };

  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Test connection on boot per Firebase skill guidelines
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    const code = (error as { code?: string })?.code;
    if (
      (error instanceof Error && error.message.includes('the client is offline')) ||
      code === 'unavailable' ||
      msg.toLowerCase().includes('unavailable') ||
      code === 'permission-denied' ||
      msg.toLowerCase().includes('insufficient permissions')
    ) {
      console.warn('Firebase connection check: verified reachable or operating in offline fallback mode.');
    }
  }
}
testConnection();

export function getOwnerEmailLock(): string {
  const raw = (import.meta as any).env?.VITE_OWNER_EMAIL;
  return typeof raw === 'string' ? raw.trim().toLowerCase() : '';
}

export function isAuthorizedOwnerEmail(email?: string | null): boolean {
  const ownerEmail = getOwnerEmailLock();
  if (!ownerEmail) return true;
  return Boolean(email && email.trim().toLowerCase() === ownerEmail);
}

// Authentication helpers with Google Workspace Access Token extraction
export async function loginWithGoogle(): Promise<User> {
  try {
    isSigningIn = true;
    googleProvider.setCustomParameters({ prompt: 'consent select_account' });
    const result = await signInWithPopup(auth, googleProvider);
    const user = result.user;

    if (!isAuthorizedOwnerEmail(user.email)) {
      await fbSignOut(auth);
      setCachedAccessToken(null);
      const err: any = new Error(
        `Access denied for ${user.email || 'this account'}. This workspace is restricted to the configured owner account.`
      );
      err.code = 'auth/owner-email-mismatch';
      throw err;
    }

    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (credential?.accessToken) {
      setCachedAccessToken(credential.accessToken);
    }

    // Record user profile in Firestore
    const userDocRef = doc(db, 'users', user.uid);
    await setDoc(
      userDocRef,
      {
        userId: user.uid,
        email: user.email || '',
        displayName: user.displayName || 'Operator',
        photoURL: user.photoURL || '',
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
    return user;
  } catch (error: any) {
    if (error?.code === 'auth/popup-closed-by-user' || error?.code === 'auth/owner-email-mismatch') {
      console.warn(error.message || 'Sign-in interrupted.');
      throw error; // Re-throw to be caught by the UI
    }
    handleFirestoreError(error, OperationType.WRITE, 'users/login');
    throw error;
  } finally {
    isSigningIn = false;
  }
}

export async function googleSignInForWorkspace(): Promise<{ user: User; accessToken: string } | null> {
  try {
    isSigningIn = true;
    googleProvider.setCustomParameters({ prompt: 'consent select_account' });
    const result = await signInWithPopup(auth, googleProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Failed to obtain Google Workspace access token from sign-in.');
    }
    setCachedAccessToken(credential.accessToken);
    return { user: result.user, accessToken: credential.accessToken };
  } finally {
    isSigningIn = false;
  }
}

export async function logoutUser(): Promise<void> {
  await fbSignOut(auth);
  setCachedAccessToken(null);
}

// Cloud state sync helpers
export async function saveUserStateToCloud(userId: string, stateData: unknown): Promise<void> {
  const docPath = `users/${userId}/data/appState`;
  try {
    const docRef = doc(db, 'users', userId, 'data', 'appState');
    const stateJson = JSON.stringify(stateData);
    await setDoc(
      docRef,
      {
        userId,
        stateJson,
        updatedAt: new Date().toISOString(),
        appVersion: 'v12.0',
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

export async function fetchUserStateFromCloud(userId: string): Promise<string | null> {
  const docPath = `users/${userId}/data/appState`;
  try {
    const docRef = doc(db, 'users', userId, 'data', 'appState');
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      const data = snap.data();
      return (data.stateJson as string) || null;
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath);
    return null;
  }
}

export async function getFirebaseIdToken(): Promise<string | null> {
  if (!auth.currentUser) return null;
  try {
    return await auth.currentUser.getIdToken();
  } catch {
    return null;
  }
}

export interface WeeklySubmissionDoc {
  weekId: string;
  monthId: string;
  userId: string;
  status: 'draft' | 'ready' | 'sent';
  weeklyInputsSubmitted: boolean;
  weeklyAuditSubmitted: boolean;
  weeklyReflectionSubmitted: boolean;
  snapshotJson?: string;
  commentaryJson?: string;
  updatedAt: string;
  sentAt?: string;
}

export interface MonthlySubmissionDoc {
  monthId: string;
  userId: string;
  status: 'draft' | 'ready' | 'sent';
  monthlyWealthSubmitted: boolean;
  monthlyAuditSubmitted: boolean;
  monthlyReportSubmitted: boolean;
  snapshotJson?: string;
  commentaryJson?: string;
  updatedAt: string;
  sentAt?: string;
}

export async function saveWeeklySubmissionToCloud(
  userId: string,
  payload: WeeklySubmissionDoc
): Promise<void> {
  const docPath = `users/${userId}/weekly_submissions/${payload.weekId}`;
  try {
    const docRef = doc(db, 'users', userId, 'weekly_submissions', payload.weekId);
    const cleanPayload: Record<string, unknown> = {
      weekId: payload.weekId,
      monthId: payload.monthId,
      userId,
      status: payload.status,
      weeklyInputsSubmitted: Boolean(payload.weeklyInputsSubmitted),
      weeklyAuditSubmitted: Boolean(payload.weeklyAuditSubmitted),
      weeklyReflectionSubmitted: Boolean(payload.weeklyReflectionSubmitted),
      updatedAt: payload.updatedAt,
    };
    if (payload.snapshotJson !== undefined) {
      cleanPayload.snapshotJson = payload.snapshotJson.slice(0, 740000);
    }
    if (payload.commentaryJson !== undefined) {
      cleanPayload.commentaryJson = payload.commentaryJson.slice(0, 49000);
    }
    if (payload.sentAt !== undefined) {
      cleanPayload.sentAt = payload.sentAt;
    }
    await setDoc(docRef, cleanPayload, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

export async function fetchWeeklySubmissionFromCloud(
  userId: string,
  weekId: string
): Promise<WeeklySubmissionDoc | null> {
  const docPath = `users/${userId}/weekly_submissions/${weekId}`;
  try {
    const docRef = doc(db, 'users', userId, 'weekly_submissions', weekId);
    const snap = await getDoc(docRef);
    return snap.exists() ? (snap.data() as WeeklySubmissionDoc) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath);
    return null;
  }
}

export async function saveMonthlySubmissionToCloud(
  userId: string,
  payload: MonthlySubmissionDoc
): Promise<void> {
  const docPath = `users/${userId}/monthly_submissions/${payload.monthId}`;
  try {
    const docRef = doc(db, 'users', userId, 'monthly_submissions', payload.monthId);
    const cleanPayload: Record<string, unknown> = {
      monthId: payload.monthId,
      userId,
      status: payload.status,
      monthlyWealthSubmitted: Boolean(payload.monthlyWealthSubmitted),
      monthlyAuditSubmitted: Boolean(payload.monthlyAuditSubmitted),
      monthlyReportSubmitted: Boolean(payload.monthlyReportSubmitted),
      updatedAt: payload.updatedAt,
    };
    if (payload.snapshotJson !== undefined) {
      cleanPayload.snapshotJson = payload.snapshotJson.slice(0, 740000);
    }
    if (payload.commentaryJson !== undefined) {
      cleanPayload.commentaryJson = payload.commentaryJson.slice(0, 49000);
    }
    if (payload.sentAt !== undefined) {
      cleanPayload.sentAt = payload.sentAt;
    }
    await setDoc(docRef, cleanPayload, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

export async function fetchMonthlySubmissionFromCloud(
  userId: string,
  monthId: string
): Promise<MonthlySubmissionDoc | null> {
  const docPath = `users/${userId}/monthly_submissions/${monthId}`;
  try {
    const docRef = doc(db, 'users', userId, 'monthly_submissions', monthId);
    const snap = await getDoc(docRef);
    return snap.exists() ? (snap.data() as MonthlySubmissionDoc) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath);
    return null;
  }
}

