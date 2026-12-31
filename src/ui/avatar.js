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
  { id: "classica", label: "Clássica", css: "'Fraunces', Georgia, serif", weight: 700, style: "italic", cap: 0.7 },
  { id: "elegante", label: "Elegante", css: "'Playfair Display', Georgia, serif", weight: 700, style: "normal", cap: 0.7 },
  { id: "moderna", label: "Moderna", css: "'Hanken Grotesk', system-ui, sans-serif", weight: 800, style: "normal", cap: 0.72 },
  { id: "manuscrita", label: "Manuscrita", css: "'Dancing Script', cursive", weight: 700, style: "normal", cap: 0.62 },
  { id: "impacto", label: "Impacto", css: "'Bebas Neue', Impact, sans-serif", weight: 400, style: "normal", cap: 0.7 },
];

const stroke = 'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"';

// Símbolos inteiros (estilo "Símbolo"), desenhados em 24x24.
export const AVATAR_SYMBOLS = [
  { id: "cap", label: "Capelo", body: '<path d="M12 4 2 9l10 5 10-5-10-5Z" fill="currentColor"/><path d="M6 11.5V16c0 1.4 2.7 3 6 3s6-1.6 6-3v-4.5" ' + stroke + '/><path d="M21 9.5V15" ' + stroke + '/>' },
  { id: "crown", label: "Coroa", body: '<path d="m3 8 4.5 4L12 5l4.5 7L21 8l-2 11H5L3 8Z" fill="currentColor"/>' },
  { id: "star", label: "Estrela", body: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3Z" fill="currentColor"/>' },
  { id: "spark", label: "Brilho", body: '<path d="M12 3c.6 4.8 2.2 6.4 7 7-4.8.6-6.4 2.2-7 7-.6-4.8-2.2-6.4-7-7 4.8-.6 6.4-2.2 7-7Z" fill="currentColor"/><path d="M19 16v4M17 18h4" ' + stroke + '/>' },
  { id: "heart", label: "Coração", body: '<path d="M12 20s-7.5-4.6-9-9.3C2 7.5 4 5 6.8 5c1.9 0 3.2 1 5.2 3 2-2 3.3-3 5.2-3C20 5 22 7.5 21 10.7 19.5 15.4 12 20 12 20Z" fill="currentColor"/>' },
  { id: "camera", label: "Câmera", body: '<path d="M4 8h3l1.5-2h7L17 8h3v11H4V8Z" ' + stroke + '/><circle cx="12" cy="13" r="3.5" ' + stroke + '/>' },
  { id: "note", label: "Música", body: '<path d="M9 18V6l10-2v12" ' + stroke + '/><circle cx="6.5" cy="18" r="2.5" fill="currentColor"/><circle cx="16.5" cy="16" r="2.5" fill="currentColor"/>' },
];

// Chapéus para a letra "vestir" (desenhados em 24x24, apoiados na base de cada desenho).
export const AVATAR_HATS = [
  { id: "cap", label: "Capelo", body: '<path d="M12 5 1.500 10 12 15l10.500-5L12 5Z" fill="currentColor"/><path d="M6.500 12.200V16c0 1.200 2.400 2.200 5.500 2.200s5.500-1 5.500-2.200v-3.800" ' + stroke + '/><path d="M22 10v6.500" ' + stroke + '/><circle cx="22" cy="17.500" r="1.200" fill="currentColor"/>' },
  { id: "crown", label: "Coroa", body: '<path d="M3 18 1.800 7l5.200 4.200L12 4l5 7.200L22.200 7 21 18H3Z" fill="currentColor"/>' },
  { id: "spark", label: "Brilho", body: '<path d="M12 3c.6 4.800 2.200 6.400 7 7-4.800.6-6.400 2.200-7 7-.6-4.800-2.200-6.400-7-7 4.800-.6 6.400-2.200 7-7Z" fill="currentColor"/>' },
  { id: "star", label: "Estrela", body: '<path d="m12 3 2.700 5.600 6.100.9-4.400 4.300 1 6.100L12 17l-5.400 2.900 1-6.100L3.200 9.500l6.100-.9L12 3Z" fill="currentColor"/>' },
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
  let inner = "";
  const textAt = (cy, size) => {
    const letters = avatarLetters(name, c.chars);
    const fs = letters.length > 1 ? size * 0.76 : size;
    const y = cy + (fs * font.cap) / 2;
    const spacing = letters.length > 1 ? -1 : 0;
    return `<text x="50" y="${y.toFixed(1)}" text-anchor="middle" fill="${fg}" style="font-family:${font.css};font-weight:${font.weight};font-style:${font.style};font-size:${fs.toFixed(1)}px;letter-spacing:${spacing}px">${letters}</text>`;
  };
  if (c.layout === "symbol") {
    const s = find(AVATAR_SYMBOLS, c.icon);
    inner = `<g transform="translate(24 24) scale(2.0)" style="color:${fg}">${s.body}</g>`;
  } else if (c.layout === "hat") {
    const h = find(AVATAR_HATS, c.icon);
    inner = `<g transform="translate(26 8) rotate(-9 24 24) scale(2.0)" style="color:${fg}" opacity="1">${h.body}</g>${textAt(63, 46)}`;
    // o chapéu fica acima da letra, levemente inclinado
  } else {
    inner = textAt(50, 56);
  }
  return `<span class="avatar ${extraClass}" style="background-color:${bg}"><svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">${inner}</svg></span>`;
}

/** Pega as colunas de avatar de uma linha (perfil ou publicação). */
export function avatarFromRow(row = {}) {
  return { layout: row.avatar_layout, chars: row.avatar_chars, font: row.avatar_font, icon: row.avatar_icon, fg: row.avatar_fg, bg: row.avatar_color };
}
