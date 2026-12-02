import type {
  AchievementDefinition,
  CurriculumSection,
  LearningLang,
  LessonExercise,
  TutorLessonStep,
  TutorLevel,
  TutorProgressStore,
} from '../types';
import {CHINESE_CURRICULUM} from './chinese60Units';
import {ENGLISH_CURRICULUM} from './english60Units';

export {CHINESE_CURRICULUM, ENGLISH_CURRICULUM};

export interface ProfessorProfile {
  language: LearningLang;
  name: string;
  roleTitle: string;
  greetingEs: string;
  specialtyEs: string;
}

export const PROFESSOR_PROFILES: Record<LearningLang, ProfessorProfile> = {
  en: {
    language: 'en',
    name: 'Prof. Oliver Bennett',
    roleTitle: 'Profesor de Inglés · 60 Unidades Progresivas',
    greetingEs:
      'Hola, soy Oliver. Avanzaremos muy poco a poco a través de 60 unidades: desde palabras sueltas como "Hello" o "Water" hasta resolver situaciones complejas con total fluidez.',
    specialtyEs:
      '60 unidades paso a paso · Fonética clara para hispanohablantes',
  },
  zh: {
    language: 'zh',
    name: 'Profa. Mei Lin · 林梅老师',
    roleTitle: 'Profesora de Chino Mandarín · 60 Unidades Progresivas',
    greetingEs:
      '你好 (Nǐ hǎo), soy Mei Lin. Iremos sin prisa por 60 unidades en chino simplificado y Pinyin: primero sílabas y tonos básicos, luego frases cotidianas y conversaciones reales.',
    specialtyEs: '60 unidades en 简体中文 · Control gradual de tonos y diálogo',
  },
};

export const CURRICULUM_SECTIONS: CurriculumSection[] = [
  {
    id: 1,
    titleEs: 'Etapa 1 · Fundamentos',
    subtitleEs: 'Unidades 1–12 · Primeras palabras, saludos y números',
    startUnit: 1,
    endUnit: 12,
  },
  {
    id: 2,
    titleEs: 'Etapa 2 · Supervivencia y Ciudad',
    subtitleEs: 'Unidades 13–24 · Comida, compras, direcciones y transporte',
    startUnit: 13,
    endUnit: 24,
  },
  {
    id: 3,
    titleEs: 'Etapa 3 · Vida Diaria y Tiempo',
    subtitleEs: 'Unidades 25–36 · Rutina, clima, presente, pasado y futuro',
    startUnit: 25,
    endUnit: 36,
  },
  {
    id: 4,
    titleEs: 'Etapa 4 · Conversación Fluida',
    subtitleEs: 'Unidades 37–48 · Salud, trabajo, opiniones y conectores',
    startUnit: 37,
    endUnit: 48,
  },
  {
    id: 5,
    titleEs: 'Etapa 5 · Maestría y Situaciones Reales',
    subtitleEs: 'Unidades 49–60 · Trámites, imprevistos y diálogo avanzado',
    startUnit: 49,
    endUnit: 60,
  },
];

