export type TargetMode = 'both' | 'en' | 'zh';
export type TranslationDirection = 'es-en' | 'en-es' | 'es-zh' | 'zh-es';
export type AppTab = 'translate' | 'learn-en' | 'learn-zh' | 'offline';
export type LearningLang = 'en' | 'zh';
export type ThemeMode = 'dark' | 'light';

export interface TranslationResult {
  id: string;
  sourceEs: string;
  targetLang: TargetMode;
  direction?: TranslationDirection;
  englishText: string;
  englishPhonetic: string;
  chineseSimplified: string;
  chinesePinyin: string;
  contextNote: string;
  source:
    | 'ai'
    | 'offline-neural'
    | 'offline-exact'
    | 'offline-composed'
    | 'offline-similar'
    | 'offline-unmatched';
  isFavorite: boolean;
  createdAt: number;
}

export type PhraseCategory =
  | 'Aeropuerto'
  | 'Transporte'
  | 'Hotel'
  | 'Restaurante'
  | 'Compras'
  | 'Emergencias'
  | 'Conversación'
  | 'Trabajo';

export interface OfflinePhrase {
  id: string;
  category: PhraseCategory;
  es: string;
  aliases?: string[];
  en: string;
  enPhonetic: string;
  zh: string;
  zhPinyin: string;
  note?: string;
}

export interface ReadingSentence {
  id: string;
  target: string;
  romanization: string;
  es: string;
  tip: string;
}

export interface GuidedReading {
  id: string;
  language: LearningLang;
  level: 'Básico' | 'Viaje' | 'Conversación';
  titleEs: string;
  titleTarget: string;
  durationSec: number;
  summaryEs: string;
  sentences: ReadingSentence[];
}

export interface FlashcardItem {
  id: string;
  language: LearningLang;
  category: string;
  es: string;
  target: string;
  romanization: string;
  exampleTarget: string;
  exampleEs: string;
  voiceTip: string;
}

export interface FlashcardProgress {
  cardId: string;
  language: LearningLang;
  masteryLevel: 0 | 1 | 2 | 3;
  attempts: number;
  lastScore?: number;
  lastReviewedAt: number;
}

export interface TutorLessonStep {
  id: string;
  kind: 'palabra' | 'frase' | 'oracion';
  es: string;
  target: string;
  romanization: string;
  explanationEs: string;
  pronunciationTip: string;
  acceptedTextVariants: string[];
  tokens?: string[];
  distractors?: string[];
  xpReward: number;
}

export interface TutorLevel {
  level: number;
  titleEs: string;
  subtitleEs: string;
  steps: TutorLessonStep[];
}

export interface CurriculumSection {
  id: number;
  titleEs: string;
  subtitleEs: string;
  startUnit: number;
  endUnit: number;
}

export type ExerciseType =
  | 'listen-choice'
  | 'word-bank'
  | 'match-pairs'
  | 'speak'
  | 'type-answer';

export interface LessonExercise {
  id: string;
  stepId: string;
  type: ExerciseType;
  promptEs: string;
  target: string;
  romanization: string;
  professorTip: string;
  xpReward: number;
  options?: Array<{id: string; label: string; sub?: string}>;
  correctOptionId?: string;
  wordTiles?: Array<{id: string; text: string; sub?: string}>;
  expectedSequence?: string[];
  pairs?: Array<{id: string; es: string; target: string; sub: string}>;
  acceptedVariants?: string[];
}

export interface PronunciationTokenMatch {
  token: string;
  matched: boolean;
}

export interface PronunciationEvaluation {
  score: number;
  feedback: string;
  matchedCount: number;
  totalCount: number;
  tokenMatches: PronunciationTokenMatch[];
}

export interface StoryDialogueLine {
  id: string;
  speaker: string;
  isNarrator?: boolean;
  targetText: string;
  romanization: string;
  spanishText: string;
}

export interface StoryCheckpoint {
  afterLineIndex: number;
  questionEs: string;
  options: Array<{id: string; label: string}>;
  correctOptionId: string;
  explanationEs: string;
}

export interface InteractiveStory {
  id: string;
  language: LearningLang;
  levelLabel: 'Básico' | 'Viaje' | 'Conversación';
  minUnit: number;
  titleEs: string;
  titleTarget: string;
  settingEs: string;
  xpReward: number;
  lines: StoryDialogueLine[];
  checkpoints: StoryCheckpoint[];
}

export interface StepReviewEntry {
  intervalDays: number;
  nextReviewAt: number;
  lastReviewedAt: number;
  streak: number;
}

export interface TutorLanguageProgress {
  language: LearningLang;
  xp: number;
  completedStepIds: string[];
  weakStepIds: string[];
  bestScores: Record<string, number>;
  voicePractices: number;
  highPrecisionCount: number;
  reviewSchedule?: Record<string, StepReviewEntry>;
}

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  xpBonus: number;
}

export interface TutorProgressStore {
  en: TutorLanguageProgress;
  zh: TutorLanguageProgress;
  unlockedAchievements: string[];
  offlinePractices: number;
  streakDays: number;
  lastPracticeDate: string | null;
  todayXp: number;
  dailyGoalXp: 30 | 50 | 100;
  streakFreezes: number;
  gems: number;
  lastFrozenDate: string | null;
  completedStoryIds: string[];
}

export interface AppSettings {
  forceOffline: boolean;
  slowSpeech: boolean;
  theme: ThemeMode;
  soundEffects: boolean;
  hapticsEnabled: boolean;
  largeText: boolean;
  autoDriveBackup: boolean;
}

export interface EmergencyCardData {
  travelerName: string;
  hotelName: string;
  hotelAddress: string;
  allergiesEs: string;
  bloodType: string;
  emergencyContact: string;
}

export interface OcrTranslationResult {
  extractedText: string;
  detectedLanguage: 'en' | 'zh' | 'other';
  romanization: string;
  spanishTranslation: string;
  items: Array<{
    original: string;
    romanization: string;
    spanish: string;
  }>;
}

export interface CulturalNote {
  id: string;
  language: LearningLang;
  sectionId: number;
  kind: 'cultura' | 'falso-amigo' | 'etiqueta';
  titleEs: string;
  summaryEs: string;
  exampleTarget: string;
  exampleRomanization: string;
  exampleEs: string;
}

export interface RoleplayTurn {
  role: 'professor' | 'user';
  targetText: string;
  romanization: string;
  spanishText: string;
  tip?: string;
}

export interface RoleplayScenario {
  id: string;
  language: LearningLang;
  titleEs: string;
  locationEs: string;
  minUnit: number;
  openingTurn: RoleplayTurn;
  fallbackTurns: Array<{
    suggestedReplyTarget: string;
    suggestedReplyRomanization: string;
    suggestedReplyEs: string;
    nextProfessorTurn: RoleplayTurn;
  }>;
}
