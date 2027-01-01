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

// cap = altura da letra maiúscula em relação ao tamanho da fonte (para centralizar na vertical)
export const AVATAR_FONTS = [
  { id: "classica", label: "Clássica", css: "'Cinzel', 'Trajan Pro', Georgia, serif", weight: 700, style: "normal", cap: 0.7 },
  { id: "elegante", label: "Elegante", css: "'Playfair Display', Georgia, serif", weight: 800, style: "italic", cap: 0.708 },
  { id: "editorial", label: "Editorial", css: "'DM Serif Display', Georgia, serif", weight: 400, style: "normal", cap: 0.7 },
  { id: "moderna", label: "Moderna", css: "'Montserrat', system-ui, sans-serif", weight: 800, style: "normal", cap: 0.7 },
  { id: "destaque", label: "Destaque", css: "'Abril Fatface', Georgia, serif", weight: 400, style: "normal", cap: 0.7 },
  { id: "manuscrita", label: "Manuscrita", css: "'Dancing Script', cursive", weight: 700, style: "normal", cap: 0.6 },
  { id: "impacto", label: "Impacto", css: "'Bebas Neue', Impact, sans-serif", weight: 400, style: "normal", cap: 0.7 },
];

/* ---------- desenhos (tudo em uma caixa de 100x100, centrado em 50,50) ---------- */

// brilho de 4 pontas centrado em (x, y) com raio r
const sparkle = (x, y, r) => {
  const n = v => v.toFixed(2);
  const k = r * 0.1;
  return `<path d="M${n(x)} ${n(y - r)}Q${n(x + k)} ${n(y - k)} ${n(x + r)} ${n(y)}Q${n(x + k)} ${n(y + k)} ${n(x)} ${n(y + r)}Q${n(x - k)} ${n(y + k)} ${n(x - r)} ${n(y)}Q${n(x - k)} ${n(y - k)} ${n(x)} ${n(y - r)}Z"/>`;
};

