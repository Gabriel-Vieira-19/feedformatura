/*
  Ícone de perfil, montado em SVG: uma inicial, duas iniciais ou só um desenho.
  O usuário escolhe estilo, fonte, cor do desenho e cor do fundo, sempre entre opções que combinam com a festa (todas as cores combinam com todas).
*/

export const AVATAR_BGS = [
  { id: "vinho", label: "Vinho", hex: "#8a1428" },
  { id: "bordo", label: "Bordô", hex: "#4a0a18" },
  { id: "ameixa", label: "Ameixa", hex: "#5b1f45" },
  { id: "grafite", label: "Grafite", hex: "#2a1a1d" },
  { id: "rose", label: "Rosé", hex: "#c8a09e" },
  { id: "ouro", label: "Dourado", hex: "#c9a063" },
  { id: "creme", label: "Creme", hex: "#f4e2cf" },
  { id: "branco", label: "Branco", hex: "#fff8f0" },
];

export const AVATAR_FGS = [
  { id: "creme", label: "Creme", hex: "#fbead6" },
  { id: "branco", label: "Branco", hex: "#ffffff" },
  { id: "ouro", label: "Dourado", hex: "#e2bd7e" },
  { id: "rose", label: "Rosé", hex: "#e8b4b8" },
  { id: "vinho", label: "Vinho", hex: "#7a1226" },
  { id: "bordo", label: "Bordô escuro", hex: "#230209" },
  { id: "ameixa", label: "Ameixa", hex: "#5b1f45" },
  { id: "grafite", label: "Grafite", hex: "#2a1a1d" },
];

// cap = altura da letra maiúscula (só para o caso de a medição não estar disponível)
export const AVATAR_FONTS = [
  { id: "classica", label: "Clássica", css: "'Cinzel', 'Trajan Pro', Georgia, serif", weight: 700, style: "normal", cap: 0.7 },
  { id: "elegante", label: "Elegante", css: "'Playfair Display', Georgia, serif", weight: 800, style: "italic", cap: 0.708 },
  { id: "editorial", label: "Editorial", css: "'DM Serif Display', Georgia, serif", weight: 400, style: "normal", cap: 0.7 },
  { id: "moderna", label: "Moderna", css: "'Montserrat', system-ui, sans-serif", weight: 800, style: "normal", cap: 0.7 },
  { id: "destaque", label: "Destaque", css: "'Abril Fatface', Georgia, serif", weight: 400, style: "normal", cap: 0.7 },
  { id: "manuscrita", label: "Manuscrita", css: "'Dancing Script', cursive", weight: 700, style: "normal", cap: 0.6 },
  { id: "impacto", label: "Impacto", css: "'Bebas Neue', Impact, sans-serif", weight: 400, style: "normal", cap: 0.7 },
];

/* ---------- medição real da letra (para o desenho se encaixar em qualquer fonte) ---------- */

let measureCtx = null;
const metricCache = new Map();
function fontsReady(font) {
  try { return document.fonts.check(`${font.style} ${font.weight} 20px ${font.css}`); } catch { return true; }
}
function inkMetrics(letters, font) {
  const key = `${font.id}|${letters}|${fontsReady(font) ? 1 : 0}`;
  if (metricCache.has(key)) return metricCache.get(key);
  let m;
  try {
    measureCtx = measureCtx || document.createElement("canvas").getContext("2d");
    measureCtx.font = `${font.style} ${font.weight} 100px ${font.css}`;
    measureCtx.textAlign = "left";
    measureCtx.textBaseline = "alphabetic";
    const t = measureCtx.measureText(letters);
    m = { l: t.actualBoundingBoxLeft, r: t.actualBoundingBoxRight, a: t.actualBoundingBoxAscent };
    if (!(m.r + m.l > 1) || !(m.a > 1)) throw new Error("sem medida");
  } catch {
    m = { l: 0, r: letters.length * 72, a: font.cap * 100 };
  }
  metricCache.set(key, m);
  return m;
}

