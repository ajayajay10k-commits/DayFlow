let audio;

// Browsers require a user gesture before audio can play.
export function unlockTimerSound() {
  try {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    audio ||= new Audio();
    if (audio.state === "suspended") void audio.resume().catch(() => {});
  } catch {}
}

export function timerSound(previous, remaining) {
  if (!audio || audio.state !== "running" || previous === remaining ||
      remaining < 0 || remaining > 3 || remaining >= previous) return;
  try {
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    const now = audio.currentTime;
    oscillator.frequency.value = remaining === 0 ? 880 : 620;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.06, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + (remaining === 0 ? 0.25 : 0.10));
    oscillator.connect(gain);
    gain.connect(audio.destination);
    oscillator.start(now);
    oscillator.stop(now + 0.27);
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
  } catch {}
}
