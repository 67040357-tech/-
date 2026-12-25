let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  frequency: number,
  duration: number,
  type: OscillatorType = 'sine',
  volume = 0.06,
  delay = 0
): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(frequency, start);

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(start);
  osc.stop(start + duration + 0.02);
}

export function playKeyTick(muted: boolean): void {
  if (muted) return;
  playTone(480, 0.04, 'triangle', 0.025);
}

export function playHintChime(muted: boolean): void {
  if (muted) return;
  playTone(587.33, 0.14, 'sine', 0.055, 0);
  playTone(880, 0.22, 'sine', 0.05, 0.07);
}

export function playCorrectSound(muted: boolean): void {
  if (muted) return;
  playTone(523.25, 0.18, 'sine', 0.06, 0);
  playTone(659.25, 0.18, 'sine', 0.06, 0.08);
  playTone(783.99, 0.3, 'sine', 0.065, 0.16);
}

export function playWrongSound(muted: boolean): void {
  if (muted) return;
  playTone(220, 0.14, 'triangle', 0.06, 0);
  playTone(174.61, 0.22, 'triangle', 0.055, 0.09);
}

export function playSessionComplete(muted: boolean): void {
  if (muted) return;
  playTone(523.25, 0.16, 'sine', 0.055, 0);
  playTone(659.25, 0.16, 'sine', 0.055, 0.1);
  playTone(783.99, 0.18, 'sine', 0.055, 0.2);
  playTone(1046.5, 0.38, 'sine', 0.065, 0.3);
}

export function speakWord(word: string): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(word);
    utterance.lang = 'en-US';
    utterance.rate = 0.9;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Browser speech synthesis unavailable
  }
}