/** Encaixa as letras numa caixa (maxW x maxH) centrada em (cx, cy), medindo a tinta de verdade. */
function fitLetters(letters, font, { cx, cy, maxW, maxH, maxFs = 200 }, fill, halo) {
  const m = inkMetrics(letters, font);
  const inkW = m.r + m.l, inkH = m.a;
  const fs = Math.min(maxFs, 100 * Math.min(maxW / inkW, maxH / inkH));
  const k = fs / 100;
  const w = inkW * k, h = inkH * k;
  const x = cx - ((m.r - m.l) / 2) * k;
  const base = cy + h / 2;
  const stroke = halo ? ` stroke="${halo}" stroke-width="${(fs * 0.09).toFixed(1)}" stroke-linejoin="round" paint-order="stroke"` : "";
  const svg = `<text x="${x.toFixed(2)}" y="${base.toFixed(2)}" text-anchor="start" fill="${fill}"${stroke} style="font-family:${font.css};font-weight:${font.weight};font-style:${font.style};font-size:${fs.toFixed(2)}px">${letters}</text>`;
  return { svg, box: { x0: cx - w / 2, x1: cx + w / 2, top: base - h, base, w, h, cx, cy } };
}

/* ---------- desenhos: cada um em grade 24x24 com a caixa que ocupa; o app centraliza e escala sozinho ---------- */

const solid = d => `<path d="${d}" fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>`;
const line = (d, w = 2) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const HEART = "M12 20s-7.5-4.6-9-9.3C2 7.5 4 5 6.8 5c1.9 0 3.2 1 5.2 3 2-2 3.3-3 5.2-3C20 5 22 7.5 21 10.7 19.5 15.4 12 20 12 20Z";
// formas da biblioteca Lucide (licença ISC) para coroa e estrela
const CROWN = "M11.562 3.266a.5.5 0 0 1 .876 0L15.39 8.87a1 1 0 0 0 1.516.294L21.183 5.5a.5.5 0 0 1 .798.519l-2.834 10.246a1 1 0 0 1-.956.734H5.81a1 1 0 0 1-.957-.734L2.02 6.02a.5.5 0 0 1 .798-.519l4.276 3.664a1 1 0 0 0 1.516-.294z";
const STAR = "M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z";