// folhas de louro: um ramo de cada lado, abrindo em volta do centro
function laurel(R = 36, cx = 50, cy = 50) {
  let out = "";
  for (const side of [-1, 1]) {
    for (let i = 0; i < 7; i += 1) {
      const a = i / 6;
      const deg = 222 + a * 104;
      const theta = deg * Math.PI / 180;
      const x = cx - side * R * Math.sin(theta);
      const y = cy - R * Math.cos(theta);
      const rot = -side * (deg - 270) + side * 24;
      const k = 1 - a * 0.3;
      out += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${(3.4 * k).toFixed(1)}" ry="${(8 * k).toFixed(1)}" transform="rotate(${rot.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
    }
  }
  return `<g>${out}</g>`;
}

const capShape = (bg, scale = 1) => `<g transform="scale(${scale})" fill="currentColor" stroke="${bg}" stroke-width="2.6" stroke-linejoin="round" style="paint-order:stroke">
  <path d="M-15 2V11Q0 19 15 11V2Z"/>
  <path d="M-28-3 0-15 28-3 0 10Z"/>
  <path d="M-21 0Q-25 6-24.5 11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" style="paint-order:normal"/>
  <path d="M-28.5 11h8l2 15h-12Z"/><circle cx="-24.5" cy="10.5" r="2.6"/>
</g>`;

const crownShape = (bg, scale = 1) => `<g transform="scale(${scale})" fill="currentColor" stroke="${bg}" stroke-width="2.6" stroke-linejoin="round" style="paint-order:stroke">
  <path d="M-22 9-26-9-12-1 0-15 12-1 26-9 22 9Z"/>
  <path d="M-27 14Q0 25 27 14" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" style="paint-order:normal"/>
  <g stroke="none">${sparkle(-26, -12, 4.2)}${sparkle(0, -19, 4.8)}${sparkle(26, -12, 4.2)}</g>
</g>`;

const compassShape = () => `<g fill="currentColor"><path d="M0-46 6-6 46 0 6 6 0 46-6 6-46 0-6-6Z"/>${sparkle(-34, -29, 8)}${sparkle(34, 31, 8)}</g>`;

/** Letra "vestindo" o emblema: letra e desenho se encaixam, com um recorte na cor do fundo no cruzamento. */
const EMBLEMS = {
  cap:     { letter: [55, 63, 46], draw: (bg, fg) => `<g transform="translate(44 34) rotate(-13)" style="color:${fg}">${capShape(bg, 1)}</g>` },
  crown:   { letter: [49, 64, 44], draw: (bg, fg) => `<g transform="translate(56 33) rotate(9)" style="color:${fg}">${crownShape(bg, 0.96)}</g>` },
  compass: { letter: [50, 50, 42], halo: true, behind: (bg, fg) => `<g transform="translate(50 50) scale(.9)" style="color:${fg}">${compassShape()}</g>` },
  spark:   { letter: [46, 58, 46], draw: (bg, fg) => `<g style="color:${fg};paint-order:stroke" fill="currentColor" stroke="${bg}" stroke-width="2.4">${sparkle(72, 30, 17)}${sparkle(26, 22, 6.5)}${sparkle(79, 70, 5)}</g>` },
  laurel:  { letter: [50, 51, 38], behind: (bg, fg) => `<g style="color:${fg}" fill="currentColor">${laurel(36)}</g>` },
};

/** Símbolos inteiros (estilo "Símbolo"), já centrados. */
const SYMBOLS = {
  cap:     fg => `<g transform="translate(50 45) rotate(-8) scale(1.5)" style="color:${fg}">${capShape("transparent")}</g>`,
  crown:   fg => `<g transform="translate(50 52) scale(1.55)" style="color:${fg}">${crownShape("transparent")}</g>`,
  compass: fg => `<g transform="translate(50 50) scale(.95)" style="color:${fg}">${compassShape()}</g>`,
  spark:   fg => `<g style="color:${fg}" fill="currentColor">${sparkle(50, 50, 32)}${sparkle(77, 25, 10)}${sparkle(24, 76, 8)}</g>`,
  laurel:  fg => `<g style="color:${fg}" fill="currentColor">${laurel(36)}${sparkle(50, 50, 15)}</g>`,
  heart:   fg => `<g transform="translate(19 20) scale(2.6)" style="color:${fg}"><path fill="currentColor" d="M12 20s-7.5-4.6-9-9.3C2 7.5 4 5 6.8 5c1.9 0 3.2 1 5.2 3 2-2 3.3-3 5.2-3C20 5 22 7.5 21 10.7 19.5 15.4 12 20 12 20Z"/></g>`,
  camera:  fg => `<g transform="translate(19 19) scale(2.6)" style="color:${fg}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l1.5-2h7L17 8h3v11H4V8Z"/><circle cx="12" cy="13" r="3.5"/></g>`,
  note:    fg => `<g transform="translate(19 19) scale(2.6)" style="color:${fg}"><path d="M9 18V6l10-2v12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="6.5" cy="18" r="2.5" fill="currentColor"/><circle cx="16.5" cy="16" r="2.5" fill="currentColor"/></g>`,
};

export const AVATAR_HATS = [
  { id: "cap", label: "Capelo" },
  { id: "crown", label: "Coroa" },
  { id: "compass", label: "Bússola" },
  { id: "spark", label: "Brilho" },
  { id: "laurel", label: "Louro" },
];
export const AVATAR_SYMBOLS = [
  { id: "cap", label: "Capelo" },
  { id: "crown", label: "Coroa" },
  { id: "compass", label: "Bússola" },
  { id: "spark", label: "Brilho" },
  { id: "laurel", label: "Louro" },
  { id: "heart", label: "Coração" },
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
  const text = (cx, cy, size, halo) => {
    const fs = letters.length > 1 ? size * 0.76 : size;
    const y = cy + (fs * font.cap) / 2;
    const stroke = halo ? ` stroke="${bg}" stroke-width="5" stroke-linejoin="round" paint-order="stroke"` : "";
    return `<text x="${cx}" y="${y.toFixed(1)}" text-anchor="middle" fill="${fg}"${stroke} style="font-family:${font.css};font-weight:${font.weight};font-style:${font.style};font-size:${fs.toFixed(1)}px">${letters}</text>`;
  };
  let inner;
  if (c.layout === "symbol") {
    inner = (SYMBOLS[c.icon] || SYMBOLS.cap)(fg);
  } else if (c.layout === "hat") {
    const e = EMBLEMS[c.icon] || EMBLEMS.cap;
    const [lx, ly, ls] = e.letter;
    inner = (e.behind ? e.behind(bg, fg) : "") + text(lx, ly, ls, Boolean(e.halo)) + (e.draw ? e.draw(bg, fg) : "");
  } else {
    inner = text(50, 50, 58, false);
  }
  return `<span class="avatar ${extraClass}" style="background-color:${bg}"><svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">${inner}</svg></span>`;
}

/** Pega as colunas de avatar de uma linha (perfil ou publicação). */
export function avatarFromRow(row = {}) {
  return { layout: row.avatar_layout, chars: row.avatar_chars, font: row.avatar_font, icon: row.avatar_icon, fg: row.avatar_fg, bg: row.avatar_color };
}
