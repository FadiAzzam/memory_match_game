/**
 * Sound effects synthesised with the Web Audio API (no audio files to download
 * or license) plus optional vibration on supporting phones.
 */

let context: AudioContext | null = null;
let soundOn = true;
let hapticsOn = true;
/** Set by the platform: an ad is playing or the portal muted the game. Overrides the sound setting. */
let platformMuted = false;

export function setFeedbackPreferences(options: { sound: boolean; haptics: boolean }): void {
  soundOn = options.sound;
  hapticsOn = options.haptics;
}

export function setPlatformMuted(muted: boolean): void {
  platformMuted = muted;
}

function audio(): AudioContext | null {
  if (!soundOn || platformMuted || typeof window === "undefined") return null;
  if (!context) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    context = new Ctor();
  }
  if (context.state === "suspended") void context.resume();
  return context;
}

/**
 * Browsers (WebKit in particular) only start or resume audio inside a user
 * gesture, and the context is often suspended again when the app returns from
 * the background. Resuming on every touch/click/key keeps sound working.
 */
export function installAudioUnlock(): void {
  const unlock = () => {
    const ctx = audio();
    if (ctx && ctx.state === "suspended") void ctx.resume();
  };
  for (const type of ["touchend", "pointerdown", "keydown"] as const) {
    document.addEventListener(type, unlock, { capture: true, passive: true });
  }
}

function tone(frequency: number, startOffset: number, duration: number, options: { type?: OscillatorType; gain?: number; endFrequency?: number } = {}): void {
  const ctx = audio();
  if (!ctx) return;
  const start = ctx.currentTime + startOffset;
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = options.type ?? "sine";
  oscillator.frequency.setValueAtTime(frequency, start);
  if (options.endFrequency) oscillator.frequency.exponentialRampToValueAtTime(options.endFrequency, start + duration);
  const peak = options.gain ?? 0.06;
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(peak, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(gain).connect(ctx.destination);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.02);
}

function vibrate(pattern: number | number[]): void {
  if (hapticsOn && typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(pattern);
}

export const feedback = {
  flip() {
    tone(540, 0, 0.05, { type: "triangle", gain: 0.035 });
  },
  match() {
    tone(659, 0, 0.13, { gain: 0.06 });
    tone(880, 0.08, 0.18, { gain: 0.06 });
    vibrate(18);
  },
  mismatch() {
    tone(240, 0, 0.16, { gain: 0.04, endFrequency: 190 });
    vibrate([8, 40, 8]);
  },
  win() {
    [523, 659, 784, 1047].forEach((frequency, i) => tone(frequency, i * 0.09, 0.22, { gain: 0.06 }));
    vibrate([25, 50, 25]);
  },
  timeUp() {
    tone(330, 0, 0.25, { gain: 0.05, endFrequency: 220 });
    vibrate(60);
  },
};

export const supportsVibration = typeof navigator !== "undefined" && "vibrate" in navigator;
