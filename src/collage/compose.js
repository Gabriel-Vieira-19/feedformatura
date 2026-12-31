import { getTheme } from "./layouts.js";
import { config } from "../config.js";

const FOOTER_TITLE = "Formatura";
const FOOTER_SUB = String(config.eventSubtitle || "").toUpperCase();

/*
  Desenha uma colagem em um canvas 2D. A mesma função serve para a prévia (escala pequena, com os
  quadros vazios) e para o arquivo final (escala 1, só com as fotos).
  photos: array do tamanho dos slots; cada item é uma imagem (ImageBitmap/HTMLImageElement) ou null.
*/

function roundedPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawCover(ctx, image, x, y, w, h, frame) {
  const iw = image.width || image.naturalWidth;
  const ih = image.height || image.naturalHeight;
  const zoom = Math.max(1, frame?.zoom || 1);
  const scale = Math.max(w / iw, h / ih) * zoom;
  const sw = w / scale, sh = h / scale;
  // o centro do recorte nunca sai da foto: o quadro sempre fica cheio
  const sx = Math.min(iw - sw, Math.max(0, (frame?.cx ?? 0.5) * iw - sw / 2));
  const sy = Math.min(ih - sh, Math.max(0, (frame?.cy ?? 0.5) * ih - sh / 2));
  ctx.drawImage(image, sx, sy, sw, sh, x, y, w, h);
}

/** Capelo de formatura em traço cheio, centrado em (cx, cy). */
function drawCap(ctx, cx, cy, size) {
  const u = size / 64;
  const P = (x, y) => [cx + (x - 32) * u, cy + (y - 32) * u];
  ctx.beginPath();
  let [x, y] = P(32, 9); ctx.moveTo(x, y);
  for (const [px, py] of [[3, 24], [32, 39], [61, 24]]) { [x, y] = P(px, py); ctx.lineTo(x, y); }
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  [x, y] = P(14, 33); ctx.moveTo(x, y);
  for (const [px, py] of [[32, 42.5], [50, 33], [50, 46], [32, 55], [14, 46]]) { [x, y] = P(px, py); ctx.lineTo(x, y); }
  ctx.closePath(); ctx.fill();
  ctx.lineWidth = 3.5 * u; ctx.lineCap = "round";
  ctx.beginPath(); [x, y] = P(57, 27); ctx.moveTo(x, y); [x, y] = P(57, 43); ctx.lineTo(x, y); ctx.stroke();
  ctx.beginPath(); [x, y] = P(57, 46); ctx.arc(x, y, 3.5 * u, 0, Math.PI * 2); ctx.fill();
}

/** Moldura fina dupla + cantos, na cor de borda do tema. */
function drawFrame(ctx, layout, theme) {
  ctx.save();
  ctx.strokeStyle = theme.edge;
  ctx.globalAlpha = 0.65;
  ctx.lineWidth = 3;
  roundedPath(ctx, 18, 18, layout.w - 36, layout.h - 36, 22);
  ctx.stroke();
  ctx.globalAlpha = 0.3;
  ctx.lineWidth = 2;
  roundedPath(ctx, 30, 30, layout.w - 60, layout.h - 60, 14);
  ctx.stroke();
  ctx.restore();
}

/** Rodapé: capelo, "Nossa Formatura" em itálico serifado e "9º e 3º ano" espaçado. */
function drawFooter(ctx, layout, theme) {
  const top = layout.h - layout.foot;
  const cx = layout.w / 2;
  ctx.save();
  ctx.fillStyle = theme.edge;
  ctx.strokeStyle = theme.edge;
  ctx.globalAlpha = 0.45;
  ctx.fillRect(cx - 120, top + 22, 240, 2);
  ctx.globalAlpha = 1;
  drawCap(ctx, cx, top + 66, 64);
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = theme.ink;
  const maxW = layout.w - 160; // margem para nada sair cortado, nem nas colagens estreitas
  ctx.font = 'italic 700 52px "Fraunces", "Iowan Old Style", Georgia, serif';
  ctx.fillText(FOOTER_TITLE, cx, top + 128, maxW);
  ctx.globalAlpha = 0.8;
  ctx.font = '600 22px "Hanken Grotesk", system-ui, sans-serif';
  if ("letterSpacing" in ctx) ctx.letterSpacing = "4px";
  ctx.fillText(FOOTER_SUB, cx + 2, top + 164, maxW);
  if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
  ctx.restore();
}

