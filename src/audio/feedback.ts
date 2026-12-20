/**
 * Sound effects synthesised with the Web Audio API (no audio files to download
 * or license) plus optional vibration on supporting phones.
 */

let context: AudioContext | null = null;
let soundOn = true;
let hapticsOn = true;

export function setFeedbackPreferences(options: { sound: boolean; haptics: boolean }): void {
  soundOn = options.sound;
  hapticsOn = options.haptics;
}

function audio(): AudioContext | null {
  if (!soundOn || typeof window === "undefined") return null;
  if (!context) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    context = new Ctor();
  }
  if (context.state === "suspended") void context.resume();
  return context;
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
