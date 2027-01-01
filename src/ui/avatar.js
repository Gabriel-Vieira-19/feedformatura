/*
  Ícone de perfil, montado em SVG: letra(s), símbolo, ou letra "vestindo" um chapéu (capelo, coroa...).
  O usuário escolhe estilo, fonte, cor do desenho e cor do fundo, sempre entre opções que combinam com a festa.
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

/* ---------- desenhos, todos em coordenadas de 100x100 ---------- */

const n = v => Number(v).toFixed(2);

// brilho de 4 pontas (côncavo), centrado em (x, y) com raio r
const sparkle = (x, y, r) => {
  const k = r * 0.16;
  return `<path d="M${n(x)} ${n(y - r)}C${n(x + k)} ${n(y - k)} ${n(x + k)} ${n(y - k)} ${n(x + r)} ${n(y)}C${n(x + k)} ${n(y + k)} ${n(x + k)} ${n(y + k)} ${n(x)} ${n(y + r)}C${n(x - k)} ${n(y + k)} ${n(x - k)} ${n(y + k)} ${n(x - r)} ${n(y)}C${n(x - k)} ${n(y - k)} ${n(x - k)} ${n(y - k)} ${n(x)} ${n(y - r)}Z"/>`;
};

// estrela de 5 pontas centrada em (0,0), raio externo R (cantos arredondados via stroke)
function starPath(R, inner = 0.46) {
  const pts = [];
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 === 0 ? R : R * inner;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    pts.push(`${n(r * Math.cos(a))} ${n(r * Math.sin(a))}`);
  }
  return `M${pts.join("L")}Z`;
}

// ramos de louro: um de cada lado do centro, com caule em arco e folhas dos dois lados do caule
function laurel(R, cx = 50, cy = 50) {
  let out = "";
  for (const side of [-1, 1]) {
    const from = 28, to = 150; // graus medidos a partir de "para baixo"
    const at = deg => { const t = (deg * Math.PI) / 180; return [cx + side * R * Math.sin(t), cy + R * Math.cos(t)]; };
    const stem = [];
    for (let d = from; d <= to; d += 6) stem.push(at(d).map(n).join(" "));
    out += `<path d="M${stem.join("L")}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`;
    const steps = 6;
    for (let i = 0; i < steps; i += 1) {
      const t = i / (steps - 1);
      const deg = from + 6 + t * (to - from - 16);
      const [x, y] = at(deg);
      const phi = (deg * Math.PI) / 180;
      const theta = (Math.atan2(side * Math.cos(phi), Math.sin(phi)) * 180) / Math.PI;
      const k = 1 - t * 0.3;
      const len = 7.2 * k, wid = 3.1 * k;
      for (const s2 of [-1, 1]) {
        out += `<ellipse cx="0" cy="0" rx="${n(wid)}" ry="${n(len)}" transform="translate(${n(x)} ${n(y)}) rotate(${n(theta + s2 * 34)}) translate(0 ${n(-len * 0.92)})"/>`;
      }
    }
  }
  return `<g fill="currentColor">${out}</g>`;
}

/* capelo (o desenho preferido): tábua em losango, copa e borla com bolinha */
const CAP = {
  w: 44, cy: 3.5,
  body: bg => `<g fill="currentColor" stroke="${bg}" stroke-width="2.4" stroke-linejoin="round" style="paint-order:stroke">
    <path d="M-10 0V9C-10 12.2-5.5 14.5 0 14.5S10 12.2 10 9V0Z"/>
    <path d="M0-10-22 0 0 10 22 0Z"/>
    <path d="M22 0V11" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" style="paint-order:normal"/>
    <circle cx="22" cy="13.2" r="2.3" stroke-width="1.6"/>
  </g>`,
};

const HEART = "M12 20s-7.5-4.6-9-9.3C2 7.5 4 5 6.8 5c1.9 0 3.2 1 5.2 3 2-2 3.3-3 5.2-3C20 5 22 7.5 21 10.7 19.5 15.4 12 20 12 20Z";

// Formas da biblioteca Lucide (licença ISC), preenchidas para combinar com o estilo sólido
const P = {
  crown: "M11.562 3.266a.5.5 0 0 1 .876 0L15.39 8.87a1 1 0 0 0 1.516.294L21.183 5.5a.5.5 0 0 1 .798.519l-2.834 10.246a1 1 0 0 1-.956.734H5.81a1 1 0 0 1-.957-.734L2.02 6.02a.5.5 0 0 1 .798-.519l4.276 3.664a1 1 0 0 0 1.516-.294z",
  star: "M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z",
  sparkles: "M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z",
  camera: "M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z",
};