// box = [x0, y0, x1, y1] da tinta; size = tamanho final (em 100) da maior dimensão
const DRAWINGS = {
  // o capelo preferido: tábua em losango, copa e borla do lado direito
  cap:   { box: [2, 4, 22.6, 19.6], size: 66, body: () => `<path d="M12 4 2 9l10 5 10-5-10-5Z" fill="currentColor"/>${line("M6 11.5V16c0 1.4 2.7 3 6 3s6-1.6 6-3v-4.5", 1.8)}${line("M21 9.5V15", 1.8)}<circle cx="21" cy="16.6" r="1.2" fill="currentColor"/>` },
  heart: { box: [2, 5, 22, 20], size: 64, body: () => `<path fill="currentColor" d="${HEART}"/>` },
  crown: { box: [2, 3, 22, 21.5], size: 64, body: () => solid(CROWN) + line("M5 21h14", 2.2) },
  star:  { box: [2, 2, 22, 21.5], size: 64, body: () => solid(STAR) },
  // diploma: folha com linhas de texto e selo com fitas
  diploma: { box: [2, 4, 22, 22.4], size: 64, body: bg => `<rect x="2.6" y="4.6" width="18.8" height="12.6" rx="2.2" fill="currentColor"/>${line("M6.5 9h11", 1.6).replace("currentColor", bg)}${line("M6.5 12.5h5.5", 1.6).replace("currentColor", bg)}<path d="M14.900 18.400l-1.300 4 3.400-1.800 3.400 1.800-1.300-4Z" fill="currentColor"/><circle cx="17" cy="16.6" r="3.1" fill="currentColor" stroke="${bg}" stroke-width="1.4"/>` },
  // troféu: taça com alças, haste e base
  trophy: { box: [2.5, 2, 21.5, 22], size: 64, body: () => `<path d="M7 3h10v6.2a5 5 0 0 1-10 0Z" fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/>${line("M7 5H4v1.6A3.4 3.4 0 0 0 7.4 10", 1.8)}${line("M17 5h3v1.6a3.4 3.4 0 0 1-3.4 3.4", 1.8)}<path d="M10.6 13.6h2.8V18h-2.8z" fill="currentColor"/><rect x="7.5" y="18" width="9" height="3.4" rx="1.2" fill="currentColor"/>` },
  // taça de brinde
  wine: { box: [5.6, 2, 18.4, 22], size: 64, body: () => `<path d="M6.5 3h11c.3 5.4-1.8 8.6-5.5 8.9C8.3 11.600 6.200 8.400 6.500 3Z" fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/>${line("M12 12v8.6", 2)}${line("M8 21.2h8", 2.2)}` },
  // medalha: fita e disco com anel
  medal: { box: [5.5, 2, 18.5, 22], size: 64, body: bg => `<path d="M7.200 2.500h3.800l2.200 6.800-3.300 1.200Z M16.800 2.500H13l-2.200 6.800 3.300 1.200Z" fill="currentColor"/><circle cx="12" cy="15.600" r="6" fill="currentColor"/><circle cx="12" cy="15.600" r="3.300" fill="none" stroke="${bg}" stroke-width="1.500"/>` },
  // joia lapidada
  gem: { box: [2, 3, 22, 22], size: 64, body: bg => `<path d="M6.500 3h11L22 9.200 12 22 2 9.200Z" fill="currentColor" stroke="currentColor" stroke-width="1.200" stroke-linejoin="round"/>${line("M2.500 9.200h19M10.200 3 8 9.200l4 12.300 4-12.300L13.800 3", 1.300).replace("currentColor", bg)}` },
  // fones de ouvido
  headphones: { box: [2.5, 3, 21.5, 21], size: 64, body: () => `${line("M4.500 15v-3a7.500 7.500 0 0 1 15 0v3", 2.200)}<rect x="2.500" y="13.500" width="5" height="7.500" rx="2" fill="currentColor"/><rect x="16.500" y="13.500" width="5" height="7.500" rx="2" fill="currentColor"/>` },
  // foto instantânea
  polaroid: { box: [4, 2.5, 20, 21.5], size: 64, body: bg => `<rect x="4" y="2.500" width="16" height="19" rx="2.200" fill="currentColor"/><rect x="6.500" y="5" width="11" height="10.500" rx="1" fill="${bg}"/><path d="M6.500 15.500l3.300-4.300 2.400 2.900 1.900-2 3.400 3.400Z" fill="currentColor"/><circle cx="14.800" cy="8.600" r="1.400" fill="currentColor"/>` },
};

export const AVATAR_SYMBOLS = [
  { id: "cap", label: "Capelo" },
  { id: "heart", label: "Coração" },
  { id: "crown", label: "Coroa" },
  { id: "star", label: "Estrela" },
  { id: "diploma", label: "Diploma" },
  { id: "trophy", label: "Troféu" },
  { id: "wine", label: "Taça" },
  { id: "medal", label: "Medalha" },
  { id: "gem", label: "Joia" },
  { id: "headphones", label: "Fones" },
  { id: "polaroid", label: "Foto" },
];

function drawing(id, fg, bg) {
  const d = DRAWINGS[id] || DRAWINGS.cap;
  const [x0, y0, x1, y1] = d.box;
  const k = d.size / Math.max(x1 - x0, y1 - y0);
  const tx = 50 - ((x0 + x1) / 2) * k, ty = 50 - ((y0 + y1) / 2) * k;
  return `<g transform="translate(${n(tx)} ${n(ty)}) scale(${n(k)})" style="color:${fg}">${d.body(bg)}</g>`;
}

const n = v => Number(v).toFixed(2);

export const DEFAULT_AVATAR = Object.freeze({ layout: "text", chars: 1, font: "classica", icon: "cap", fg: "creme", bg: "vinho" });

const find = (list, id) => list.find(i => i.id === id) || list[0];

