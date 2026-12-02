import {DEFAULT_EMERGENCY_CARD} from '../data/emergencyDefaults';
import type {
  AppSettings,
  EmergencyCardData,
  FlashcardProgress,
  TranslationResult,
  TutorProgressStore,
} from '../types';

const DB_NAME = 'viavoz-offline-db';
const DB_VERSION = 3;

const STORE_HISTORY = 'history';
const STORE_PROGRESS = 'progress';
const STORE_READINGS = 'completedReadings';
const STORE_SETTINGS = 'settings';
const STORE_TUTOR = 'tutorProgress';
const STORE_EMERGENCY = 'emergencyCard';

export const DEFAULT_TUTOR_PROGRESS: TutorProgressStore = {
  en: {
    language: 'en',
    xp: 0,
    completedStepIds: [],
    weakStepIds: [],
    bestScores: {},
    voicePractices: 0,
    highPrecisionCount: 0,
    reviewSchedule: {},
  },
  zh: {
    language: 'zh',
    xp: 0,
    completedStepIds: [],
    weakStepIds: [],
    bestScores: {},
    voicePractices: 0,
    highPrecisionCount: 0,
    reviewSchedule: {},
  },
  unlockedAchievements: [],
  offlinePractices: 0,
  streakDays: 0,
  lastPracticeDate: null,
  todayXp: 0,
  dailyGoalXp: 50,
  streakFreezes: 1,
  gems: 50,
  lastFrozenDate: null,
  completedStoryIds: [],
};

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB not supported'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_HISTORY)) {
        db.createObjectStore(STORE_HISTORY, {keyPath: 'id'});
      }
      if (!db.objectStoreNames.contains(STORE_PROGRESS)) {
        db.createObjectStore(STORE_PROGRESS, {keyPath: 'cardId'});
      }
      if (!db.objectStoreNames.contains(STORE_READINGS)) {
        db.createObjectStore(STORE_READINGS, {keyPath: 'id'});
      }
      if (!db.objectStoreNames.contains(STORE_SETTINGS)) {
        db.createObjectStore(STORE_SETTINGS, {keyPath: 'key'});
      }
      if (!db.objectStoreNames.contains(STORE_TUTOR)) {
        db.createObjectStore(STORE_TUTOR, {keyPath: 'key'});
      }
      if (!db.objectStoreNames.contains(STORE_EMERGENCY)) {
        db.createObjectStore(STORE_EMERGENCY, {keyPath: 'key'});
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

const LOCAL_MODIFIED_KEY = 'viavoz-last-local-change';

export function getLocalProgressTimestamp(): number {
  try {
    const raw = localStorage.getItem(LOCAL_MODIFIED_KEY);
    if (!raw) return 0;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : 0;
  } catch {
    return 0;
  }
}

export function touchLocalProgressTimestamp(ts: number = Date.now()): void {
  try {
    localStorage.setItem(LOCAL_MODIFIED_KEY, String(ts));
  } catch {
    // ignore
  }
}

export async function loadHistory(): Promise<TranslationResult[]> {
  try {
    const db = await openDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_HISTORY, 'readonly');
      const req = tx.objectStore(STORE_HISTORY).getAll();
      req.onsuccess = () => {
        const items = (req.result as TranslationResult[]) || [];
        items.sort((a, b) => b.createdAt - a.createdAt);
        resolve(items);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function saveTranslationItem(
  item: TranslationResult,
): Promise<void> {
  touchLocalProgressTimestamp();
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_HISTORY, 'readwrite');
      tx.objectStore(STORE_HISTORY).put(item);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Fallback silently if storage unavailable
  }
}

export async function deleteTranslationItem(id: string): Promise<void> {
  touchLocalProgressTimestamp();
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_HISTORY, 'readwrite');
      tx.objectStore(STORE_HISTORY).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}

export async function loadFlashcardProgress(): Promise<
  Record<string, FlashcardProgress>
> {
  try {
    const db = await openDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_PROGRESS, 'readonly');
      const req = tx.objectStore(STORE_PROGRESS).getAll();
      req.onsuccess = () => {
        const map: Record<string, FlashcardProgress> = {};
        for (const row of (req.result as FlashcardProgress[]) || []) {
          map[row.cardId] = row;
        }
        resolve(map);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return {};
  }
}

export async function saveFlashcardProgress(
  progress: FlashcardProgress,
): Promise<void> {
  touchLocalProgressTimestamp();
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_PROGRESS, 'readwrite');
      tx.objectStore(STORE_PROGRESS).put(progress);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}