export function drawCollage(ctx, layout, themeId, photos, { scale = 1, showEmpty = false, activeIndex = -1, frames = [], adjustIndex = -1 } = {}) {
  const theme = getTheme(themeId);
  ctx.save();
  ctx.scale(scale, scale);
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, layout.w, layout.h);

  drawFrame(ctx, layout, theme);

  if (layout.matte) {
    // "Lembrança": papel claro com sombra suave atrás da foto, como uma foto revelada
    const slot = layout.slots[0];
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,.45)"; ctx.shadowBlur = 36; ctx.shadowOffsetY = 14;
    ctx.fillStyle = "#fbead6";
    roundedPath(ctx, slot.x - 36, slot.y - 36, slot.w + 72, slot.h + 36 + 92, 12);
    ctx.fill();
    ctx.restore();
  }

  layout.slots.forEach((slot, index) => {
    const image = photos[index];
    if (image) {
      ctx.save();
      roundedPath(ctx, slot.x, slot.y, slot.w, slot.h, layout.radius);
      ctx.clip();
      drawCover(ctx, image, slot.x, slot.y, slot.w, slot.h, frames[index]);
      ctx.restore();
      if (index === adjustIndex) {
        ctx.lineWidth = 8;
        ctx.strokeStyle = "#fbead6";
        roundedPath(ctx, slot.x + 4, slot.y + 4, slot.w - 8, slot.h - 8, layout.radius);
        ctx.stroke();
      } else if (!layout.matte) {
        ctx.lineWidth = 4;
        ctx.strokeStyle = theme.edge;
        roundedPath(ctx, slot.x, slot.y, slot.w, slot.h, layout.radius);
        ctx.stroke();
      }
    } else if (showEmpty) {
      ctx.fillStyle = theme.empty;
      roundedPath(ctx, slot.x, slot.y, slot.w, slot.h, layout.radius);
      ctx.fill();
      ctx.setLineDash([18, 14]);
      ctx.lineWidth = index === activeIndex ? 6 : 4;
      ctx.strokeStyle = theme.edge;
      ctx.globalAlpha = index === activeIndex ? 1 : 0.7;
      roundedPath(ctx, slot.x + 2, slot.y + 2, slot.w - 4, slot.h - 4, layout.radius);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
      // "+" no centro
      const cx = slot.x + slot.w / 2, cy = slot.y + slot.h / 2, arm = Math.min(slot.w, slot.h) * 0.11;
      ctx.lineCap = "round";
      ctx.lineWidth = Math.max(6, arm * 0.35);
      ctx.strokeStyle = theme.ink;
      ctx.beginPath();
      ctx.moveTo(cx - arm, cy); ctx.lineTo(cx + arm, cy);
      ctx.moveTo(cx, cy - arm); ctx.lineTo(cx, cy + arm);
      ctx.stroke();
    }
  });

  if (layout.foot) drawFooter(ctx, layout, theme);
  ctx.restore();
}

/** Posição de um toque (em px do elemento) -> índice do quadro, ou -1. */
export function hitSlot(layout, x, y, displayWidth) {
  const k = layout.w / displayWidth;
  const px = x * k, py = y * k;
  return layout.slots.findIndex(s => px >= s.x && px <= s.x + s.w && py >= s.y && py <= s.y + s.h);
}

export function collageToBlob(layout, themeId, photos, frames = []) {
  const canvas = document.createElement("canvas");
  canvas.width = layout.w;
  canvas.height = layout.h;
  drawCollage(canvas.getContext("2d"), layout, themeId, photos, { scale: 1, showEmpty: false, frames });
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => (blob ? resolve({ blob, width: layout.w, height: layout.h }) : reject(new Error("Não foi possível montar a colagem."))), "image/jpeg", 0.92);
  });
}

export async function loadBitmap(blob) {
  if ("createImageBitmap" in window) {
    try { return await createImageBitmap(blob); } catch { /* cai para <img> */ }
  }
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } finally {
    // a imagem já foi decodificada; o objectURL pode ser liberado depois do desenho
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
}
