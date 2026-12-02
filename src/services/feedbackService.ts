// Lightweight Web Audio API chimes + gentle vibration haptics (works 100% offline)

let sharedAudioCtx: AudioContext | null = null;
let soundEnabledFlag = true;
let hapticsEnabledFlag = true;

export function configureFeedback(options: {
  soundEffects: boolean;
  hapticsEnabled: boolean;
}): void {
  soundEnabledFlag = options.soundEffects;
  hapticsEnabledFlag = options.hapticsEnabled;
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as {webkitAudioContext?: typeof AudioContext})
      .webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    sharedAudioCtx = new Ctx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume().catch(() => undefined);
  }
  return sharedAudioCtx;
}

function playTone(
  freq: number,
  startOffsetSec: number,
  durationSec: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.08,
): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime + startOffsetSec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + durationSec + 0.02);
}

export function triggerHaptic(kind: 'tap' | 'success' | 'error' | 'levelup'): void {
  if (!hapticsEnabledFlag || typeof navigator === 'undefined') return;
  if (typeof navigator.vibrate !== 'function') return;
  try {
    if (kind === 'tap') navigator.vibrate(12);
    else if (kind === 'success') navigator.vibrate([18, 30, 24]);
    else if (kind === 'error') navigator.vibrate([35, 35, 35]);
    else if (kind === 'levelup') navigator.vibrate([25, 35, 25, 35, 45]);
  } catch {
    // ignore unsupported device vibration
  }
}

export function playSuccessFeedback(): void {
  triggerHaptic('success');
  if (!soundEnabledFlag) return;
  try {
    playTone(523.25, 0, 0.11, 'triangle', 0.08);
    playTone(659.25, 0.08, 0.16, 'triangle', 0.09);
  } catch {
    // ignore
  }
}

export function playErrorFeedback(): void {
  triggerHaptic('error');
  if (!soundEnabledFlag) return;
  try {
    playTone(260, 0, 0.12, 'sawtooth', 0.045);
    playTone(196, 0.1, 0.16, 'sawtooth', 0.045);
  } catch {
    // ignore
  }
}

export function playLevelUpFeedback(): void {
  triggerHaptic('levelup');
  if (!soundEnabledFlag) return;
  try {
    playTone(523.25, 0, 0.12, 'triangle', 0.08);
    playTone(659.25, 0.09, 0.12, 'triangle', 0.08);
    playTone(783.99, 0.18, 0.14, 'triangle', 0.09);
    playTone(1046.5, 0.28, 0.26, 'triangle', 0.1);
  } catch {
    // ignore
  }
}

export function playTapFeedback(): void {
  triggerHaptic('tap');
}
