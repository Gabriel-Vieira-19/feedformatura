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
  el.innerHTML = `<button class="viewer-close" type="button" aria-label="Fechar">✕</button><div class="viewer-stage">${media}</div>`;
  const previous = document.documentElement.style.overflow;
  document.documentElement.style.overflow = "hidden";
  document.body.appendChild(el);
  const close = () => {
    document.removeEventListener("keydown", onKey);
    el.remove();
    document.documentElement.style.overflow = previous;
  };
  const onKey = event => { if (event.key === "Escape") close(); };
  document.addEventListener("keydown", onKey);
  el.querySelector(".viewer-close").addEventListener("click", close);
  el.addEventListener("click", event => { if (!event.target.closest("video, .viewer-close") ) close(); });
  el.querySelector(".viewer-close").focus();
}