export const ACHIEVEMENTS: AchievementDefinition[] = [
  {
    id: 'first-step',
    title: 'Primer Paso',
    description: 'Completa tu primera lección con uno de los profesores.',
    xpBonus: 20,
  },
  {
    id: 'brave-voice',
    title: 'Voz Valiente',
    description: 'Practica al menos 3 veces hablando por micrófono.',
    xpBonus: 30,
  },
  {
    id: 'sharp-ear',
    title: 'Oído Fino',
    description: 'Logra 85% o más de precisión en una práctica oral.',
    xpBonus: 35,
  },
  {
    id: 'sentence-builder',
    title: 'Constructor de Oraciones',
    description: 'Alcanza la Unidad 10 en Inglés o en Chino Mandarín.',
    xpBonus: 40,
  },
  {
    id: 'stage-2-unlock',
    title: 'Viajero Preparado',
    description: 'Desbloquea la Etapa 2 (Unidad 13) en Inglés o Chino.',
    xpBonus: 50,
  },
  {
    id: 'halfway-hero',
    title: 'Mitad del Camino',
    description: 'Alcanza la Unidad 30 en cualquiera de los dos idiomas.',
    xpBonus: 75,
  },
  {
    id: 'dual-learner',
    title: 'Aprendiz Bilingüe',
    description:
      'Completa lecciones tanto con Prof. Oliver como con Profa. Mei Lin.',
    xpBonus: 50,
  },
  {
    id: 'offline-explorer',
    title: 'Viajero Sin Red',
    description: 'Completa una práctica usando el modo offline.',
    xpBonus: 30,
  },
  {
    id: 'level-master',
    title: 'Dominio Total',
    description: 'Completa las 60 unidades en Inglés o en Chino Mandarín.',
    xpBonus: 150,
  },
];

export function computeLevelFromProgress(
  curriculum: TutorLevel[],
  completedStepIds: string[],
): number {
  let unlocked = 1;
  const maxUnit = curriculum.length;
  for (const lvl of curriculum) {
    const allDone = lvl.steps.every((s) => completedStepIds.includes(s.id));
    if (allDone && lvl.level < maxUnit) {
      unlocked = lvl.level + 1;
    } else if (!allDone) {
      break;
    }
  }
  return unlocked;
}

export function evaluateUnlockedAchievements(
  store: TutorProgressStore,
): string[] {
  const unlocked = new Set(store.unlockedAchievements);
  const totalCompleted =
    store.en.completedStepIds.length + store.zh.completedStepIds.length;
  const totalVoice = store.en.voicePractices + store.zh.voicePractices;
  const totalHigh = store.en.highPrecisionCount + store.zh.highPrecisionCount;
  const enLevel = computeLevelFromProgress(
    ENGLISH_CURRICULUM,
    store.en.completedStepIds,
  );
  const zhLevel = computeLevelFromProgress(
    CHINESE_CURRICULUM,
    store.zh.completedStepIds,
  );
  const enLastUnit = ENGLISH_CURRICULUM[ENGLISH_CURRICULUM.length - 1];
  const zhLastUnit = CHINESE_CURRICULUM[CHINESE_CURRICULUM.length - 1];
  const enAllDone =
    enLastUnit?.steps.every((s) => store.en.completedStepIds.includes(s.id)) ??
    false;
  const zhAllDone =
    zhLastUnit?.steps.every((s) => store.zh.completedStepIds.includes(s.id)) ??
    false;

  if (totalCompleted >= 1) unlocked.add('first-step');
  if (totalVoice >= 3) unlocked.add('brave-voice');
  if (totalHigh >= 1) unlocked.add('sharp-ear');
  if (enLevel >= 10 || zhLevel >= 10) unlocked.add('sentence-builder');
  if (enLevel >= 13 || zhLevel >= 13) unlocked.add('stage-2-unlock');
  if (enLevel >= 30 || zhLevel >= 30) unlocked.add('halfway-hero');
  if (
    store.en.completedStepIds.length >= 1 &&
    store.zh.completedStepIds.length >= 1
  ) {
    unlocked.add('dual-learner');
  }
  if (store.offlinePractices >= 1) unlocked.add('offline-explorer');
  if (enAllDone || zhAllDone) unlocked.add('level-master');

  return Array.from(unlocked);
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function splitWordTokenDisplay(raw: string): {text: string; sub?: string} {
  const match = raw.match(/^(.+?)\s*\(([^)]+)\)$/);
  if (match) {
    return {text: match[1].trim(), sub: match[2].trim()};
  }
  return {text: raw};
}