export async function loadCompletedReadings(): Promise<string[]> {
  try {
    const db = await openDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_READINGS, 'readonly');
      const req = tx.objectStore(STORE_READINGS).getAll();
      req.onsuccess = () => {
        const rows = (req.result as Array<{id: string}>) || [];
        resolve(rows.map((r) => r.id));
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function toggleCompletedReading(
  id: string,
  completed: boolean,
): Promise<void> {
  touchLocalProgressTimestamp();
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_READINGS, 'readwrite');
      if (completed) {
        tx.objectStore(STORE_READINGS).put({id});
      } else {
        tx.objectStore(STORE_READINGS).delete(id);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}

const DEFAULT_SETTINGS: AppSettings = {
  forceOffline: false,
  slowSpeech: false,
  theme: 'dark',
  soundEffects: true,
  hapticsEnabled: true,
  largeText: false,
  autoDriveBackup: true,
};

export async function loadSettings(): Promise<AppSettings> {
  let themeFromLocal: AppSettings['theme'] = 'dark';
  try {
    const t = localStorage.getItem('viavoz-theme');
    if (t === 'light' || t === 'dark') themeFromLocal = t;
  } catch {
    // ignore
  }

  try {
    const db = await openDB();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_SETTINGS, 'readonly');
      const req = tx.objectStore(STORE_SETTINGS).get('app-settings');
      req.onsuccess = () => {
        const result = req.result as
          | {key: string; value: AppSettings}
          | undefined;
        resolve(
          result?.value
            ? {
                ...DEFAULT_SETTINGS,
                ...result.value,
                theme: result.value.theme || themeFromLocal,
              }
            : {...DEFAULT_SETTINGS, theme: themeFromLocal},
        );
      };
      req.onerror = () =>
        resolve({...DEFAULT_SETTINGS, theme: themeFromLocal});
    });
  } catch {
    return {...DEFAULT_SETTINGS, theme: themeFromLocal};
  }
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  try {
    localStorage.setItem('viavoz-theme', settings.theme);
  } catch {
    // ignore
  }
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_SETTINGS, 'readwrite');
      tx.objectStore(STORE_SETTINGS).put({
        key: 'app-settings',
        value: settings,
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}

export async function loadTutorProgress(): Promise<TutorProgressStore> {
  try {
    const db = await openDB();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_TUTOR, 'readonly');
      const req = tx.objectStore(STORE_TUTOR).get('tutor-progress');
      req.onsuccess = () => {
        const res = req.result as
          | {key: string; value: TutorProgressStore}
          | undefined;
        const todayKey = new Date().toISOString().slice(0, 10);
        resolve(
          res?.value
            ? {
                en: {
                  ...DEFAULT_TUTOR_PROGRESS.en,
                  ...res.value.en,
                  reviewSchedule: res.value.en?.reviewSchedule || {},
                },
                zh: {
                  ...DEFAULT_TUTOR_PROGRESS.zh,
                  ...res.value.zh,
                  reviewSchedule: res.value.zh?.reviewSchedule || {},
                },
                unlockedAchievements: res.value.unlockedAchievements || [],
                offlinePractices: res.value.offlinePractices || 0,
                streakDays: res.value.streakDays || 0,
                lastPracticeDate: res.value.lastPracticeDate || null,
                todayXp:
                  res.value.lastPracticeDate === todayKey
                    ? res.value.todayXp || 0
                    : 0,
                dailyGoalXp:
                  res.value.dailyGoalXp === 30 ||
                  res.value.dailyGoalXp === 50 ||
                  res.value.dailyGoalXp === 100
                    ? res.value.dailyGoalXp
                    : 50,
                streakFreezes:
                  typeof res.value.streakFreezes === 'number'
                    ? res.value.streakFreezes
                    : 1,
                gems: typeof res.value.gems === 'number' ? res.value.gems : 50,
                lastFrozenDate: res.value.lastFrozenDate || null,
                completedStoryIds: Array.isArray(res.value.completedStoryIds)
                  ? res.value.completedStoryIds
                  : [],
              }
            : DEFAULT_TUTOR_PROGRESS,
        );
      };
      req.onerror = () => resolve(DEFAULT_TUTOR_PROGRESS);
    });
  } catch {
    return DEFAULT_TUTOR_PROGRESS;
  }
}

export async function saveTutorProgress(
  store: TutorProgressStore,
): Promise<void> {
  touchLocalProgressTimestamp();
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_TUTOR, 'readwrite');
      tx.objectStore(STORE_TUTOR).put({key: 'tutor-progress', value: store});
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}

