let context: AudioContext | undefined;

/** Browsers only allow sound after a click, so call this from the Start button. */
export function unlockAudio() {
  context ??= new AudioContext();
  void context.resume();
}

export function playChime() {
  if (context?.state !== "running") return;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.frequency.value = 880;
  gain.gain.setValueAtTime(0.2, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 1);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start();
  oscillator.stop(context.currentTime + 1);
}