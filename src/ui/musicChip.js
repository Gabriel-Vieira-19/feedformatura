import { escapeHtml } from "../lib/utils.js";

/* Como a música aparece na publicação: com a capa, só uma faixa com o nome, ou só o botão de som. */
export const MUSIC_STYLES = [
  { id: "cover", label: "Capa" },
  { id: "bar", label: "Faixa" },
  { id: "sound", label: "Só o som" },
  { id: "none", label: "Sem ícone" },
];

export const normalizeMusicStyle = style => (MUSIC_STYLES.some(s => s.id === style) ? style : "cover");

/** HTML do interior do chip, conforme o estilo. */
export function musicChipInner(music, style) {
  const title = escapeHtml(music.title || "Música");
  const artist = escapeHtml(music.artist || "");
  if (style === "none") return "";
  if (style === "sound") return `<span class="music-note" aria-hidden="true">♪</span>`;
  if (style === "bar") return `<span class="music-note" aria-hidden="true">♪</span><span class="music-line"><strong>${title}</strong>${artist ? ` · ${artist}` : ""}</span>`;
  const cover = music.cover ? `<img class="music-art" src="${escapeHtml(music.cover)}" alt="" loading="lazy" />` : `<span class="music-art music-art-empty" aria-hidden="true">♪</span>`;
  return `${cover}<span class="music-meta"><strong>${title}</strong><small>${artist}</small></span>`;
}

const frac = (v, fallback) => (v == null || v === "" || !Number.isFinite(Number(v)) ? fallback : Math.min(1, Math.max(0, Number(v))));

/** Posição do chip: x e y de 0 a 1 dentro da foto. O chip é ancorado de modo que nunca passe da borda. */
export const chipPosition = (x, y) => {
  const px = (frac(x, 0.05) * 100).toFixed(2), py = (frac(y, 0.95) * 100).toFixed(2);
  return `left:${px}%;top:${py}%;transform:translate(-${px}%,-${py}%)`;
};

/**
 * Camada sobre a foto com o botão que toca a música, na posição escolhida por quem publicou.
 * A camada tem o formato da própria foto (ratio), então a posição cai no mesmo lugar em qualquer tela.
 */
export function musicLayerHtml(photo, playing, ratio) {
  const style = normalizeMusicStyle(photo.music_style);
  if (style === "none") return ""; // a música toca, mas sem nada na foto
  const music = { title: photo.music_title, artist: photo.music_artist, cover: photo.music_cover };
  const r = Number.isFinite(ratio) && ratio > 0 ? ratio : 0.8;
  return `<div class="music-layer" style="--r:${r.toFixed(4)}"><button class="music-chip is-${style}" type="button" style="${chipPosition(photo.music_x, photo.music_y)}" data-music="${photo.music_id}" aria-pressed="${playing}" aria-label="Tocar a música ${escapeHtml(photo.music_title || "")}">${musicChipInner(music, style)}</button></div>`;
}