const solid = d => `<path d="${d}" fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>`;
const grid24 = (body, fg, scale = 2.7) => `<g transform="translate(${n(50 - 12 * scale)} ${n(50 - 12 * scale)}) scale(${scale})" style="color:${fg}">${body}</g>`;

/** Símbolos inteiros (estilo "Só desenho"), já centrados. */
const SYMBOLS = {
  cap:     (fg, bg) => `<g transform="translate(50 ${n(50 - CAP.cy * 1.55)}) rotate(-7) scale(1.55)" style="color:${fg}">${CAP.body(bg)}</g>`,
  heart:   fg => grid24(`<path fill="currentColor" d="${HEART}"/>`, fg, 2.8),
  crown:   fg => grid24(solid(P.crown) + `<path d="M5 21h14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>`, fg),
  star:    fg => grid24(solid(P.star), fg, 2.8),
  spark:   fg => grid24(solid(P.sparkles) + `<path d="M20 3v4M22 5h-4M4 17v2M5 18H3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>`, fg),
  laurel:  fg => `<g style="color:${fg}">${laurel(34)}</g><g style="color:${fg}" fill="currentColor">${sparkle(50, 50, 13)}</g>`,
  compass: fg => `<g transform="translate(50 50)" style="color:${fg}" fill="currentColor"><path d="M0-40 5.5-5.5 40 0 5.5 5.5 0 40-5.5 5.5-40 0-5.5-5.5Z"/></g><g style="color:${fg}" fill="currentColor">${sparkle(24, 24, 6.5)}${sparkle(77, 77, 6.5)}</g>`,
  camera:  (fg, bg) => grid24(solid(P.camera) + `<circle cx="12" cy="13.5" r="3.8" fill="${bg}"/><circle cx="12" cy="13.5" r="1.9" fill="currentColor"/>`, fg),
  note:    fg => grid24(`<path d="M9 18V5l12-2v13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="6" cy="18" r="3.2" fill="currentColor"/><circle cx="18" cy="16" r="3.2" fill="currentColor"/><path d="M9 8.5l12-2" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>`, fg),
};

/**
 * Emblemas que "vestem" a letra. Cada um recebe a caixa medida da letra e desenha ancorado nela,
 * devolvendo também a caixa que ocupa, para o conjunto ser recentrado no círculo.
 */
const EMBLEMS = {
  cap: {
    letter: { maxW: 44, maxH: 38, cx: 52, cy: 62 },
    draw(box, fg, bg) {
      const Wt = Math.min(54, Math.max(38, box.w * 1.08));
      const k = Wt / CAP.w;
      const x = box.x0 + box.w * 0.46, y = box.top + 0.3 * box.h - 14.5 * k;
      return {
        svg: `<g transform="translate(${n(x)} ${n(y)}) rotate(-13) scale(${n(k)})" style="color:${fg}">${CAP.body(bg)}</g>`,
        box: { x0: x - Wt / 2 - 2, x1: x + Wt / 2 + 3, top: y - 12 * k, base: y + 16 * k },
      };
    },
  },
  crown: {
    letter: { maxW: 44, maxH: 36, cx: 50, cy: 64 },
    draw(box, fg, bg) {
      const Wt = Math.min(42, Math.max(30, box.w * 0.85));
      const k = Wt / 20, x = box.cx + box.w * 0.03, y = box.top + 0.22 * box.h - 7.5 * k;
      // coroa + faixa separada por um respiro; o recorte na cor do fundo separa do texto
      return {
        svg: `<g transform="translate(${n(x)} ${n(y)}) rotate(6) scale(${n(k)}) translate(-12 -10.5)" style="color:${fg};paint-order:stroke" fill="currentColor" stroke="${bg}" stroke-width="${n(2.4 / k)}" stroke-linejoin="round"><path d="${P.crown}"/></g>`,
        box: { x0: x - Wt / 2, x1: x + Wt / 2, top: y - 8 * k, base: y + 8 * k },
      };
    },
  },
  laurel: {
    letter: { maxW: 40, maxH: 28, cx: 50, cy: 50 },
    behind: fg => `<g style="color:${fg}">${laurel(37)}</g>`,
  },
  compass: {
    letter: { maxW: 36, maxH: 28, cx: 50, cy: 50 },
    behind: fg => `<g transform="translate(50 50)" style="color:${fg}" fill="currentColor"><path d="M0-44 6-6 44 0 6 6 0 44-6 6-44 0-6-6Z"/></g><g style="color:${fg}" fill="currentColor">${sparkle(23, 24, 7)}${sparkle(77, 76, 7)}</g>`,
    halo: true,
  },
  spark: {
    letter: { maxW: 44, maxH: 38, cx: 47, cy: 60 },
    draw(box, fg, bg) {
      const R = box.h * 0.46;
      const x = box.x1 - R * 0.2, y = box.top - R * 0.25;
      const r2 = R * 0.34, x2 = box.x0 - r2 * 0.4, y2 = box.top - r2 * 0.2;
      return {
        svg: `<g style="color:${fg};paint-order:stroke" fill="currentColor" stroke="${bg}" stroke-width="2.4" stroke-linejoin="round">${sparkle(x, y, R)}${sparkle(x2, y2, r2)}</g>`,
        box: { x0: x2 - r2, x1: x + R, top: y - R, base: box.base },
      };
    },
  },
  star: {
    letter: { maxW: 26, maxH: 20, cx: 50, cy: 53 },
    behind: fg => `<g transform="translate(50 52)" style="color:${fg}" fill="currentColor" stroke="currentColor" stroke-width="5" stroke-linejoin="round"><path d="${starPath(35, 0.52)}"/></g>`,
    invert: true,
  },
};

