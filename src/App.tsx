import {BookOpen, Cloud, Compass, Download, Languages, Loader2, Mic, Moon, Sun} from 'lucide-react';
import {useCallback, useEffect, useRef, useState} from 'react';
import {AppUpdateNotice} from './components/AppUpdateNotice';
import {GoogleDriveSyncModal} from './components/GoogleDriveSyncModal';
import {LearningView} from './components/LearningView';
import {OfflineBanner} from './components/OfflineBanner';
import {OfflineHubView} from './components/OfflineHubView';
import {PWAInstallButton} from './components/PWAInstallButton';
import {TranslatorView} from './components/TranslatorView';
import {DEFAULT_EMERGENCY_CARD} from './data/emergencyDefaults';
import {
  ACHIEVEMENTS,
  CHINESE_CURRICULUM,
  ENGLISH_CURRICULUM,
  computeNextReviewEntry,
  evaluateUnlockedAchievements,
} from './data/tutorCurriculum';
import {useAppUpdater} from './hooks/useAppUpdater';
import {useOnlineStatus} from './hooks/useOnlineStatus';
import {configureFeedback} from './services/feedbackService';
import {
  compareDriveBackupFreshness,
  initGoogleAuth,
  inspectDriveMivozBackup,
  saveProgressToDriveMivoz,
  type GoogleUserSummary,
} from './services/googleDriveSync';
import {
  checkLatestApkRelease,
  exitAndroidApp,
  getApkBuildInfo,
  isCapacitorNativeAndroid,
  listenAndroidBackButton,
  listenAppShortcutLinks,
  openExternalUrl,
  type ApkReleaseCheckResult,
  type AppShortcutTarget,
} from './services/nativeSpeechBridge';
import {stopSpeaking} from './services/speechService';
import {
  DEFAULT_TUTOR_PROGRESS,
  deleteTranslationItem,
  loadCompletedReadings,
  loadEmergencyCard,
  loadFlashcardProgress,
  loadHistory,
  loadSettings,
  loadTutorProgress,
  saveEmergencyCard,
  saveFlashcardProgress,
  saveSettings,
  saveTranslationItem,
  saveTutorProgress,
  toggleCompletedReading,
  type ViaVozBackupPayload,
} from './services/storage';
import type {
  AppSettings,
  AppTab,
  EmergencyCardData,
  FlashcardProgress,
  LearningLang,
  ThemeMode,
  TranslationResult,
  TutorProgressStore,
} from './types';

function applyStreakFreezeIfNeeded(store: TutorProgressStore): {
  updated: TutorProgressStore;
  changed: boolean;
} {
  const todayKey = new Date().toISOString().slice(0, 10);
  const yesterdayKey = new Date(Date.now() - 86_400_000)
    .toISOString()
    .slice(0, 10);
  const twoDaysAgoKey = new Date(Date.now() - 2 * 86_400_000)
    .toISOString()
    .slice(0, 10);

  if (
    store.streakDays > 0 &&
    store.lastPracticeDate === twoDaysAgoKey &&
    store.streakFreezes > 0 &&
    store.lastFrozenDate !== yesterdayKey
  ) {
    return {
      changed: true,
      updated: {
        ...store,
        streakFreezes: store.streakFreezes - 1,
        lastPracticeDate: yesterdayKey,
        lastFrozenDate: yesterdayKey,
      },
    };
  }
  if (
    store.streakDays > 0 &&
    store.lastPracticeDate &&
    store.lastPracticeDate !== todayKey &&
    store.lastPracticeDate !== yesterdayKey &&
    store.lastPracticeDate !== twoDaysAgoKey
  ) {
    return {
      changed: true,
      updated: {
        ...store,
        streakDays: 0,
      },
    };
  }
  return {updated: store, changed: false};
}

function readInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem('viavoz-theme');
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignore
  }
  return 'dark';
}

