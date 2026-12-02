import {getApp, getApps, initializeApp} from 'firebase/app';
import {
  GoogleAuthProvider,
  getAuth,
  getRedirectResult,
  onAuthStateChanged,
  signInWithCredential,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import {getApiBaseUrl} from './apiConfig';
import {
  isNativeCapacitorRuntime,
  tryNativeCapacitorGoogleSignIn,
} from './nativeSpeechBridge';
import {
  exportAppBackup,
  getLocalProgressTimestamp,
  importAppBackup,
  touchLocalProgressTimestamp,
  type ViaVozBackupPayload,
} from './storage';

export const DRIVE_FOLDER_NAME = 'mivoz';
export const DRIVE_FILE_NAME = 'viavoz-progreso.json';

const SCOPES = ['https://www.googleapis.com/auth/drive.file'];

const firebaseApp =
  getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(firebaseApp);

const provider = new GoogleAuthProvider();
for (const scope of SCOPES) {
  provider.addScope(scope);
}
provider.setCustomParameters({
  prompt: 'select_account',
});

// Access token is kept strictly in JS memory per security guidelines.
let cachedAccessToken: string | null = null;
let isSigningIn = false;
let currentAuthUser: User | null = null;
const authListeners = new Set<
  (user: GoogleUserSummary | null, hasToken: boolean) => void
>();
let inFlightDriveSave: Promise<{
  folderId: string;
  fileId: string;
  modifiedTime?: string;
}> | null = null;

function notifyAuthListeners() {
  const summary = toGoogleUserSummary(currentAuthUser);
  const tokenOk = Boolean(cachedAccessToken && currentAuthUser);
  for (const listener of authListeners) {
    listener(summary, tokenOk);
  }
}

export interface GoogleUserSummary {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
}

export type DriveBackupFreshness =
  | 'drive-newer'
  | 'local-newer'
  | 'in-sync'
  | 'no-drive-backup';

export function toGoogleUserSummary(user: User | null): GoogleUserSummary | null {
  if (!user) return null;
  return {
    uid: user.uid,
    displayName: user.displayName || user.email || 'Usuario Google',
    email: user.email || '',
    photoURL: user.photoURL || '',
  };
}

export function initGoogleAuth(
  onUserChange: (user: GoogleUserSummary | null, hasToken: boolean) => void,
): () => void {
  let disposed = false;
  authListeners.add(onUserChange);

  // Recover OAuth credential when returning from signInWithRedirect (APK / mobile WebView)
  void getRedirectResult(auth)
    .then((result) => {
      if (disposed || !result) return;
      const credential = GoogleAuthProvider.credentialFromResult(result);
      if (credential?.accessToken) {
        currentAuthUser = result.user;
        cachedAccessToken = credential.accessToken;
        onUserChange(toGoogleUserSummary(result.user), true);
      }
    })
    .catch(() => {
      // Ignore silent redirect lookup failures
    });

  const unsub = onAuthStateChanged(auth, (user) => {
    if (disposed) return;
    currentAuthUser = user;
    if (user) {
      if (cachedAccessToken) {
        onUserChange(toGoogleUserSummary(user), true);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        onUserChange(toGoogleUserSummary(user), false);
      }
    } else {
      cachedAccessToken = null;
      onUserChange(null, false);
    }
  });

  return () => {
    disposed = true;
    authListeners.delete(onUserChange);
    unsub();
  };
}

export function getHostedAppUrlForOAuth(): string {
  return getApiBaseUrl();
}

export async function signInWithGoogleForDrive(): Promise<{
  user: GoogleUserSummary | null;
  hasDriveToken: boolean;
  redirected?: boolean;
}> {
  isSigningIn = true;
  try {
    // Inside Android APK: try native Capacitor GoogleAuth plugin first if present,
    // then fall back to redirect flow with helpful Android WebView error handling.
    if (isNativeCapacitorRuntime()) {
      const nativeCreds = await tryNativeCapacitorGoogleSignIn();
      if (nativeCreds?.idToken || nativeCreds?.accessToken) {
        const credential = GoogleAuthProvider.credential(
          nativeCreds.idToken ?? null,
          nativeCreds.accessToken ?? null,
        );
        const res = await signInWithCredential(auth, credential);
        if (nativeCreds.accessToken) {
          cachedAccessToken = nativeCreds.accessToken;
        }
        const summary = toGoogleUserSummary(res.user);
        if (summary && nativeCreds.accessToken) {
          return {user: summary, hasDriveToken: true};
        }
      }

      try {
        await signInWithRedirect(auth, provider);
        return {user: null, hasDriveToken: false, redirected: true};
      } catch (nativeErr: unknown) {
        const rawMsg =
          nativeErr instanceof Error ? nativeErr.message : String(nativeErr || '');
        if (
          rawMsg.includes('disallowed_useragent') ||
          rawMsg.includes('operation-not-supported')
        ) {
          throw new Error(
            'El navegador integrado de este Android bloqueó Google OAuth (disallowed_useragent). Abre ViaVoz en Chrome o configura la URL del servidor en APK / Offline.',
          );
        }
        throw nativeErr;
      }
    }

    try {
      const result = await signInWithPopup(auth, provider);
      const credential = GoogleAuthProvider.credentialFromResult(result);
      if (!credential?.accessToken) {
        throw new Error(
          'No se recibió el permiso de acceso a Google Drive. Intenta de nuevo y acepta el acceso.',
        );
      }
      cachedAccessToken = credential.accessToken;
      const summary = toGoogleUserSummary(result.user);
      if (!summary) {
        throw new Error('No se pudo leer el perfil de Google.');
      }
      return {
        user: summary,
        hasDriveToken: true,
      };
    } catch (popupErr: unknown) {
      const code =
        typeof popupErr === 'object' &&
        popupErr !== null &&
        'code' in popupErr
          ? String((popupErr as {code?: string}).code)
          : '';

      if (
        code === 'auth/popup-blocked' ||
        code === 'auth/operation-not-supported-in-this-environment'
      ) {
        await signInWithRedirect(auth, provider);
        return {user: null, hasDriveToken: false, redirected: true};
      }

      if (code === 'auth/unauthorized-domain') {
        throw new Error(
          'Este dominio no está autorizado aún en Firebase Auth. Si usas el APK, añade "localhost" en Dominios autorizados de Firebase.',
        );
      }

      throw popupErr;
    }
  } finally {
    isSigningIn = false;
  }
}

export function hasDriveAccessToken(): boolean {
  return Boolean(cachedAccessToken);
}

export async function signOutGoogle(): Promise<void> {
  cachedAccessToken = null;
  await signOut(auth);
}

interface DriveFileMeta {
  id: string;
  name: string;
  modifiedTime?: string;
}

export interface DriveFolderInspection {
  folderExists: boolean;
  folderId?: string;
  fileExists: boolean;
  fileId?: string;
  modifiedTime?: string;
}

export function compareDriveBackupFreshness(
  driveModifiedTime?: string,
): DriveBackupFreshness {
  if (!driveModifiedTime) return 'no-drive-backup';
  const driveMs = Date.parse(driveModifiedTime);
  if (!Number.isFinite(driveMs)) return 'no-drive-backup';

  const localMs = getLocalProgressTimestamp();
  const toleranceMs = 5_000;

  if (localMs === 0 || driveMs > localMs + toleranceMs) {
    return 'drive-newer';
  }
  if (localMs > driveMs + toleranceMs) {
    return 'local-newer';
  }
  return 'in-sync';
}

function getTokenOrThrow(): string {
  if (!cachedAccessToken) {
    throw new Error(
      'Tu sesión de Google Drive expiró o aún no autorizaste esta sesión. Vuelve a pulsar "Continuar con Google".',
    );
  }
  return cachedAccessToken;
}

async function driveJsonFetch<T>(
  url: string,
  init: RequestInit = {},
): Promise<T> {
  const token = getTokenOrThrow();
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(init.headers || {}),
    },
  });

  if (res.status === 401) {
    cachedAccessToken = null;
    notifyAuthListeners();
    throw new Error(
      'El permiso temporal de Google Drive caducó. Pulsa "Conectar con Google" para renovarlo.',
    );
  }

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(
      text
        ? `Error de Google Drive (${res.status}).`
        : 'No se pudo completar la operación en Google Drive.',
    );
  }

  return (await res.json()) as T;
}