export const AVATAR_HATS = [
  { id: "cap", label: "Capelo" },
  { id: "crown", label: "Coroa" },
  { id: "laurel", label: "Louro" },
  { id: "compass", label: "Bússola" },
  { id: "spark", label: "Brilho" },
  { id: "star", label: "Estrela" },
];
export const AVATAR_SYMBOLS = [
  { id: "cap", label: "Capelo" },
  { id: "heart", label: "Coração" },
  { id: "crown", label: "Coroa" },
  { id: "star", label: "Estrela" },
  { id: "spark", label: "Brilho" },
  { id: "laurel", label: "Louro" },
  { id: "compass", label: "Bússola" },
  { id: "camera", label: "Câmera" },
  { id: "note", label: "Música" },
];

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
 * HTML do ícone. cfg = { layout, chars, font, icon, fg, bg }; name = nome da pessoa (para as letras).
 */
export function avatarHtml(cfg = {}, name = "", extraClass = "") {
  const c = { ...DEFAULT_AVATAR, ...Object.fromEntries(Object.entries(cfg).filter(([, v]) => v != null)) };
  const fg = find(AVATAR_FGS, c.fg).hex;
  const bg = find(AVATAR_BGS, c.bg).hex;
  const font = find(AVATAR_FONTS, c.font);
  const letters = avatarLetters(name, c.chars);
  const two = letters.length > 1;
  let inner;
  if (c.layout === "symbol") {
    inner = (SYMBOLS[c.icon] || SYMBOLS.cap)(fg, bg);
  } else if (c.layout === "hat") {
    const e = EMBLEMS[c.icon] || EMBLEMS.cap;
    const L = e.letter;
    const maxW = two ? L.maxW * 1.28 : L.maxW;
    const maxH = two ? L.maxH * 0.86 : L.maxH;
    const fitted = fitLetters(letters, font, { cx: L.cx, cy: L.cy, maxW, maxH }, e.invert ? bg : fg, e.halo ? bg : null);
    let svg = (e.behind ? e.behind(fg) : "") + fitted.svg;
    if (e.draw) {
      const d = e.draw(fitted.box, fg, bg);
      svg += d.svg;
      const b = fitted.box;
      const x0 = Math.min(b.x0, d.box.x0), x1 = Math.max(b.x1, d.box.x1), top = Math.min(b.top, d.box.top), base = Math.max(b.base, d.box.base);
      svg = `<g transform="translate(${n(50 - (x0 + x1) / 2)} ${n(50 - (top + base) / 2)})">${svg}</g>`;
    }
    inner = svg;
  } else {
    inner = fitLetters(letters, font, { cx: 50, cy: 50, maxW: two ? 66 : 60, maxH: two ? 34 : 44, maxFs: 120 }, fg, null).svg;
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
