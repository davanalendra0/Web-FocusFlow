const CHIME_FREQUENCY_HZ = 880;
const CHIME_PEAK_GAIN = 0.2;
const CHIME_MIN_GAIN = 0.001;
const CHIME_DURATION_SECONDS = 1;

let context: AudioContext | undefined;

const getAudioContextClass = (): typeof AudioContext | undefined => {
  if (typeof window === "undefined") return undefined;

  const webkitContext = (
    window as Window & { webkitAudioContext?: typeof AudioContext }
  ).webkitAudioContext;

  return window.AudioContext ?? webkitContext;
};

/** Browsers only allow sound after a click, so call this from the Start button. */
export function unlockAudio(): void {
  const AudioContextClass = getAudioContextClass();
  if (!AudioContextClass) return;

  try {
    context ??= new AudioContextClass();
    if (context.state !== "running") {
      void context.resume().catch(() => {});
    }
  } catch {
    context = undefined;
  }
}

export function playChime(): void {
  if (!context || context.state !== "running") return;

  try {
    const now = context.currentTime;
    const endAt = now + CHIME_DURATION_SECONDS;

    const oscillator = context.createOscillator();
    const gain = context.createGain();

    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(CHIME_FREQUENCY_HZ, now);

    gain.gain.setValueAtTime(CHIME_PEAK_GAIN, now);
    gain.gain.exponentialRampToValueAtTime(CHIME_MIN_GAIN, endAt);

    oscillator.connect(gain).connect(context.destination);

    oscillator.onended = () => {
      oscillator.disconnect();
      gain.disconnect();
    };

    oscillator.start(now);
    oscillator.stop(endAt);
  } catch {
    // Ignore audio playback errors in restricted browser environments.
  }
}