async function findMivozFolder(): Promise<DriveFileMeta | null> {
  const q = encodeURIComponent(
    `name = '${DRIVE_FOLDER_NAME}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`,
  );
  const data = await driveJsonFetch<{files?: DriveFileMeta[]}>(
    `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name,modifiedTime)&orderBy=modifiedTime desc&pageSize=5&spaces=drive`,
  );
  return data.files?.[0] ?? null;
}

async function createMivozFolder(): Promise<DriveFileMeta> {
  return driveJsonFetch<DriveFileMeta>(
    'https://www.googleapis.com/drive/v3/files?fields=id,name,modifiedTime',
    {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        name: DRIVE_FOLDER_NAME,
        mimeType: 'application/vnd.google-apps.folder',
      }),
    },
  );
}

async function findProgressFile(
  folderId: string,
): Promise<DriveFileMeta | null> {
  const safeFolderId = folderId.replace(/[^a-zA-Z0-9_-]/g, '');
  const q = encodeURIComponent(
    `name = '${DRIVE_FILE_NAME}' and '${safeFolderId}' in parents and trashed = false`,
  );
  const data = await driveJsonFetch<{files?: DriveFileMeta[]}>(
    `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name,modifiedTime)&orderBy=modifiedTime desc&pageSize=5&spaces=drive`,
  );
  return data.files?.[0] ?? null;
}

