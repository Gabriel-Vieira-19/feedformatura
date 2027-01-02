import { musicLayerHtml } from "./musicChip.js";
import { onMusicChange, playingMusicId, previewMusic, restoreMusic, snapshotMusic } from "../lib/music.js";
import { escapeHtml } from "../lib/utils.js";

/* Publicação em tela cheia. Sem menu de salvar/copiar/compartilhar ao segurar o dedo (ver bloqueio de mídia no main.js). */
export function openViewer(photo) {
  if (document.querySelector(".viewer")) return;
  const isVideo = photo.media_type === "video";
  const isBoomerang = photo.media_type === "boomerang";
  const alt = `Foto de ${escapeHtml(photo.display_name || "")}`;
  const media = isVideo
    ? `<video src="${photo.preview_url}" controls controlsList="nodownload noremoteplayback" disablePictureInPicture playsinline autoplay></video>`
    : isBoomerang
      ? `<video src="${photo.preview_url}" muted loop autoplay playsinline disablePictureInPicture></video>`
      : `<img src="${photo.preview_url}" alt="${alt}" draggable="false" />`;
  const el = document.createElement("div");
  el.className = "viewer";
  el.setAttribute("role", "dialog");
  el.setAttribute("aria-modal", "true");
  el.setAttribute("aria-label", "Publicação em tela cheia");
  const ratio = photo.width > 0 && photo.height > 0 ? photo.width / photo.height : 0.8;
  // A faixa de música aparece no mesmo lugar do feed. O quadro segue o formato da publicação para a posição bater.
  const chip = photo.music_id ? musicLayerHtml(photo, playingMusicId() === photo.music_id, ratio) : "";
  const inner = chip ? `<div class="viewer-frame print-media" style="--vr:${ratio.toFixed(4)}">${media}${chip}</div>` : media;
  el.innerHTML = `<button class="viewer-close" type="button" aria-label="Fechar">✕</button><div class="viewer-stage">${inner}</div>`;
  const previous = document.documentElement.style.overflow;
  document.documentElement.style.overflow = "hidden";
  document.body.appendChild(el);
  const unsubscribe = onMusicChange(id => el.querySelector("[data-music]")?.setAttribute("aria-pressed", String(id === photo.music_id)));
  // Em tela cheia a música da publicação toca mesmo com a música do feed desligada; ao fechar, tudo volta como estava.
  const before = snapshotMusic();
  const playThis = () => previewMusic(photo.music_id, photo.music_volume ?? 1, photo.music_start ?? 0).catch(() => {});
  el.querySelector("[data-music]")?.addEventListener("click", event => { event.stopPropagation(); playThis(); });
  if (photo.music_id && playingMusicId() !== photo.music_id) playThis();
  const close = () => {
    unsubscribe();
    restoreMusic(before);
    document.removeEventListener("keydown", onKey);
    el.remove();
    document.documentElement.style.overflow = previous;
  };
  const onKey = event => { if (event.key === "Escape") close(); };
  document.addEventListener("keydown", onKey);
  el.querySelector(".viewer-close").addEventListener("click", close);
  el.addEventListener("click", event => { if (!event.target.closest("video, .viewer-close, [data-music]") ) close(); });
  el.querySelector(".viewer-close").focus();
}
