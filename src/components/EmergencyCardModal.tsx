import {
  Check,
  Edit3,
  Maximize2,
  ShieldAlert,
  Volume2,
  X,
} from 'lucide-react';
import React, {useState} from 'react';
import {
  QUICK_EMERGENCY_PHRASES,
  type QuickEmergencyPhrase,
} from '../data/emergencyDefaults';
import {useWakeLock} from '../hooks/useWakeLock';
import {speakText} from '../services/speechService';
import type {EmergencyCardData} from '../types';

interface EmergencyCardModalProps {
  data: EmergencyCardData;
  isOnline: boolean;
  forceOffline: boolean;
  onSaveData: (next: EmergencyCardData) => void;
  onClose: () => void;
}

export const EmergencyCardModal: React.FC<EmergencyCardModalProps> = ({
  data,
  isOnline,
  forceOffline,
  onSaveData,
  onClose,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState<EmergencyCardData>(data);
  const [zoomedPhrase, setZoomedPhrase] =
    useState<QuickEmergencyPhrase | null>(null);

  useWakeLock(true);

  const effectiveOffline = !isOnline || forceOffline;

  const handleSave = () => {
    onSaveData(draft);
    setIsEditing(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Tarjeta de Emergencia para Viaje"
    >
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-red-200 dark:border-red-900/70 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#B91C1C] text-white">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Tarjeta Rápida de Emergencia
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                Disponible 100% sin internet para mostrar o reproducir al instante.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar tarjeta de emergencia"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Traveler Critical Info */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#F7F8FA] dark:bg-slate-950 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Mis datos clave de viaje
            </h3>
            {!isEditing ? (
              <button
                type="button"
                onClick={() => {
                  setDraft(data);
                  setIsEditing(true);
                }}
                className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                <Edit3 className="h-3.5 w-3.5" />
                Editar datos
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSave}
                className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-[#047857] px-3 text-xs font-semibold text-white"
              >
                <Check className="h-3.5 w-3.5" />
                Guardar
              </button>
            )}
          </div>

          {isEditing ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
              <label className="space-y-1">
                <span className="font-semibold text-slate-600 dark:text-slate-300">
                  Nombre completo
                </span>
                <input
                  type="text"
                  value={draft.travelerName}
                  onChange={(e) =>
                    setDraft({...draft, travelerName: e.target.value})
                  }
                  placeholder="Tu nombre"
                  className="min-h-[42px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm"
                />
              </label>

              <label className="space-y-1">
                <span className="font-semibold text-slate-600 dark:text-slate-300">
                  Grupo sanguíneo
                </span>
                <input
                  type="text"
                  value={draft.bloodType}
                  onChange={(e) =>
                    setDraft({...draft, bloodType: e.target.value})
                  }
                  placeholder="Ej. O+"
                  className="min-h-[42px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm"
                />
              </label>

              <label className="space-y-1 sm:col-span-2">
                <span className="font-semibold text-slate-600 dark:text-slate-300">
                  Hotel y dirección exacta (en inglés o chino para el taxi)
                </span>
                <input
                  type="text"
                  value={draft.hotelAddress}
                  onChange={(e) =>
                    setDraft({...draft, hotelAddress: e.target.value})
                  }
                  placeholder="Nombre del hotel y dirección para mostrar al conductor"
                  className="min-h-[42px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm"
                />
              </label>

              <label className="space-y-1">
                <span className="font-semibold text-slate-600 dark:text-slate-300">
                  Alergias o condiciones médicas
                </span>
                <input
                  type="text"
                  value={draft.allergiesEs}
                  onChange={(e) =>
                    setDraft({...draft, allergiesEs: e.target.value})
                  }
                  placeholder="Ej. Alérgico a maní / mariscos"
                  className="min-h-[42px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm"
                />
              </label>

              <label className="space-y-1">
                <span className="font-semibold text-slate-600 dark:text-slate-300">
                  Teléfono de contacto de emergencia
                </span>
                <input
                  type="text"
                  value={draft.emergencyContact}
                  onChange={(e) =>
                    setDraft({...draft, emergencyContact: e.target.value})
                  }
                  placeholder="+54 9 ..."
                  className="min-h-[42px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm"
                />
              </label>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
              <p>
                <span className="text-slate-500 dark:text-slate-400">Viajero: </span>
                <strong className="text-slate-900 dark:text-white">
                  {data.travelerName || 'Sin completar'}
                </strong>
                {data.bloodType ? ` · Sangre ${data.bloodType}` : ''}
              </p>
              <p>
                <span className="text-slate-500 dark:text-slate-400">Contacto: </span>
                <strong className="text-slate-900 dark:text-white">
                  {data.emergencyContact || 'Sin completar'}
                </strong>
              </p>
              <p className="sm:col-span-2">
                <span className="text-slate-500 dark:text-slate-400">Hotel / Dirección: </span>
                <strong className="text-slate-900 dark:text-white">
                  {data.hotelAddress || 'Toca "Editar datos" para guardar tu hotel'}
                </strong>
              </p>
              <p className="sm:col-span-2">
                <span className="text-slate-500 dark:text-slate-400">Alergias: </span>
                <strong className="text-[#B91C1C] dark:text-red-400">
                  {data.allergiesEs}
                </strong>
              </p>
            </div>
          )}
        </section>

        {/* Critical Phrases List */}
        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {QUICK_EMERGENCY_PHRASES.map((p) => (
            <li
              key={p.id}
              className="py-3.5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  {p.labelEs}
                </p>
                <p className="text-xs font-medium text-[#1D4ED8] dark:text-blue-400">
                  {p.en}
                </p>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {p.zh}{' '}
                  <span className="text-xs font-medium text-[#B91C1C] dark:text-red-400">
                    · {p.zhPinyin}
                  </span>
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    void speakText(p.en, 'en', {
                      slow: true,
                      useOnlineTTS: !effectiveOffline,
                    })
                  }
                  className="min-h-[42px] inline-flex items-center gap-1 rounded-xl bg-blue-50 dark:bg-blue-950/60 px-3 text-xs font-bold text-[#1D4ED8] dark:text-blue-300"
                >
                  <Volume2 className="h-4 w-4" />
                  EN
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void speakText(p.zh, 'zh', {
                      slow: true,
                      useOnlineTTS: !effectiveOffline,
                    })
                  }
                  className="min-h-[42px] inline-flex items-center gap-1 rounded-xl bg-red-50 dark:bg-red-950/60 px-3 text-xs font-bold text-[#B91C1C] dark:text-red-300"
                >
                  <Volume2 className="h-4 w-4" />
                  中文
                </button>
                <button
                  type="button"
                  onClick={() => setZoomedPhrase(p)}
                  aria-label="Mostrar en pantalla gigante"
                  className="min-h-[42px] min-w-[42px] inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                >
                  <Maximize2 className="h-4 w-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* Fullscreen Display */}
      {zoomedPhrase && (
        <div className="fixed inset-0 z-60 flex flex-col justify-between bg-slate-950 p-6 text-white">
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-300">{zoomedPhrase.labelEs}</span>
            <button
              type="button"
              onClick={() => setZoomedPhrase(null)}
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl bg-white/10"
            >
              <X className="h-6 w-6" />
            </button>
          </div>
          <div className="mx-auto max-w-2xl text-center space-y-6">
            <div>
              <p className="text-4xl sm:text-5xl font-bold leading-tight">
                {zoomedPhrase.zh}
              </p>
              <p className="mt-2 text-xl text-amber-300">
                {zoomedPhrase.zhPinyin}
              </p>
            </div>
            <p className="text-2xl sm:text-3xl font-semibold text-blue-300 pt-4 border-t border-white/15">
              {zoomedPhrase.en}
            </p>
            {zoomedPhrase.id === 'em-hotel' && data.hotelAddress && (
              <p className="rounded-2xl bg-white/10 p-4 text-lg font-bold text-white">
                {data.hotelAddress}
              </p>
            )}
            {zoomedPhrase.id === 'em-allergy' && data.allergiesEs && (
              <p className="rounded-2xl bg-red-900/50 p-4 text-lg font-bold text-red-200">
                {data.allergiesEs}
              </p>
            )}
          </div>
          <div className="mx-auto flex w-full max-w-md gap-3">
            <button
              type="button"
              onClick={() =>
                void speakText(zoomedPhrase.en, 'en', {
                  slow: true,
                  useOnlineTTS: false,
                })
              }
              className="flex-1 min-h-[48px] rounded-2xl bg-[#1D4ED8] font-semibold"
            >
              Escuchar EN
            </button>
            <button
              type="button"
              onClick={() =>
                void speakText(zoomedPhrase.zh, 'zh', {
                  slow: true,
                  useOnlineTTS: false,
                })
              }
              className="flex-1 min-h-[48px] rounded-2xl bg-[#B91C1C] font-semibold"
            >
              Escuchar 中文
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
