import { escapeHtml } from "../lib/utils.js";

/* Como a música aparece na publicação: com a capa, só uma faixa com o nome, ou só o botão de som. */
export const MUSIC_STYLES = [
  { id: "cover", label: "Capa" },
  { id: "bar", label: "Faixa" },
  { id: "sound", label: "Só o som" },
];

export const normalizeMusicStyle = style => (MUSIC_STYLES.some(s => s.id === style) ? style : "cover");

/** HTML do interior do chip, conforme o estilo. */
export function musicChipInner(music, style) {
  const title = escapeHtml(music.title || "Música");
  const artist = escapeHtml(music.artist || "");
  if (style === "sound") return `<span class="music-note" aria-hidden="true">♪</span>`;
  if (style === "bar") return `<span class="music-note" aria-hidden="true">♪</span><span class="music-line"><strong>${title}</strong>${artist ? ` · ${artist}` : ""}</span>`;
  const cover = music.cover ? `<img class="music-art" src="${escapeHtml(music.cover)}" alt="" loading="lazy" />` : `<span class="music-art music-art-empty" aria-hidden="true">♪</span>`;
  return `${cover}<span class="music-meta"><strong>${title}</strong><small>${artist}</small></span>`;
}

/** Botão que toca a música na publicação. */
export function musicChipButton(photo, playing) {
  const style = normalizeMusicStyle(photo.music_style);
  const music = { title: photo.music_title, artist: photo.music_artist, cover: photo.music_cover };
  return `<button class="music-chip is-${style}" type="button" data-music="${photo.music_id}" aria-pressed="${playing}" aria-label="Tocar a música ${escapeHtml(photo.music_title || "")}">${musicChipInner(music, style)}</button>`;
}