export async function inspectDriveMivozBackup(): Promise<DriveFolderInspection> {
  const folder = await findMivozFolder();
  if (!folder) {
    return {folderExists: false, fileExists: false};
  }
  const file = await findProgressFile(folder.id);
  if (!file) {
    return {
      folderExists: true,
      folderId: folder.id,
      fileExists: false,
    };
  }
  return {
    folderExists: true,
    folderId: folder.id,
    fileExists: true,
    fileId: file.id,
    modifiedTime: file.modifiedTime,
  };
}

export async function saveProgressToDriveMivoz(): Promise<{
  folderId: string;
  fileId: string;
  modifiedTime?: string;
}> {
  if (inFlightDriveSave) {
    return inFlightDriveSave;
  }

  const runSave = async () => {
    const backup = await exportAppBackup();
    const payloadStr = JSON.stringify(backup, null, 2);

    let folder = await findMivozFolder();
    if (!folder) {
      folder = await createMivozFolder();
    }

    const existingFile = await findProgressFile(folder.id);

    if (existingFile) {
      const updated = await driveJsonFetch<DriveFileMeta>(
        `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(
          existingFile.id,
        )}?uploadType=media&fields=id,name,modifiedTime`,
        {
          method: 'PATCH',
          headers: {'Content-Type': 'application/json; charset=UTF-8'},
          body: payloadStr,
        },
      );
      const savedMs = Date.parse(updated.modifiedTime || '') || Date.now();
      touchLocalProgressTimestamp(savedMs);
      return {
        folderId: folder.id,
        fileId: updated.id,
        modifiedTime: updated.modifiedTime,
      };
    }

    const boundary = `viavoz_${Date.now().toString(36)}`;
    const metadataPart = JSON.stringify({
      name: DRIVE_FILE_NAME,
      parents: [folder.id],
      mimeType: 'application/json',
    });

    const multipartBody =
      `--${boundary}\r\n` +
      'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
      `${metadataPart}\r\n` +
      `--${boundary}\r\n` +
      'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
      `${payloadStr}\r\n` +
      `--${boundary}--`;

    const created = await driveJsonFetch<DriveFileMeta>(
      'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,modifiedTime',
      {
        method: 'POST',
        headers: {
          'Content-Type': `multipart/related; boundary=${boundary}`,
        },
        body: multipartBody,
      },
    );

    const createdMs = Date.parse(created.modifiedTime || '') || Date.now();
    touchLocalProgressTimestamp(createdMs);

    return {
      folderId: folder.id,
      fileId: created.id,
      modifiedTime: created.modifiedTime,
    };
  };

  inFlightDriveSave = runSave().finally(() => {
    inFlightDriveSave = null;
  });
  return inFlightDriveSave;
}

export async function restoreProgressFromDriveMivoz(): Promise<{
  payload: ViaVozBackupPayload;
  modifiedTime?: string;
}> {
  const token = getTokenOrThrow();
  const inspection = await inspectDriveMivozBackup();
  if (!inspection.fileExists || !inspection.fileId) {
    throw new Error(
      `No encontramos el archivo ${DRIVE_FILE_NAME} dentro de la carpeta "${DRIVE_FOLDER_NAME}" en este Google Drive.`,
    );
  }

  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
      inspection.fileId,
    )}?alt=media`,
    {
      headers: {Authorization: `Bearer ${token}`},
    },
  );

  if (res.status === 401) {
    cachedAccessToken = null;
    notifyAuthListeners();
    throw new Error(
      'El permiso temporal de Google Drive caducó. Pulsa "Conectar con Google" para renovarlo.',
    );
  }

  if (!res.ok) {
    throw new Error('No se pudo descargar tu respaldo desde Google Drive.');
  }

  const rawJson = await res.text();
  const restored = await importAppBackup(rawJson);
  const restoredMs = Date.parse(inspection.modifiedTime || '') || Date.now();
  touchLocalProgressTimestamp(restoredMs);
  return {
    payload: restored,
    modifiedTime: inspection.modifiedTime,
  };
}
