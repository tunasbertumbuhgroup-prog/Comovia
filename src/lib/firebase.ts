import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
  type Firestore,
  type FirestoreSettings,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

export const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

// Pass explicit firestoreDatabaseId (never rely on "(default)").
// Disable Fetch streaming (buffering proxies/CDNs break WebChannel chunked streams)
// and enable automatic long-polling detection for restricted networks.
const PROVISIONED_DB_ID = 'ai-studio-comoviaglobaltra-8417c66a-69a2-498d-9cff-bbfc9cdc0b27';
const configWithDb = firebaseConfig as typeof firebaseConfig & { firestoreDatabaseId?: string };
const targetDatabaseId = configWithDb.firestoreDatabaseId || PROVISIONED_DB_ID;

type ExtendedFirestoreSettings = FirestoreSettings & {
  useFetchStreams?: boolean;
};

function createFirestoreInstance(): Firestore {
  const settings: ExtendedFirestoreSettings = {
    experimentalAutoDetectLongPolling: true,
    useFetchStreams: false,
  };
  try {
    return initializeFirestore(app, settings, targetDatabaseId);
  } catch {
    return getFirestore(app, targetDatabaseId);
  }
}

export const db = createFirestoreInstance();
export const auth = getAuth(app);

export const FIREBASE_CONSTRAINTS = {
  idPattern: /^[a-zA-Z0-9_-]+$/,
  idMaxLength: 128,
  emailMaxLength: 254,
  displayNameMaxLength: 120,
  noteTitleMaxLength: 140,
  noteContentMaxLength: 4000,
  noteCategories: ['general', 'buyer', 'supplier', 'shipment'] as const,
} as const;

export type NoteCategory = (typeof FIREBASE_CONSTRAINTS.noteCategories)[number];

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
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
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

let connectionTested = false;

export async function testConnection(): Promise<void> {
  if (connectionTested || typeof window === 'undefined') return;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    window.addEventListener(
      'online',
      () => {
        void testConnection();
      },
      { once: true }
    );
    return;
  }
  connectionTested = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes('the client is offline')) {
      console.warn('Firestore connection check deferred while network reconnects:', msg);
    }
  }
}

function scheduleConnectionCheck() {
  const run = () => {
    void testConnection();
  };
  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(run, { timeout: 2500 });
  } else {
    window.setTimeout(run, 1200);
  }
}

if (typeof window !== 'undefined') {
  if (document.readyState === 'complete') {
    scheduleConnectionCheck();
  } else {
    window.addEventListener('load', scheduleConnectionCheck, { once: true });
  }
}