export async function loadEmergencyCard(): Promise<EmergencyCardData> {
  try {
    const db = await openDB();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_EMERGENCY, 'readonly');
      const req = tx.objectStore(STORE_EMERGENCY).get('emergency-card');
      req.onsuccess = () => {
        const res = req.result as
          | {key: string; value: EmergencyCardData}
          | undefined;
        resolve(
          res?.value
            ? {...DEFAULT_EMERGENCY_CARD, ...res.value}
            : DEFAULT_EMERGENCY_CARD,
        );
      };
      req.onerror = () => resolve(DEFAULT_EMERGENCY_CARD);
    });
  } catch {
    return DEFAULT_EMERGENCY_CARD;
  }
}

export async function saveEmergencyCard(
  data: EmergencyCardData,
): Promise<void> {
  touchLocalProgressTimestamp();
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_EMERGENCY, 'readwrite');
      tx.objectStore(STORE_EMERGENCY).put({key: 'emergency-card', value: data});
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}

export interface ViaVozBackupPayload {
  app: 'viavoz';
  version: number;
  exportedAt: string;
  history: TranslationResult[];
  completedReadings: string[];
  flashcardProgress: Record<string, FlashcardProgress>;
  tutorProgress: TutorProgressStore;
  settings: AppSettings;
  emergencyCard: EmergencyCardData;
}