/** Letras do nome: 1 = primeira letra; 2 = primeira letra do primeiro e do segundo nome (ignora "de", "da", "e"...). */
export function avatarLetters(name, chars = 1) {
  const words = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "?";
  const small = new Set(["de", "da", "do", "dos", "das", "e"]);
  const main = words.filter((w, i) => i === 0 || !small.has(w.toLowerCase()));
  const first = [...main[0]][0] || "?";
  const second = main[1] ? [...main[1]][0] : "";
  return (Number(chars) === 2 ? first + second : first).toLocaleUpperCase("pt-BR");
}

function luminance(hex) {
  const n = parseInt(hex.slice(1), 16);
  const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f((n >> 16) & 255) + 0.7152 * f((n >> 8) & 255) + 0.0722 * f(n & 255);
}
/** Contraste entre duas cores (1 a 21). Abaixo de ~2,6 o desenho fica difícil de ver. */
export function avatarContrast(fgId, bgId) {
  const a = luminance(find(AVATAR_FGS, fgId).hex) + 0.05;
  const b = luminance(find(AVATAR_BGS, bgId).hex) + 0.05;
  return Math.max(a, b) / Math.min(a, b);
}
export const MIN_CONTRAST = 2.6;
export function bestForeground(bgId) {
  return AVATAR_FGS.map(f => ({ id: f.id, c: avatarContrast(f.id, bgId) })).sort((x, y) => y.c - x.c)[0].id;
}

/**
 * HTML do ícone. cfg = { layout: "text" | "symbol", chars: 1 | 2, font, icon, fg, bg }; name = nome da pessoa (para as letras).
 * Ícones salvos antes com "letra + desenho" (layout "hat") aparecem como letra.
 */
export function avatarHtml(cfg = {}, name = "", extraClass = "") {
  const c = { ...DEFAULT_AVATAR, ...Object.fromEntries(Object.entries(cfg).filter(([, v]) => v != null)) };
  const fg = find(AVATAR_FGS, c.fg).hex;
  const bg = find(AVATAR_BGS, c.bg).hex;
  const font = find(AVATAR_FONTS, c.font);
  let inner;
  if (c.layout === "symbol") {
    inner = drawing(c.icon, fg, bg);
  } else {
    const letters = avatarLetters(name, c.chars);
    const two = letters.length > 1;
    inner = fitLetters(letters, font, { cx: 50, cy: 50, maxW: two ? 68 : 60, maxH: two ? 36 : 48, maxFs: 120 }, fg, null).svg;
  }
  const data = escapeAttr(JSON.stringify({ c, name }));
  return `<span class="avatar ${extraClass}" data-av="${data}" style="background-color:${bg}"><svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">${inner}</svg></span>`;
}

const escapeAttr = v => String(v).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

/* Quando as fontes do ícone terminam de carregar, refaz os ícones já na tela (a medição muda com a fonte real). */
export function refreshAvatars(root = document) {
  root.querySelectorAll?.(".avatar[data-av]").forEach(el => {
    try {
      const { c, name } = JSON.parse(el.getAttribute("data-av"));
      const extra = [...el.classList].filter(k => k !== "avatar").join(" ");
      const tmp = document.createElement("div");
      tmp.innerHTML = avatarHtml(c, name, extra);
      const fresh = tmp.firstElementChild;
      el.style.backgroundColor = fresh.style.backgroundColor;
      el.innerHTML = fresh.innerHTML;
    } catch { /* ícone mantido como estava */ }
  });
}
if (typeof document !== "undefined" && document.fonts) {
  AVATAR_FONTS.forEach(f => document.fonts.load(`${f.style} ${f.weight} 40px ${f.css}`, "AGMW").catch(() => {}));
  document.fonts.addEventListener?.("loadingdone", () => { metricCache.clear(); refreshAvatars(); });
}

/** Pega as colunas de avatar de uma linha (perfil ou publicação). */
export function avatarFromRow(row = {}) {
  return { layout: row.avatar_layout, chars: row.avatar_chars, font: row.avatar_font, icon: row.avatar_icon, fg: row.avatar_fg, bg: row.avatar_color };
}
