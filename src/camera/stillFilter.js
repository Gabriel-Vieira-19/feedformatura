import { filtrosConfig } from "./filtrosConfig.js";

/*
  Aplica um filtro de cor numa foto que já existe (rascunho), com as mesmas contas do shader da câmera
  (StageRenderer.js), só que no processador. Vídeos e boomerangs não passam por aqui.
*/

const MAX_SIDE = 2048;
const clamp01 = v => (v < 0 ? 0 : v > 1 ? 1 : v);
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (e0, e1, x) => { const t = clamp01((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };

const DEFAULTS = { brightness: 0, contrast: 1, saturation: 1, temperature: 0, fade: 0, vignette: 0, grain: 0, tintAmount: 0, tint: [1, 1, 1], invert: 0, split: 0, splitShadow: [0.5, 0.5, 0.5], splitHigh: [0.5, 0.5, 0.5], duo: 0, duoA: [0, 0, 0], duoB: [1, 1, 1] };

export const stillPresets = () => filtrosConfig.colorPresets;

function loadImage(blob) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const image = new Image();
    image.onload = () => { URL.revokeObjectURL(url); resolve(image); };
    image.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Não foi possível abrir a foto.")); };
    image.src = url;
  });
}

/** Devolve um JPEG novo com o filtro `presetId`. "original" devolve a própria foto. */
export async function applyStillFilter(blob, presetId) {
  const preset = stillPresets().find(item => item.id === presetId);
  if (!preset || presetId === "original") return blob;
  const p = { ...DEFAULTS, ...preset.params };
  const image = await loadImage(blob);
  const k = Math.min(1, MAX_SIDE / Math.max(image.naturalWidth, image.naturalHeight));
  const w = Math.max(1, Math.round(image.naturalWidth * k));
  const h = Math.max(1, Math.round(image.naturalHeight * k));
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(image, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h);
  const px = data.data;
  for (let y = 0; y < h; y += 1) {
    const vy = y / h;
    for (let x = 0; x < w; x += 1) {
      const i = (y * w + x) * 4;
      let r = px[i] / 255, g = px[i + 1] / 255, b = px[i + 2] / 255;
      r += p.temperature * 0.10; g += p.temperature * 0.025; b -= p.temperature * 0.10;
      r = mix(r, r * p.tint[0], p.tintAmount); g = mix(g, g * p.tint[1], p.tintAmount); b = mix(b, b * p.tint[2], p.tintAmount);
      r += p.brightness; g += p.brightness; b += p.brightness;
      r = (r - 0.5) * p.contrast + 0.5; g = (g - 0.5) * p.contrast + 0.5; b = (b - 0.5) * p.contrast + 0.5;
      const luma = r * 0.2126 + g * 0.7152 + b * 0.0722;
      r = mix(luma, r, p.saturation); g = mix(luma, g, p.saturation); b = mix(luma, b, p.saturation);
      const l2 = r * 0.2126 + g * 0.7152 + b * 0.0722;
      if (p.split > 0) {
        const t = smooth(0.15, 0.85, l2);
        r = mix(r, r * mix(p.splitShadow[0], p.splitHigh[0], t) * 2, p.split);
        g = mix(g, g * mix(p.splitShadow[1], p.splitHigh[1], t) * 2, p.split);
        b = mix(b, b * mix(p.splitShadow[2], p.splitHigh[2], t) * 2, p.split);
      }
      if (p.duo > 0) {
        const t = clamp01(l2);
        r = mix(r, mix(p.duoA[0], p.duoB[0], t), p.duo);
        g = mix(g, mix(p.duoA[1], p.duoB[1], t), p.duo);
        b = mix(b, mix(p.duoA[2], p.duoB[2], t), p.duo);
      }
      r = Math.max(r, p.fade); g = Math.max(g, p.fade); b = Math.max(b, p.fade);
      if (p.vignette > 0) {
        const d = Math.hypot(x / w - 0.5, vy - 0.5);
        const v = 1 - p.vignette * smooth(0.32, 0.85, d);
        r *= v; g *= v; b *= v;
      }
      if (p.grain > 0) {
        const n = (Math.sin((x * 12.9898 + y * 78.233)) * 43758.5453) % 1;
        const noise = (n < 0 ? n + 1 : n) - 0.5;
        r += noise * p.grain; g += noise * p.grain; b += noise * p.grain;
      }
      r = clamp01(r); g = clamp01(g); b = clamp01(b);
      if (p.invert > 0) { r = mix(r, 1 - r, p.invert); g = mix(g, 1 - g, p.invert); b = mix(b, 1 - b, p.invert); }
      px[i] = r * 255; px[i + 1] = g * 255; px[i + 2] = b * 255;
    }
  }
  ctx.putImageData(data, 0, 0);
  return new Promise((resolve, reject) => canvas.toBlob(result => (result ? resolve(result) : reject(new Error("Não foi possível gerar a imagem."))), "image/jpeg", filtrosConfig.render.jpegQuality));
}
