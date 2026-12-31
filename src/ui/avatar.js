/* Ícone de perfil: um glifo e uma cor da paleta da festa. O padrão é o capelo em vinho. */

const wrap = body => `<svg viewBox="0 0 24 24" width="100%" height="100%" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

export const AVATAR_ICONS = [
  { id: "cap", label: "Capelo", svg: wrap('<path d="M12 4 2 9l10 5 10-5-10-5Z" fill="currentColor"/><path d="M6 11.5V16c0 1.4 2.7 3 6 3s6-1.6 6-3v-4.5"/><path d="M21 9.5V15"/>') },
  { id: "star", label: "Estrela", svg: wrap('<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3Z" fill="currentColor"/>') },
  { id: "heart", label: "Coração", svg: wrap('<path d="M12 20s-7.5-4.6-9-9.3C2 7.500 4 5 6.800 5c1.900 0 3.200 1 5.200 3 2-2 3.300-3 5.200-3C20 5 22 7.500 21 10.700 19.500 15.400 12 20 12 20Z" fill="currentColor"/>') },
  { id: "camera", label: "Câmera", svg: wrap('<path d="M4 8h3l1.500-2h7L17 8h3v11H4V8Z"/><circle cx="12" cy="13" r="3.500"/>') },
  { id: "note", label: "Música", svg: wrap('<path d="M9 18V6l10-2v12"/><circle cx="6.500" cy="18" r="2.500" fill="currentColor"/><circle cx="16.500" cy="16" r="2.500" fill="currentColor"/>') },
  { id: "spark", label: "Brilho", svg: wrap('<path d="M12 3c.6 4.800 2.200 6.400 7 7-4.800.6-6.400 2.200-7 7-.6-4.800-2.200-6.400-7-7 4.800-.6 6.400-2.200 7-7Z" fill="currentColor"/><path d="M19 16v4M17 18h4"/>') },
  { id: "flower", label: "Flor", svg: wrap('<circle cx="12" cy="12" r="2.200" fill="currentColor"/><path d="M12 9.800C10 7 10.500 4 12 3c1.500 1 2 4 0 6.800Zm0 4.400c2 2.800 1.500 5.800 0 6.800-1.500-1-2-4 0-6.800ZM9.800 12C7 14 4 13.500 3 12c1-1.500 4-2 6.800 0Zm4.400 0c2.800-2 5.800-1.500 6.800 0-1 1.500-4 2-6.800 0Z"/>') },
  { id: "crown", label: "Coroa", svg: wrap('<path d="m3 8 4.500 4L12 5l4.500 7L21 8l-2 11H5L3 8Z" fill="currentColor"/>') },
  { id: "bolt", label: "Raio", svg: wrap('<path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z" fill="currentColor"/>') },
  { id: "smile", label: "Sorriso", svg: wrap('<circle cx="12" cy="12" r="9"/><path d="M8.500 14.500c1 1.500 2.200 2.200 3.500 2.200s2.500-.7 3.500-2.200"/><circle cx="9" cy="9.800" r=".9" fill="currentColor"/><circle cx="15" cy="9.800" r=".9" fill="currentColor"/>') },
];

export const AVATAR_COLORS = [
  { id: "vinho", label: "Vinho", bg: "linear-gradient(150deg,#8a1428,#4a0a18)", fg: "#fbead6" },
  { id: "bordo", label: "Bordô", bg: "linear-gradient(150deg,#5c0f1d,#230209)", fg: "#f4e2cf" },
  { id: "rose", label: "Rosé", bg: "linear-gradient(150deg,#c8a09e,#8f5a63)", fg: "#230209" },
  { id: "creme", label: "Creme", bg: "linear-gradient(150deg,#fbead6,#e6c9a8)", fg: "#4a0a18" },
  { id: "ouro", label: "Dourado", bg: "linear-gradient(150deg,#d4a867,#8d6430)", fg: "#230209" },
  { id: "ameixa", label: "Ameixa", bg: "linear-gradient(150deg,#6b2548,#34102a)", fg: "#fbead6" },
];

export const DEFAULT_AVATAR = Object.freeze({ icon: "cap", color: "vinho" });

const iconOf = id => AVATAR_ICONS.find(i => i.id === id) || AVATAR_ICONS[0];
const colorOf = id => AVATAR_COLORS.find(c => c.id === id) || AVATAR_COLORS[0];

/** HTML do ícone. size: classe de tamanho opcional (ex.: "is-big"). */
export function avatarHtml(icon, color, extraClass = "") {
  const c = colorOf(color);
  return `<span class="avatar ${extraClass}" style="background:${c.bg};color:${c.fg}">${iconOf(icon).svg}</span>`;
}