export async function exportAppBackup(): Promise<ViaVozBackupPayload> {
  const [
    history,
    completedReadings,
    flashcardProgress,
    tutorProgress,
    settings,
    emergencyCard,
  ] = await Promise.all([
    loadHistory(),
    loadCompletedReadings(),
    loadFlashcardProgress(),
    loadTutorProgress(),
    loadSettings(),
    loadEmergencyCard(),
  ]);

  return {
    app: 'viavoz',
    version: 1,
    exportedAt: new Date().toISOString(),
    history,
    completedReadings,
    flashcardProgress,
    tutorProgress,
    settings,
    emergencyCard,
  };
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

export async function importAppBackup(
  rawJson: string,
): Promise<ViaVozBackupPayload> {
  if (rawJson.length > 2_000_000) {
    throw new Error('El archivo de respaldo supera el tamaño máximo permitido.');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error('El archivo no tiene formato JSON válido.');
  }

  if (!isPlainObject(parsed) || parsed.app !== 'viavoz') {
    throw new Error('Este archivo no corresponde a un respaldo válido de ViaVoz.');
  }

  const safeHistory: TranslationResult[] = Array.isArray(parsed.history)
    ? (parsed.history.slice(0, 100) as TranslationResult[]).filter(
        (x) => isPlainObject(x) && typeof x.id === 'string' && typeof x.sourceEs === 'string',
      )
    : [];

  const safeReadings: string[] = Array.isArray(parsed.completedReadings)
    ? parsed.completedReadings.filter((x): x is string => typeof x === 'string')
    : [];

  const safeFlashcards: Record<string, FlashcardProgress> = isPlainObject(
    parsed.flashcardProgress,
  )
    ? (parsed.flashcardProgress as Record<string, FlashcardProgress>)
    : {};

  const rawTutor = isPlainObject(parsed.tutorProgress)
    ? (parsed.tutorProgress as Partial<TutorProgressStore>)
    : {};
  const safeTutor: TutorProgressStore = {
    en: {
      ...DEFAULT_TUTOR_PROGRESS.en,
      ...(isPlainObject(rawTutor.en) ? rawTutor.en : {}),
    },
    zh: {
      ...DEFAULT_TUTOR_PROGRESS.zh,
      ...(isPlainObject(rawTutor.zh) ? rawTutor.zh : {}),
    },
    unlockedAchievements: Array.isArray(rawTutor.unlockedAchievements)
      ? rawTutor.unlockedAchievements.filter(
          (x): x is string => typeof x === 'string',
        )
      : [],
    offlinePractices:
      typeof rawTutor.offlinePractices === 'number'
        ? rawTutor.offlinePractices
        : 0,
    streakDays:
      typeof rawTutor.streakDays === 'number' ? rawTutor.streakDays : 0,
    lastPracticeDate:
      typeof rawTutor.lastPracticeDate === 'string'
        ? rawTutor.lastPracticeDate
        : null,
    todayXp: typeof rawTutor.todayXp === 'number' ? rawTutor.todayXp : 0,
    dailyGoalXp:
      rawTutor.dailyGoalXp === 30 ||
      rawTutor.dailyGoalXp === 50 ||
      rawTutor.dailyGoalXp === 100
        ? rawTutor.dailyGoalXp
        : 50,
    streakFreezes:
      typeof rawTutor.streakFreezes === 'number'
        ? Math.min(3, Math.max(0, rawTutor.streakFreezes))
        : 1,
    gems:
      typeof rawTutor.gems === 'number' ? Math.max(0, rawTutor.gems) : 50,
    lastFrozenDate:
      typeof rawTutor.lastFrozenDate === 'string'
        ? rawTutor.lastFrozenDate
        : null,
    completedStoryIds: Array.isArray(rawTutor.completedStoryIds)
      ? rawTutor.completedStoryIds.filter(
          (x): x is string => typeof x === 'string',
        )
      : [],
  };

  const rawSettings = isPlainObject(parsed.settings)
    ? (parsed.settings as Partial<AppSettings>)
    : {};
  const safeSettings: AppSettings = {
    ...DEFAULT_SETTINGS,
    forceOffline: Boolean(rawSettings.forceOffline),
    slowSpeech: Boolean(rawSettings.slowSpeech),
    theme: rawSettings.theme === 'light' ? 'light' : 'dark',
    soundEffects:
      typeof rawSettings.soundEffects === 'boolean'
        ? rawSettings.soundEffects
        : true,
    hapticsEnabled:
      typeof rawSettings.hapticsEnabled === 'boolean'
        ? rawSettings.hapticsEnabled
        : true,
    largeText: Boolean(rawSettings.largeText),
    autoDriveBackup:
      typeof rawSettings.autoDriveBackup === 'boolean'
        ? rawSettings.autoDriveBackup
        : true,
  };

  const rawEmergency = isPlainObject(parsed.emergencyCard)
    ? (parsed.emergencyCard as Partial<EmergencyCardData>)
    : {};
  const safeEmergency: EmergencyCardData = {
    travelerName:
      typeof rawEmergency.travelerName === 'string'
        ? rawEmergency.travelerName.slice(0, 120)
        : '',
    hotelName:
      typeof rawEmergency.hotelName === 'string'
        ? rawEmergency.hotelName.slice(0, 120)
        : '',
    hotelAddress:
      typeof rawEmergency.hotelAddress === 'string'
        ? rawEmergency.hotelAddress.slice(0, 240)
        : '',
    allergiesEs:
      typeof rawEmergency.allergiesEs === 'string'
        ? rawEmergency.allergiesEs.slice(0, 200)
        : DEFAULT_EMERGENCY_CARD.allergiesEs,
    bloodType:
      typeof rawEmergency.bloodType === 'string'
        ? rawEmergency.bloodType.slice(0, 16)
        : '',
    emergencyContact:
      typeof rawEmergency.emergencyContact === 'string'
        ? rawEmergency.emergencyContact.slice(0, 120)
        : '',
  };

  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(
      [
        STORE_HISTORY,
        STORE_READINGS,
        STORE_PROGRESS,
        STORE_TUTOR,
        STORE_SETTINGS,
        STORE_EMERGENCY,
      ],
      'readwrite',
    );
    const histStore = tx.objectStore(STORE_HISTORY);
    histStore.clear();
    for (const item of safeHistory) histStore.put(item);

    const readStore = tx.objectStore(STORE_READINGS);
    readStore.clear();
    for (const id of safeReadings) readStore.put({id});

    const progStore = tx.objectStore(STORE_PROGRESS);
    progStore.clear();
    for (const val of Object.values(safeFlashcards)) {
      if (isPlainObject(val) && typeof val.cardId === 'string') {
        progStore.put(val);
      }
    }

    tx.objectStore(STORE_TUTOR).put({
      key: 'tutor-progress',
      value: safeTutor,
    });
    tx.objectStore(STORE_SETTINGS).put({
      key: 'app-settings',
      value: safeSettings,
    });
    tx.objectStore(STORE_EMERGENCY).put({
      key: 'emergency-card',
      value: safeEmergency,
    });

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });

  try {
    localStorage.setItem('viavoz-theme', safeSettings.theme);
    const exportedMs =
      typeof parsed.exportedAt === 'string'
        ? Date.parse(parsed.exportedAt)
        : NaN;
    touchLocalProgressTimestamp(
      Number.isFinite(exportedMs) ? exportedMs : Date.now(),
    );
  } catch {
    // ignore
  }

  return {
    app: 'viavoz',
    version: 1,
    exportedAt: new Date().toISOString(),
    history: safeHistory,
    completedReadings: safeReadings,
    flashcardProgress: safeFlashcards,
    tutorProgress: safeTutor,
    settings: safeSettings,
    emergencyCard: safeEmergency,
  };
}
