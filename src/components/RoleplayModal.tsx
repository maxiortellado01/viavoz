import {
  CheckCircle2,
  Lightbulb,
  Loader2,
  Mic,
  Send,
  Square,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import React, {useEffect, useMemo, useState} from 'react';
import {ROLEPLAY_SCENARIOS} from '../data/roleplayScenarios';
import {useVoiceCapture} from '../hooks/useVoiceCapture';
import {apiUrl, hasOnlineAiBackend} from '../services/apiConfig';
import {
  playLevelUpFeedback,
  playSuccessFeedback,
} from '../services/feedbackService';
import {speakText, stopSpeaking} from '../services/speechService';
import type {
  LearningLang,
  RoleplayScenario,
  RoleplayTurn,
} from '../types';

interface RoleplayModalProps {
  language: LearningLang;
  unlockedLevel: number;
  isOnline: boolean;
  forceOffline: boolean;
  onAwardXp: (xp: number) => void;
  onClose: () => void;
}

export const RoleplayModal: React.FC<RoleplayModalProps> = ({
  language,
  unlockedLevel,
  isOnline,
  forceOffline,
  onAwardXp,
  onClose,
}) => {
  const scenarios = useMemo(
    () => ROLEPLAY_SCENARIOS.filter((s) => s.language === language),
    [language],
  );
  const [selectedScenario, setSelectedScenario] = useState<RoleplayScenario>(
    scenarios[0],
  );
  const [turns, setTurns] = useState<RoleplayTurn[]>([
    scenarios[0].openingTurn,
  ]);
  const [userInput, setUserInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [coachingTip, setCoachingTip] = useState<string>(
    scenarios[0].openingTurn.tip || '',
  );
  const [suggestedHint, setSuggestedHint] = useState<{
    target: string;
    romanization: string;
    es: string;
  }>({
    target: scenarios[0].fallbackTurns[0]?.suggestedReplyTarget || '',
    romanization: scenarios[0].fallbackTurns[0]?.suggestedReplyRomanization || '',
    es: scenarios[0].fallbackTurns[0]?.suggestedReplyEs || '',
  });
  const [showHint, setShowHint] = useState(false);
  const [isFinished, setIsFinished] = useState(false);

  const effectiveOffline = !isOnline || forceOffline;

  const startScenario = (sc: RoleplayScenario) => {
    stopSpeaking();
    setSelectedScenario(sc);
    setTurns([sc.openingTurn]);
    setUserInput('');
    setCoachingTip(sc.openingTurn.tip || '');
    setSuggestedHint({
      target: sc.fallbackTurns[0]?.suggestedReplyTarget || '',
      romanization: sc.fallbackTurns[0]?.suggestedReplyRomanization || '',
      es: sc.fallbackTurns[0]?.suggestedReplyEs || '',
    });
    setShowHint(false);
    setIsFinished(false);
    void speakText(sc.openingTurn.targetText, language, {
      slow: false,
      useOnlineTTS: !effectiveOffline,
    });
  };

  useEffect(() => {
    void speakText(selectedScenario.openingTurn.targetText, language, {
      slow: false,
      useOnlineTTS: !effectiveOffline,
    });
    return () => stopSpeaking();
  }, []);

  const handleSendReply = async (rawText?: string) => {
    const clean = (rawText ?? userInput).trim();
    if (!clean || isSending || isFinished) return;

    const userTurn: RoleplayTurn = {
      role: 'user',
      targetText: clean,
      romanization: '',
      spanishText: '',
    };
    const nextTurns = [...turns, userTurn];
    setTurns(nextTurns);
    setUserInput('');
    setShowHint(false);
    setIsSending(true);

    const userExchangeIdx =
      nextTurns.filter((t) => t.role === 'user').length - 1;

    const applyOfflineTurn = () => {
      const fallback = selectedScenario.fallbackTurns[userExchangeIdx];
      if (!fallback) {
        setIsFinished(true);
        playLevelUpFeedback();
        onAwardXp(30);
        return;
      }

      const nextProf = fallback.nextProfessorTurn;
      setTurns((prev) => [...prev, nextProf]);
      setCoachingTip(
        nextProf.tip || '¡Buen trabajo manteniendo el diálogo!',
      );
      const upcoming = selectedScenario.fallbackTurns[userExchangeIdx + 1];
      if (upcoming) {
        setSuggestedHint({
          target: upcoming.suggestedReplyTarget,
          romanization: upcoming.suggestedReplyRomanization,
          es: upcoming.suggestedReplyEs,
        });
        playSuccessFeedback();
      } else {
        setIsFinished(true);
        playLevelUpFeedback();
        onAwardXp(35);
      }

      void speakText(nextProf.targetText, language, {
        slow: false,
        useOnlineTTS: !effectiveOffline,
      });
    };

    try {
      if (effectiveOffline || !hasOnlineAiBackend()) {
        applyOfflineTurn();
        return;
      }

      const res = await fetch(apiUrl('/api/roleplay'), {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          language,
          scenarioTitle: selectedScenario.titleEs,
          level: unlockedLevel,
          turnCount: userExchangeIdx + 1,
          history: nextTurns,
          userMessage: clean,
        }),
      });

      if (!res.ok) {
        applyOfflineTurn();
        return;
      }

      const data = (await res.json()) as {
        npcTarget: string;
        npcRomanization: string;
        npcSpanish: string;
        coachingTip: string;
        suggestedReplyTarget: string;
        suggestedReplyRomanization: string;
        suggestedReplyEs: string;
        isScenarioComplete: boolean;
      };

      const profTurn: RoleplayTurn = {
        role: 'professor',
        targetText: data.npcTarget,
        romanization: data.npcRomanization,
        spanishText: data.npcSpanish,
      };
      setTurns((prev) => [...prev, profTurn]);
      setCoachingTip(data.coachingTip);
      setSuggestedHint({
        target: data.suggestedReplyTarget,
        romanization: data.suggestedReplyRomanization,
        es: data.suggestedReplyEs,
      });

      if (data.isScenarioComplete || userExchangeIdx >= 2) {
        setIsFinished(true);
        playLevelUpFeedback();
        onAwardXp(35);
      } else {
        playSuccessFeedback();
      }

      void speakText(data.npcTarget, language, {
        slow: false,
        useOnlineTTS: true,
      });
    } catch {
      applyOfflineTurn();
    } finally {
      setIsSending(false);
    }
  };

  const mic = useVoiceCapture({
    language,
    preferOffline: effectiveOffline,
    onResult: (transcript) => {
      setUserInput(transcript);
      void handleSendReply(transcript);
    },
  });

  const accentBtn =
    language === 'zh'
      ? 'bg-[#B91C1C] hover:bg-[#991B1B]'
      : 'bg-[#1D4ED8] hover:bg-[#1E40AF]';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Escena interactiva con el profesor"
    >
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        {/* Header + Scenario Selector */}
        <div className="border-b border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Users
                className={`h-5 w-5 ${
                  language === 'zh'
                    ? 'text-[#B91C1C] dark:text-red-400'
                    : 'text-[#1D4ED8] dark:text-blue-400'
                }`}
              />
              <div>
                <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                  Diálogo en Situación Real ·{' '}
                  {language === 'zh' ? 'Profa. Mei Lin' : 'Prof. Oliver'}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {selectedScenario.locationEs} · Responde hablando o escribiendo
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                stopSpeaking();
                onClose();
              }}
              aria-label="Cerrar diálogo"
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {scenarios.map((sc) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => startScenario(sc)}
                className={`min-h-[36px] rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                  selectedScenario.id === sc.id
                    ? `${accentBtn} text-white`
                    : 'border border-slate-200 dark:border-slate-700 bg-[#F7F8FA] dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                }`}
              >
                {sc.titleEs}
              </button>
            ))}
          </div>
        </div>

        {/* Chat History */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3 bg-[#F7F8FA] dark:bg-slate-950">
          {turns.map((turn, idx) => (
            <div
              key={`${turn.role}-${idx}`}
              className={`flex ${turn.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl p-3.5 space-y-1 ${
                  turn.role === 'user'
                    ? `${accentBtn} text-white`
                    : 'border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm sm:text-base font-bold">
                    {turn.targetText}
                  </p>
                  {turn.role === 'professor' && (
                    <button
                      type="button"
                      onClick={() =>
                        void speakText(turn.targetText, language, {
                          slow: false,
                          useOnlineTTS: !effectiveOffline,
                        })
                      }
                      aria-label="Escuchar"
                      className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 shrink-0"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
                {turn.romanization && (
                  <p className="text-xs font-medium text-[#1D4ED8] dark:text-blue-400">
                    {turn.romanization}
                  </p>
                )}
                {turn.spanishText && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {turn.spanishText}
                  </p>
                )}
              </div>
            </div>
          ))}

          {isSending && (
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin" />
              El profesor está respondiendo...
            </div>
          )}

          {isFinished && (
            <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="h-5 w-5 text-[#047857] dark:text-emerald-400 shrink-0" />
                <div>
                  <p className="text-sm font-bold text-emerald-900 dark:text-emerald-200">
                    ¡Escena completada! (+35 XP)
                  </p>
                  <p className="text-xs text-emerald-800 dark:text-emerald-300">
                    Puedes elegir otra situación arriba o repetir esta escena.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => startScenario(selectedScenario)}
                className="min-h-[40px] rounded-xl bg-[#047857] px-3.5 text-xs font-bold text-white whitespace-nowrap"
              >
                Repetir escena
              </button>
            </div>
          )}
        </div>

        {/* Coaching Tip & Input */}
        <div className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
          {(coachingTip || suggestedHint.target) && !isFinished && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <p className="text-slate-600 dark:text-slate-300 flex-1 min-w-[200px]">
                {coachingTip}
              </p>
              {suggestedHint.target && (
                <button
                  type="button"
                  onClick={() => setShowHint((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-2.5 py-1.5 font-semibold text-amber-800 dark:text-amber-300 whitespace-nowrap"
                >
                  <Lightbulb className="h-3.5 w-3.5" />
                  {showHint ? 'Ocultar ayuda' : 'Ver sugerencia'}
                </button>
              )}
            </div>
          )}

          {showHint && suggestedHint.target && !isFinished && (
            <div className="rounded-2xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/30 p-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  {suggestedHint.target}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {suggestedHint.romanization} · {suggestedHint.es}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleSendReply(suggestedHint.target)}
                className="min-h-[38px] rounded-xl bg-amber-600 px-3 text-xs font-bold text-white whitespace-nowrap shrink-0"
              >
                Usar frase
              </button>
            </div>
          )}

          {!isFinished && (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => (mic.isRecording ? mic.stop() : void mic.start())}
                disabled={isSending}
                aria-label="Responder hablando"
                className={`min-h-[46px] min-w-[46px] inline-flex items-center justify-center rounded-xl text-white ${
                  mic.isRecording ? 'bg-[#B91C1C]' : accentBtn
                }`}
              >
                {mic.isRecording ? (
                  <Square className="h-4 w-4 fill-current" />
                ) : (
                  <Mic className="h-5 w-5" />
                )}
              </button>
              <input
                type="text"
                value={userInput}
                onChange={(e) => setUserInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') void handleSendReply();
                }}
                placeholder={
                  language === 'zh'
                    ? 'Responde en chino o pinyin...'
                    : 'Responde en inglés...'
                }
                className="min-h-[46px] flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F8FA] dark:bg-slate-950 px-3.5 text-sm"
              />
              <button
                type="button"
                disabled={!userInput.trim() || isSending}
                onClick={() => void handleSendReply()}
                aria-label="Enviar respuesta"
                className={`min-h-[46px] min-w-[46px] inline-flex items-center justify-center rounded-xl text-white disabled:opacity-40 ${accentBtn}`}
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