export default function App() {
  const isOnline = useOnlineStatus();
  const updater = useAppUpdater();
  const [activeTab, setActiveTab] = useState<AppTab>('translate');
  const [history, setHistory] = useState<TranslationResult[]>([]);
  const [completedReadings, setCompletedReadings] = useState<string[]>([]);
  const [flashcardProgress, setFlashcardProgress] = useState<
    Record<string, FlashcardProgress>
  >({});
  const [tutorStore, setTutorStore] = useState<TutorProgressStore>(
    DEFAULT_TUTOR_PROGRESS,
  );
  const [emergencyCard, setEmergencyCard] = useState<EmergencyCardData>(
    DEFAULT_EMERGENCY_CARD,
  );
  const [settings, setSettings] = useState<AppSettings>(() => ({
    forceOffline: false,
    slowSpeech: false,
    theme: readInitialTheme(),
    soundEffects: true,
    hapticsEnabled: true,
    largeText: false,
    autoDriveBackup: true,
  }));
  const [pendingShortcut, setPendingShortcut] =
    useState<AppShortcutTarget | null>(null);
  const [googleUser, setGoogleUser] = useState<GoogleUserSummary | null>(null);
  const [hasDriveToken, setHasDriveToken] = useState(false);
  const [showGoogleDriveModal, setShowGoogleDriveModal] = useState(false);
  const [driveNewerBannerTime, setDriveNewerBannerTime] = useState<
    string | null
  >(null);
  const [autoSyncVersion, setAutoSyncVersion] = useState(0);
  const lastSyncedVersionRef = useRef(0);
  const [autoSyncStatus, setAutoSyncStatus] = useState<
    'idle' | 'saving' | 'saved' | 'error'
  >('idle');
  const [lastAutoSyncTime, setLastAutoSyncTime] = useState<string | null>(null);
  const [apkUpdate, setApkUpdate] = useState<ApkReleaseCheckResult | null>(null);
  const lastApkCheckRef = useRef(0);

  const queueAutoDriveBackup = useCallback(() => {
    setAutoSyncVersion((v) => v + 1);
  }, []);

  useEffect(() => {
    if (!isOnline || settings.forceOffline) return;

    const buildInfo = getApkBuildInfo();
    const isInstalledApk =
      isCapacitorNativeAndroid() || buildInfo.buildNumber !== 'local';
    if (!isInstalledApk || !buildInfo.repoSlug) return;

    let cancelled = false;
    const CHECK_COOLDOWN_MS = 30 * 60 * 1000;

    const runApkCheck = (force: boolean) => {
      const now = Date.now();
      if (!force && now - lastApkCheckRef.current < CHECK_COOLDOWN_MS) return;
      lastApkCheckRef.current = now;

      void checkLatestApkRelease(buildInfo.repoSlug).then((res) => {
        if (cancelled || !res.found) return;
        const latestNum = Number(res.latestBuild);
        const currentNum = Number(buildInfo.buildNumber);
        const isNewer =
          Number.isFinite(latestNum) && latestNum > 0
            ? Number.isFinite(currentNum)
              ? latestNum > currentNum
              : true
            : Boolean(
                res.latestBuild && res.latestBuild !== buildInfo.buildNumber,
              );

        if (!isNewer) {
          setApkUpdate(null);
          return;
        }

        try {
          const dismissed = sessionStorage.getItem('viavoz-dismissed-apk-build');
          if (dismissed && dismissed === (res.latestBuild || res.releaseTitle)) {
            return;
          }
        } catch {
          // ignore storage restrictions
        }

        setApkUpdate(res);
      });
    };

    runApkCheck(true);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        runApkCheck(false);
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [isOnline, settings.forceOffline]);

  useEffect(() => {
    return initGoogleAuth((u, tokenOk) => {
      setGoogleUser(u);
      setHasDriveToken(tokenOk);
    });
  }, []);

  useEffect(() => {
    if (!googleUser || !hasDriveToken || !isOnline) {
      setDriveNewerBannerTime(null);
      return;
    }
    let cancelled = false;
    void inspectDriveMivozBackup()
      .then((info) => {
        if (cancelled) return;
        if (
          info.fileExists &&
          compareDriveBackupFreshness(info.modifiedTime) === 'drive-newer'
        ) {
          setDriveNewerBannerTime(info.modifiedTime || 'reciente');
        } else {
          setDriveNewerBannerTime(null);
        }
      })
      .catch(() => {
        // silent background check
      });
    return () => {
      cancelled = true;
    };
  }, [googleUser, hasDriveToken, isOnline]);

  useEffect(() => {
    if (
      !settings.autoDriveBackup ||
      !googleUser ||
      !hasDriveToken ||
      !isOnline ||
      Boolean(driveNewerBannerTime) ||
      autoSyncVersion <= lastSyncedVersionRef.current
    ) {
      return;
    }

    let cancelled = false;
    const targetVersion = autoSyncVersion;
    const timer = window.setTimeout(() => {
      setAutoSyncStatus('saving');
      void saveProgressToDriveMivoz()
        .then((saved) => {
          if (cancelled) return;
          lastSyncedVersionRef.current = targetVersion;
          setAutoSyncStatus('saved');
          setLastAutoSyncTime(saved.modifiedTime || new Date().toISOString());
        })
        .catch(() => {
          if (cancelled) return;
          setAutoSyncStatus('error');
        });
    }, 2500);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [
    autoSyncVersion,
    settings.autoDriveBackup,
    googleUser,
    hasDriveToken,
    isOnline,
    driveNewerBannerTime,
  ]);

  useEffect(() => {
    return listenAppShortcutLinks((target) => {
      stopSpeaking();
      setActiveTab('translate');
      setPendingShortcut(target);
    });
  }, []);

  useEffect(() => {
    return listenAndroidBackButton(() => {
      if (showGoogleDriveModal) {
        setShowGoogleDriveModal(false);
        return;
      }

      const evt = new CustomEvent('viavoz:android-back', {cancelable: true});
      const notHandledByModal = window.dispatchEvent(evt);
      if (!notHandledByModal) return;

      if (activeTab !== 'translate') {
        stopSpeaking();
        setActiveTab('translate');
        return;
      }

      exitAndroidApp();
    });
  }, [activeTab, showGoogleDriveModal]);

  useEffect(() => {
    void Promise.all([
      loadHistory(),
      loadCompletedReadings(),
      loadFlashcardProgress(),
      loadSettings(),
      loadTutorProgress(),
      loadEmergencyCard(),
    ]).then(
      ([
        hist,
        readings,
        progress,
        savedSettings,
        savedTutor,
        savedEmergency,
      ]) => {
        setHistory(hist);
        setCompletedReadings(readings);
        setFlashcardProgress(progress);
        setSettings(savedSettings);
        const checked = applyStreakFreezeIfNeeded(savedTutor);
        setTutorStore(checked.updated);
        if (checked.changed) {
          void saveTutorProgress(checked.updated);
        }
        setEmergencyCard(savedEmergency);
      },
    );
  }, []);

  useEffect(() => {
    const isDark = settings.theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isDark ? '#0B1120' : '#1D4ED8');
    }
  }, [settings.theme]);

  useEffect(() => {
    document.documentElement.classList.toggle(
      'viavoz-large-text',
      Boolean(settings.largeText),
    );
  }, [settings.largeText]);

  useEffect(() => {
    configureFeedback({
      soundEffects: settings.soundEffects,
      hapticsEnabled: settings.hapticsEnabled,
    });
  }, [settings.soundEffects, settings.hapticsEnabled]);

  const handleTabChange = (tab: AppTab) => {
    stopSpeaking();
    setActiveTab(tab);
  };

  const handleSaveTranslation = useCallback((item: TranslationResult) => {
    setHistory((prev) => {
      const next = [item, ...prev.filter((x) => x.id !== item.id)].slice(
        0,
        50,
      );
      return next;
    });
    void saveTranslationItem(item);
  }, []);

  const handleToggleFavorite = useCallback(
    (id: string) => {
      setHistory((prev) =>
        prev.map((item) => {
          if (item.id !== id) return item;
          const updated = {...item, isFavorite: !item.isFavorite};
          void saveTranslationItem(updated);
          return updated;
        }),
      );
      queueAutoDriveBackup();
    },
    [queueAutoDriveBackup],
  );

  const handleDeleteHistory = useCallback((id: string) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
    void deleteTranslationItem(id);
  }, []);

  const handleSaveEmergencyCard = useCallback(
    (next: EmergencyCardData) => {
      setEmergencyCard(next);
      void saveEmergencyCard(next);
      queueAutoDriveBackup();
    },
    [queueAutoDriveBackup],
  );

  const handleToggleReadingComplete = useCallback(
    (id: string) => {
      setCompletedReadings((prev) => {
        const exists = prev.includes(id);
        const next = exists ? prev.filter((x) => x !== id) : [...prev, id];
        void toggleCompletedReading(id, !exists);
        return next;
      });
      queueAutoDriveBackup();
    },
    [queueAutoDriveBackup],
  );

  const handleUpdateFlashcardProgress = useCallback(
    (progress: FlashcardProgress) => {
      setFlashcardProgress((prev) => ({
        ...prev,
        [progress.cardId]: progress,
      }));
      void saveFlashcardProgress(progress);
      queueAutoDriveBackup();
    },
    [queueAutoDriveBackup],
  );

  const handleToggleForceOffline = useCallback(() => {
    setSettings((prev) => {
      const next = {...prev, forceOffline: !prev.forceOffline};
      void saveSettings(next);
      return next;
    });
  }, []);

  const handleToggleSlowSpeech = useCallback(() => {
    setSettings((prev) => {
      const next = {...prev, slowSpeech: !prev.slowSpeech};
      void saveSettings(next);
      return next;
    });
  }, []);

  const handleToggleTheme = useCallback(() => {
    setSettings((prev) => {
      const next: AppSettings = {
        ...prev,
        theme: prev.theme === 'dark' ? 'light' : 'dark',
      };
      void saveSettings(next);
      return next;
    });
  }, []);

  const handleToggleSoundEffects = useCallback(() => {
    setSettings((prev) => {
      const next = {...prev, soundEffects: !prev.soundEffects};
      void saveSettings(next);
      return next;
    });
  }, []);

  const handleToggleHaptics = useCallback(() => {
    setSettings((prev) => {
      const next = {...prev, hapticsEnabled: !prev.hapticsEnabled};
      void saveSettings(next);
      return next;
    });
  }, []);

  const handleToggleLargeText = useCallback(() => {
    setSettings((prev) => {
      const next = {...prev, largeText: !prev.largeText};
      void saveSettings(next);
      return next;
    });
  }, []);

  const handleToggleAutoDriveBackup = useCallback(() => {
    setSettings((prev) => {
      const next = {...prev, autoDriveBackup: !prev.autoDriveBackup};
      void saveSettings(next);
      return next;
    });
  }, []);

  const handleBackupRestored = useCallback(
    (payload: ViaVozBackupPayload) => {
      lastSyncedVersionRef.current = autoSyncVersion;
      setHistory(payload.history);
      setCompletedReadings(payload.completedReadings);
      setFlashcardProgress(payload.flashcardProgress);
      const checked = applyStreakFreezeIfNeeded(payload.tutorProgress);
      setTutorStore(checked.updated);
      setSettings(payload.settings);
      setEmergencyCard(payload.emergencyCard);
    },
    [autoSyncVersion],
  );

  const handleRecordStepAttempt = useCallback(
    (params: {
      language: LearningLang;
      stepId: string;
      score: number;
      passed: boolean;
      xpEarned: number;
      isVoice: boolean;
      isOffline: boolean;
    }) => {
      setTutorStore((prev) => {
        const langProg = prev[params.language];
        const prevBest = langProg.bestScores[params.stepId] ?? 0;
        const nextBest = Math.max(prevBest, params.score);

        const nextCompleted = params.passed
          ? Array.from(new Set([...langProg.completedStepIds, params.stepId]))
          : langProg.completedStepIds;

        const nextWeak = params.passed
          ? langProg.weakStepIds.filter((id) => id !== params.stepId)
          : Array.from(new Set([...langProg.weakStepIds, params.stepId]));

        const prevSchedule = langProg.reviewSchedule || {};
        const nextSchedule = {
          ...prevSchedule,
          [params.stepId]: computeNextReviewEntry(
            prevSchedule[params.stepId],
            params.passed,
          ),
        };

        const draft: TutorProgressStore = {
          ...prev,
          [params.language]: {
            ...langProg,
            xp: langProg.xp + params.xpEarned,
            completedStepIds: nextCompleted,
            weakStepIds: nextWeak,
            bestScores: {
              ...langProg.bestScores,
              [params.stepId]: nextBest,
            },
            voicePractices:
              langProg.voicePractices + (params.isVoice ? 1 : 0),
            highPrecisionCount:
              langProg.highPrecisionCount +
              (params.isVoice && params.score >= 85 ? 1 : 0),
            reviewSchedule: nextSchedule,
          },
          offlinePractices: prev.offlinePractices + (params.isOffline ? 1 : 0),
        };

        const unlockedIds = evaluateUnlockedAchievements(draft);
        const newlyUnlocked = unlockedIds.filter(
          (id) => !prev.unlockedAchievements.includes(id),
        );
        const achievementBonusXp = newlyUnlocked.reduce((acc, id) => {
          const def = ACHIEVEMENTS.find((a) => a.id === id);
          return acc + (def?.xpBonus || 0);
        }, 0);

        const todayKey = new Date().toISOString().slice(0, 10);
        const yesterday = new Date(Date.now() - 86_400_000)
          .toISOString()
          .slice(0, 10);

        let nextStreak = prev.streakDays || 0;
        if (prev.lastPracticeDate !== todayKey) {
          nextStreak =
            prev.lastPracticeDate === yesterday ? nextStreak + 1 : 1;
        }
        const prevTodayXp =
          prev.lastPracticeDate === todayKey ? prev.todayXp || 0 : 0;

        const finalized: TutorProgressStore = {
          ...draft,
          [params.language]: {
            ...draft[params.language],
            xp: draft[params.language].xp + achievementBonusXp,
          },
          unlockedAchievements: unlockedIds,
          streakDays: nextStreak,
          lastPracticeDate: todayKey,
          todayXp: prevTodayXp + params.xpEarned + achievementBonusXp,
        };

        void saveTutorProgress(finalized);
        return finalized;
      });
      queueAutoDriveBackup();
    },
    [queueAutoDriveBackup],
  );

  const handleLessonComplete = useCallback(
    (_summary: {
      language: LearningLang;
      totalXpEarned: number;
      accuracyPct: number;
    }) => {
      setTutorStore((prev) => {
        const todayKey = new Date().toISOString().slice(0, 10);
        const yesterday = new Date(Date.now() - 86_400_000)
          .toISOString()
          .slice(0, 10);
        let nextStreak = prev.streakDays || 0;
        if (prev.lastPracticeDate !== todayKey) {
          nextStreak =
            prev.lastPracticeDate === yesterday ? nextStreak + 1 : 1;
        }
        const finalized: TutorProgressStore = {
          ...prev,
          streakDays: Math.max(1, nextStreak),
          lastPracticeDate: todayKey,
          gems: (prev.gems || 0) + 10,
        };
        void saveTutorProgress(finalized);
        return finalized;
      });
      queueAutoDriveBackup();
    },
    [queueAutoDriveBackup],
  );

  const handleAwardRoleplayXp = useCallback(
    (language: LearningLang, xp: number) => {
      setTutorStore((prev) => {
        const todayKey = new Date().toISOString().slice(0, 10);
        const yesterday = new Date(Date.now() - 86_400_000)
          .toISOString()
          .slice(0, 10);
        let nextStreak = prev.streakDays || 0;
        if (prev.lastPracticeDate !== todayKey) {
          nextStreak =
            prev.lastPracticeDate === yesterday ? nextStreak + 1 : 1;
        }
        const prevTodayXp =
          prev.lastPracticeDate === todayKey ? prev.todayXp || 0 : 0;

        const finalized: TutorProgressStore = {
          ...prev,
          [language]: {
            ...prev[language],
            xp: prev[language].xp + xp,
          },
          streakDays: Math.max(1, nextStreak),
          lastPracticeDate: todayKey,
          todayXp: prevTodayXp + xp,
          gems: (prev.gems || 0) + 10,
        };
        void saveTutorProgress(finalized);
        return finalized;
      });
      queueAutoDriveBackup();
    },
    [queueAutoDriveBackup],
  );

  const handleChangeDailyGoal = useCallback(
    (dailyGoalXp: 30 | 50 | 100) => {
      setTutorStore((prev) => {
        const finalized: TutorProgressStore = {...prev, dailyGoalXp};
        void saveTutorProgress(finalized);
        return finalized;
      });
      queueAutoDriveBackup();
    },
    [queueAutoDriveBackup],
  );

  const handleBuyStreakFreeze = useCallback(() => {
    setTutorStore((prev) => {
      if ((prev.gems || 0) < 50 || (prev.streakFreezes || 0) >= 3) {
        return prev;
      }
      const finalized: TutorProgressStore = {
        ...prev,
        gems: prev.gems - 50,
        streakFreezes: prev.streakFreezes + 1,
      };
      void saveTutorProgress(finalized);
      return finalized;
    });
    queueAutoDriveBackup();
  }, [queueAutoDriveBackup]);

  const handleCompleteStory = useCallback(
    (storyId: string, language: LearningLang, xp: number) => {
      setTutorStore((prev) => {
        const todayKey = new Date().toISOString().slice(0, 10);
        const yesterday = new Date(Date.now() - 86_400_000)
          .toISOString()
          .slice(0, 10);
        let nextStreak = prev.streakDays || 0;
        if (prev.lastPracticeDate !== todayKey) {
          nextStreak =
            prev.lastPracticeDate === yesterday ? nextStreak + 1 : 1;
        }
        const prevTodayXp =
          prev.lastPracticeDate === todayKey ? prev.todayXp || 0 : 0;
        const nextStories = Array.from(
          new Set([...(prev.completedStoryIds || []), storyId]),
        );

        const finalized: TutorProgressStore = {
          ...prev,
          [language]: {
            ...prev[language],
            xp: prev[language].xp + xp,
          },
          streakDays: Math.max(1, nextStreak),
          lastPracticeDate: todayKey,
          todayXp: prevTodayXp + xp,
          gems: (prev.gems || 0) + 15,
          completedStoryIds: nextStories,
        };
        void saveTutorProgress(finalized);
        return finalized;
      });
      queueAutoDriveBackup();
    },
    [queueAutoDriveBackup],
  );

  const handleAwardShadowingXp = useCallback(
    (language: LearningLang, xp: number) => {
      setTutorStore((prev) => {
        const todayKey = new Date().toISOString().slice(0, 10);
        const yesterday = new Date(Date.now() - 86_400_000)
          .toISOString()
          .slice(0, 10);
        let nextStreak = prev.streakDays || 0;
        if (prev.lastPracticeDate !== todayKey) {
          nextStreak =
            prev.lastPracticeDate === yesterday ? nextStreak + 1 : 1;
        }
        const prevTodayXp =
          prev.lastPracticeDate === todayKey ? prev.todayXp || 0 : 0;

        const finalized: TutorProgressStore = {
          ...prev,
          [language]: {
            ...prev[language],
            xp: prev[language].xp + xp,
            voicePractices: prev[language].voicePractices + 1,
          },
          streakDays: Math.max(1, nextStreak),
          lastPracticeDate: todayKey,
          todayXp: prevTodayXp + xp,
          gems: (prev.gems || 0) + 5,
        };
        void saveTutorProgress(finalized);
        return finalized;
      });
      queueAutoDriveBackup();
    },
    [queueAutoDriveBackup],
  );

  const handleApplyPlacementLevel = useCallback(
    (language: LearningLang, targetUnit: number) => {
      const curriculum =
        language === 'zh' ? CHINESE_CURRICULUM : ENGLISH_CURRICULUM;
      const stepIdsToUnlock = curriculum
        .filter((u) => u.level < targetUnit)
        .flatMap((u) => u.steps.map((s) => s.id));

      setTutorStore((prev) => {
        const langProg = prev[language];
        const mergedCompleted = Array.from(
          new Set([...langProg.completedStepIds, ...stepIdsToUnlock]),
        );
        const bonusXp = 40;
        const draft: TutorProgressStore = {
          ...prev,
          [language]: {
            ...langProg,
            xp: langProg.xp + bonusXp,
            completedStepIds: mergedCompleted,
          },
        };
        const unlockedIds = evaluateUnlockedAchievements(draft);
        const finalized: TutorProgressStore = {
          ...draft,
          unlockedAchievements: unlockedIds,
        };
        void saveTutorProgress(finalized);
        return finalized;
      });
      queueAutoDriveBackup();
    },
    [queueAutoDriveBackup],
  );

  const navItems: Array<{id: AppTab; label: string; mobileLabel: string}> = [
    {id: 'translate', label: 'Traductor', mobileLabel: 'Traducir'},
    {id: 'learn-en', label: 'Aprender Inglés', mobileLabel: 'Inglés'},
    {id: 'learn-zh', label: 'Aprender Chino', mobileLabel: 'Chino'},
    {id: 'offline', label: 'APK y Offline', mobileLabel: 'APK'},
  ];

  const isDark = settings.theme === 'dark';

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-[#0F172A] dark:bg-[#0B1120] dark:text-slate-100 transition-colors">
      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 h-14 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-950/90 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-8 px-4 sm:px-6">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => handleTabChange('translate')}
            className="font-display text-lg font-extrabold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0"
          >
            ViaVoz
          </button>

          {/* Zone 2: Desktop Single-Line Navigation */}
          <nav
            className="hidden md:flex items-center gap-6 text-sm font-medium"
            aria-label="Navegación principal"
          >
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleTabChange(item.id)}
                  className={`relative py-4 transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'font-semibold text-slate-900 dark:text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className={`absolute inset-x-0 bottom-0 h-0.5 ${
                        item.id === 'learn-zh'
                          ? 'bg-[#B91C1C]'
                          : 'bg-[#1D4ED8]'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center shrink-0">
            <PWAInstallButton
              onOpenOfflineHub={() => handleTabChange('offline')}
            />
          </div>
        </div>
      </header>

      {/* Main Content Workspace */}
      <main className="mx-auto w-full max-w-6xl px-4 py-4 pb-24 sm:px-6 md:pb-10">
        {/* Compact Workspace Appearance & Progress Bar */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2.5">
          <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            <span>Racha {tutorStore.streakDays}d</span>
            <span aria-hidden="true"> · </span>
            <span>{tutorStore.en.xp + tutorStore.zh.xp} XP totales</span>
            <span aria-hidden="true"> · </span>
            <span>
              {tutorStore.unlockedAchievements.length}/{ACHIEVEMENTS.length}{' '}
              logros
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowGoogleDriveModal(true)}
              className={`min-h-[40px] inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                googleUser && hasDriveToken
                  ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {autoSyncStatus === 'saving' ? (
                <Loader2
                  className="h-4 w-4 animate-spin text-[#1D4ED8] dark:text-blue-400"
                  aria-hidden="true"
                />
              ) : googleUser?.photoURL ? (
                <img
                  src={googleUser.photoURL}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="h-4 w-4 rounded-full"
                />
              ) : (
                <Cloud
                  className={`h-4 w-4 ${
                    googleUser && hasDriveToken
                      ? 'text-[#047857] dark:text-emerald-400'
                      : 'text-[#1D4ED8] dark:text-blue-400'
                  }`}
                  aria-hidden="true"
                />
              )}
              {autoSyncStatus === 'saving'
                ? 'Guardando en mivoz...'
                : googleUser
                  ? `${googleUser.displayName.split(' ')[0]} · Drive`
                  : 'Google Drive (mivoz)'}
            </button>

            <button
              type="button"
              onClick={handleToggleTheme}
              aria-pressed={isDark}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              {isDark ? (
                <>
                  <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
                  Modo Día
                </>
              ) : (
                <>
                  <Moon className="h-4 w-4 text-slate-600" aria-hidden="true" />
                  Modo Noche
                </>
              )}
            </button>
          </div>
        </div>

        <AppUpdateNotice
          status={updater.status}
          onApplyUpdate={updater.applyUpdate}
        />
        {apkUpdate && (
          <div className="mb-4 rounded-2xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50/95 dark:bg-emerald-950/50 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs sm:text-sm text-emerald-950 dark:text-emerald-100">
              <Download className="h-4 w-4 mt-0.5 text-[#047857] dark:text-emerald-400 shrink-0" />
              <div>
                <p className="font-bold">
                  Actualización disponible de ViaVoz
                  {apkUpdate.latestBuild ? ` (Build #${apkUpdate.latestBuild})` : ''}
                </p>
                <p className="text-xs text-emerald-900/85 dark:text-emerald-200/85">
                  Descarga el nuevo APK e instálalo encima sin perder tu progreso ni favoritos.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {(apkUpdate.downloadUrl || apkUpdate.releasePageUrl) && (
                <button
                  type="button"
                  onClick={() =>
                    void openExternalUrl(
                      apkUpdate.downloadUrl || apkUpdate.releasePageUrl || '',
                    )
                  }
                  className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-[#047857] px-3.5 text-xs font-bold text-white hover:bg-[#065F46] whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" />
                  Descargar APK
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  try {
                    sessionStorage.setItem(
                      'viavoz-dismissed-apk-build',
                      apkUpdate.latestBuild || apkUpdate.releaseTitle || '1',
                    );
                  } catch {
                    // ignore
                  }
                  setApkUpdate(null);
                }}
                className="min-h-[38px] rounded-xl border border-emerald-300 dark:border-emerald-800 px-3 text-xs font-semibold text-emerald-900 dark:text-emerald-200 whitespace-nowrap"
              >
                Más tarde
              </button>
            </div>
          </div>
        )}
        {driveNewerBannerTime && (
          <div className="mb-4 rounded-2xl border border-blue-200 dark:border-blue-800 bg-blue-50/90 dark:bg-blue-950/40 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs sm:text-sm text-blue-950 dark:text-blue-100">
              <Cloud className="h-4 w-4 text-[#1D4ED8] dark:text-blue-400 shrink-0" />
              <span>
                Encontramos un progreso más reciente en tu carpeta{' '}
                <strong>mivoz</strong> de Google Drive.
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowGoogleDriveModal(true)}
                className="min-h-[38px] rounded-xl bg-[#1D4ED8] px-3.5 text-xs font-bold text-white hover:bg-[#1E40AF] whitespace-nowrap"
              >
                Revisar y cargar
              </button>
              <button
                type="button"
                onClick={() => setDriveNewerBannerTime(null)}
                className="min-h-[38px] rounded-xl border border-blue-200 dark:border-blue-800 px-3 text-xs font-semibold text-blue-900 dark:text-blue-200"
              >
                Más tarde
              </button>
            </div>
          </div>
        )}
        <OfflineBanner
          isOnline={isOnline}
          forceOffline={settings.forceOffline}
          onDisableForceOffline={handleToggleForceOffline}
        />

        {activeTab === 'translate' && (
          <TranslatorView
            isOnline={isOnline}
            forceOffline={settings.forceOffline}
            slowSpeech={settings.slowSpeech}
            onToggleForceOffline={handleToggleForceOffline}
            onToggleSlowSpeech={handleToggleSlowSpeech}
            onOpenOfflineHub={() => handleTabChange('offline')}
            history={history}
            emergencyCard={emergencyCard}
            onSaveEmergencyCard={handleSaveEmergencyCard}
            onSaveTranslation={handleSaveTranslation}
            onToggleFavorite={handleToggleFavorite}
            onDeleteHistory={handleDeleteHistory}
            pendingShortcut={pendingShortcut}
            onConsumeShortcut={() => setPendingShortcut(null)}
          />
        )}

        {activeTab === 'learn-en' && (
          <LearningView
            language="en"
            isOnline={isOnline}
            forceOffline={settings.forceOffline}
            completedReadings={completedReadings}
            flashcardProgress={flashcardProgress}
            tutorStore={tutorStore}
            onToggleReadingComplete={handleToggleReadingComplete}
            onUpdateFlashcardProgress={handleUpdateFlashcardProgress}
            onRecordStepAttempt={handleRecordStepAttempt}
            onLessonComplete={handleLessonComplete}
            onAwardRoleplayXp={handleAwardRoleplayXp}
            onChangeDailyGoal={handleChangeDailyGoal}
            onBuyStreakFreeze={handleBuyStreakFreeze}
            onCompleteStory={handleCompleteStory}
            onAwardShadowingXp={handleAwardShadowingXp}
            onApplyPlacementLevel={handleApplyPlacementLevel}
            favoriteTranslations={history.filter((h) => h.isFavorite)}
          />
        )}

        {activeTab === 'learn-zh' && (
          <LearningView
            language="zh"
            isOnline={isOnline}
            forceOffline={settings.forceOffline}
            completedReadings={completedReadings}
            flashcardProgress={flashcardProgress}
            tutorStore={tutorStore}
            onToggleReadingComplete={handleToggleReadingComplete}
            onUpdateFlashcardProgress={handleUpdateFlashcardProgress}
            onRecordStepAttempt={handleRecordStepAttempt}
            onLessonComplete={handleLessonComplete}
            onAwardRoleplayXp={handleAwardRoleplayXp}
            onChangeDailyGoal={handleChangeDailyGoal}
            onBuyStreakFreeze={handleBuyStreakFreeze}
            onCompleteStory={handleCompleteStory}
            onAwardShadowingXp={handleAwardShadowingXp}
            onApplyPlacementLevel={handleApplyPlacementLevel}
            favoriteTranslations={history.filter((h) => h.isFavorite)}
          />
        )}

        {activeTab === 'offline' && (
          <OfflineHubView
            isOnline={isOnline}
            forceOffline={settings.forceOffline}
            onToggleForceOffline={handleToggleForceOffline}
            slowSpeech={settings.slowSpeech}
            soundEffects={settings.soundEffects}
            hapticsEnabled={settings.hapticsEnabled}
            largeText={settings.largeText}
            autoDriveBackup={settings.autoDriveBackup}
            onToggleSoundEffects={handleToggleSoundEffects}
            onToggleHaptics={handleToggleHaptics}
            onToggleLargeText={handleToggleLargeText}
            onToggleAutoDriveBackup={handleToggleAutoDriveBackup}
            onBackupRestored={handleBackupRestored}
            updateStatus={updater.status}
            onCheckUpdates={updater.checkForUpdates}
            onApplyUpdate={updater.applyUpdate}
            googleUser={googleUser}
            hasDriveToken={hasDriveToken}
            onOpenGoogleDrive={() => setShowGoogleDriveModal(true)}
          />
        )}
      </main>

      {showGoogleDriveModal && (
        <GoogleDriveSyncModal
          user={googleUser}
          hasDriveToken={hasDriveToken}
          isOnline={isOnline}
          autoDriveBackup={settings.autoDriveBackup}
          autoSyncStatus={autoSyncStatus}
          lastAutoSyncTime={lastAutoSyncTime}
          onToggleAutoDriveBackup={handleToggleAutoDriveBackup}
          onAuthUpdated={(u, tokenOk) => {
            setGoogleUser(u);
            setHasDriveToken(tokenOk);
          }}
          onBackupRestored={(payload) => {
            handleBackupRestored(payload);
            setDriveNewerBannerTime(null);
          }}
          onSyncCompleted={() => {
            lastSyncedVersionRef.current = autoSyncVersion;
            setAutoSyncStatus('saved');
            setLastAutoSyncTime(new Date().toISOString());
            setDriveNewerBannerTime(null);
          }}
          onClose={() => setShowGoogleDriveModal(false)}
        />
      )}

      {/* Mobile Bottom Thumb-Zone Tab Bar (<= 15% viewport height) */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md md:hidden pb-safe"
        aria-label="Navegación móvil"
      >
        <div className="grid h-16 grid-cols-4 items-center">
          <button
            type="button"
            onClick={() => handleTabChange('translate')}
            className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 transition-colors ${
              activeTab === 'translate'
                ? 'text-[#1D4ED8] dark:text-blue-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Mic className="h-5 w-5" aria-hidden="true" />
            <span className="text-[11px] font-semibold whitespace-nowrap">
              Traducir
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange('learn-en')}
            className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 transition-colors ${
              activeTab === 'learn-en'
                ? 'text-[#1D4ED8] dark:text-blue-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <BookOpen className="h-5 w-5" aria-hidden="true" />
            <span className="text-[11px] font-semibold whitespace-nowrap">
              Inglés
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange('learn-zh')}
            className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 transition-colors ${
              activeTab === 'learn-zh'
                ? 'text-[#B91C1C] dark:text-red-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Languages className="h-5 w-5" aria-hidden="true" />
            <span className="text-[11px] font-semibold whitespace-nowrap">
              Chino
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange('offline')}
            className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 transition-colors ${
              activeTab === 'offline'
                ? 'text-[#1D4ED8] dark:text-blue-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Compass className="h-5 w-5" aria-hidden="true" />
            <span className="text-[11px] font-semibold whitespace-nowrap">
              APK / Offline
            </span>
          </button>
        </div>
      </nav>
    </div>
  );
}
