/**
 * Retours sensoriels facultatifs après une action réussie.
 * Ils doublent toujours un message visible + annoncé (jamais seuls).
 */
let audioCtx = null;

export const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** Deux notes courtes et douces, montantes (≈ 0,3 s). */
export function playChime() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    audioCtx ??= new Ctx();
    if (audioCtx.state === "suspended") audioCtx.resume();
    const t = audioCtx.currentTime;
    [
      [587.33, 0],
      [880, 0.09],
    ].forEach(([freq, delay]) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, t + delay);
      gain.gain.exponentialRampToValueAtTime(0.05, t + delay + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + delay + 0.22);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start(t + delay);
      osc.stop(t + delay + 0.25);
    });
  } catch {
    /* audio indisponible : le message visible suffit */
  }
}

/** Vibration brève — désactivée si l'utilisateur préfère réduire les animations. */
export function buzz() {
  if (prefersReducedMotion()) return;
  try {
    navigator.vibrate?.(28);
  } catch {
    /* ignore */
  }
}