export function buildLessonExercises(
  curriculum: TutorLevel[],
  step: TutorLessonStep,
  language: LearningLang,
): LessonExercise[] {
  const allSteps = curriculum.flatMap((l) => l.steps);
  const currentIndex = allSteps.findIndex((s) => s.id === step.id);

  // Pick distractors from nearby units so beginner lessons stay beginner-friendly
  const windowStart = Math.max(0, currentIndex - 12);
  const windowEnd = Math.min(allSteps.length, currentIndex + 13);
  const nearbySteps = allSteps
    .slice(windowStart, windowEnd)
    .filter((s) => s.id !== step.id);
  const fallbackPool =
    nearbySteps.length >= 3
      ? nearbySteps
      : allSteps.filter((s) => s.id !== step.id);
  const distractors = shuffleArray(fallbackPool).slice(0, 3);

  // 1. Escucha y elige (Audio -> significado en español)
  const listenOptions = shuffleArray([
    {id: step.id, label: step.es},
    ...distractors.map((d) => ({id: d.id, label: d.es})),
  ]);

  const listenExercise: LessonExercise = {
    id: `${step.id}-listen`,
    stepId: step.id,
    type: 'listen-choice',
    promptEs:
      language === 'zh'
        ? 'Escucha el audio en chino y elige su significado'
        : 'Escucha el audio en inglés y elige su significado',
    target: step.target,
    romanization: step.romanization,
    professorTip: step.explanationEs,
    xpReward: Math.max(5, Math.round(step.xpReward * 0.25)),
    options: listenOptions,
    correctOptionId: step.id,
  };

  // 2. Empareja los pares (4 pares incluyendo esta lección + cercanas)
  const pairSteps = [step, ...distractors].slice(0, 4);
  const matchExercise: LessonExercise = {
    id: `${step.id}-match`,
    stepId: step.id,
    type: 'match-pairs',
    promptEs: 'Empareja cada expresión con su traducción',
    target: step.target,
    romanization: step.romanization,
    professorTip: step.pronunciationTip,
    xpReward: Math.max(5, Math.round(step.xpReward * 0.25)),
    pairs: pairSteps.map((s) => ({
      id: s.id,
      es: s.es,
      target: s.target,
      sub: s.romanization,
    })),
  };

  // 3. Forma la oración (Banco de palabras estilo Duolingo) o Selección inversa
  let middleExercise: LessonExercise;
  if (step.tokens && step.tokens.length >= 2) {
    const expectedParts = step.tokens.map((t) => splitWordTokenDisplay(t));
    const distractorParts = (step.distractors || []).map((d) =>
      splitWordTokenDisplay(d),
    );
    const tilePool = shuffleArray([
      ...expectedParts.map((p, idx) => ({
        id: `tok-${idx}`,
        text: p.text,
        sub: p.sub,
      })),
      ...distractorParts.map((p, idx) => ({
        id: `dist-${idx}`,
        text: p.text,
        sub: p.sub,
      })),
    ]);

    middleExercise = {
      id: `${step.id}-bank`,
      stepId: step.id,
      type: 'word-bank',
      promptEs: `Ordena las fichas para decir: “${step.es}”`,
      target: step.target,
      romanization: step.romanization,
      professorTip: step.explanationEs,
      xpReward: Math.max(5, Math.round(step.xpReward * 0.3)),
      wordTiles: tilePool,
      expectedSequence: expectedParts.map((p) => p.text),
    };
  } else {
    const reverseOptions = shuffleArray([
      {id: step.id, label: step.target, sub: step.romanization},
      ...distractors.map((d) => ({
        id: d.id,
        label: d.target,
        sub: d.romanization,
      })),
    ]);
    middleExercise = {
      id: `${step.id}-pick-target`,
      stepId: step.id,
      type: 'listen-choice',
      promptEs: `¿Cómo se dice “${step.es}”?`,
      target: step.target,
      romanization: step.romanization,
      professorTip: step.explanationEs,
      xpReward: Math.max(5, Math.round(step.xpReward * 0.3)),
      options: reverseOptions,
      correctOptionId: step.id,
    };
  }

  // 4. Habla en voz alta (Micrófono + pronunciación)
  const speakExercise: LessonExercise = {
    id: `${step.id}-speak`,
    stepId: step.id,
    type: 'speak',
    promptEs: `Di en voz alta: “${step.es}”`,
    target: step.target,
    romanization: step.romanization,
    professorTip: step.pronunciationTip,
    xpReward: Math.max(5, Math.round(step.xpReward * 0.3)),
    acceptedVariants: step.acceptedTextVariants,
  };

  // 5. Escribe la traducción (Refuerzo escrito / Pinyin)
  const typeExercise: LessonExercise = {
    id: `${step.id}-type`,
    stepId: step.id,
    type: 'type-answer',
    promptEs: `Escribe en ${language === 'zh' ? 'chino o pinyin' : 'inglés'}: “${step.es}”`,
    target: step.target,
    romanization: step.romanization,
    professorTip: step.pronunciationTip,
    xpReward: Math.max(5, Math.round(step.xpReward * 0.25)),
    acceptedVariants: step.acceptedTextVariants,
  };

  return [
    listenExercise,
    middleExercise,
    matchExercise,
    speakExercise,
    typeExercise,
  ];
}

