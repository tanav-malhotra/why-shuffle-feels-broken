let audioCtx: AudioContext | null = null;
let enabled = false;

export function isSoundEnabled(): boolean {
  return enabled;
}

export function setSoundEnabled(next: boolean): void {
  enabled = next;
  if (enabled && !audioCtx && typeof window !== "undefined") {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (Ctx) {
      audioCtx = new Ctx();
    }
  }
  if (enabled && audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
}

export function playTone(freq: number, duration = 0.06, type: OscillatorType = "triangle", gainLevel = 0.08): void {
  if (!enabled || !audioCtx) return;
  try {
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainLevel, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  } catch {
    return;
  }
}

export function playClick(): void {
  playTone(620, 0.032, "sine", 0.055);
}

export function playClash(): void {
  playTone(190, 0.09, "sawtooth", 0.05);
}

export function playFlip(isHeads: boolean): void {
  playTone(isHeads ? 540 : 390, 0.045, "triangle", 0.06);
}
