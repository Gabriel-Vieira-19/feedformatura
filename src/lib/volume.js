/*
  Volume de áudio e vídeo. Em Android e computador basta `element.volume`. O iPhone ignora essa propriedade,
  então lá o volume do vídeo passa por um ganho do Web Audio. A música (de outro site) não passa por isso:
  no iPhone o volume dela é o dos botões do aparelho.
*/
export const canSetVolume = (() => {
  try { const a = new Audio(); a.volume = 0.5; return a.volume === 0.5; } catch { return false; }
})();

let context = null;
const gains = new WeakMap();

/** Ajusta o volume (0 a 1) de um <video> ou <audio> do mesmo site. */
/** Dá para mudar o volume por código (direto ou pelo Web Audio)? Só é falso em navegadores sem nenhum dos dois. */
export const canMixVolume = canSetVolume || (typeof window !== "undefined" && Boolean(window.AudioContext || window.webkitAudioContext));

/** force: cria o ganho já, dentro de um toque (o iPhone só libera o áudio assim), mesmo com volume 1. */
export function setElementVolume(element, value, force = false) {
  const v = Math.min(1, Math.max(0, Number(value)));
  if (!Number.isFinite(v)) return;
  if (canSetVolume) { element.volume = v; return; }
  if (v >= 1 && !force && !gains.has(element)) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    context = context || new AC();
    context.resume?.();
    let gain = gains.get(element);
    if (!gain) {
      const source = context.createMediaElementSource(element);
      gain = context.createGain();
      source.connect(gain);
      gain.connect(context.destination);
      gains.set(element, gain);
    }
    gain.gain.value = v;
  } catch { /* sem suporte: fica no volume do aparelho */ }
}