export function buildAdaptiveReviewExercises(
  curriculum: TutorLevel[],
  weakStepIds: string[],
  language: LearningLang,
): LessonExercise[] {
  const allSteps = curriculum.flatMap((l) => l.steps);
  const weakSteps = allSteps.filter((s) => weakStepIds.includes(s.id));
  if (weakSteps.length === 0) return [];

  const queue: LessonExercise[] = [];
  for (const step of weakSteps.slice(0, 3)) {
    const full = buildLessonExercises(curriculum, step, language);
    queue.push(full[1], full[3]);
  }
  return queue;
}

const SRS_INTERVALS_DAYS = [1, 3, 7, 14, 30];

export function computeNextReviewEntry(
  prev: {intervalDays: number; nextReviewAt: number; lastReviewedAt: number; streak: number} | undefined,
  passed: boolean,
  now = Date.now(),
) {
  if (!passed) {
    return {
      intervalDays: 1,
      streak: 0,
      lastReviewedAt: now,
      nextReviewAt: now + 12 * 3_600_000, // review again in 12 hours
    };
  }
  const nextStreak = (prev?.streak || 0) + 1;
  const idx = Math.min(SRS_INTERVALS_DAYS.length - 1, nextStreak - 1);
  const intervalDays = SRS_INTERVALS_DAYS[idx];
  return {
    intervalDays,
    streak: nextStreak,
    lastReviewedAt: now,
    nextReviewAt: now + intervalDays * 86_400_000,
  };
}

export function getDueReviewSteps(
  curriculum: TutorLevel[],
  completedStepIds: string[],
  schedule: Record<string, {intervalDays: number; nextReviewAt: number; lastReviewedAt: number; streak: number}> = {},
  now = Date.now(),
): TutorLessonStep[] {
  const allSteps = curriculum.flatMap((l) => l.steps);
  const due: TutorLessonStep[] = [];
  for (const step of allSteps) {
    if (!completedStepIds.includes(step.id)) continue;
    const entry = schedule[step.id];
    if (!entry || entry.nextReviewAt <= now) {
      due.push(step);
    }
  }
  return due;
}

export function buildSrsReviewExercises(
  curriculum: TutorLevel[],
  dueSteps: TutorLessonStep[],
  language: LearningLang,
): LessonExercise[] {
  if (dueSteps.length === 0) return [];
  const queue: LessonExercise[] = [];
  for (const step of dueSteps.slice(0, 4)) {
    const full = buildLessonExercises(curriculum, step, language);
    queue.push(full[0], full[3]);
  }
  return queue;
}

