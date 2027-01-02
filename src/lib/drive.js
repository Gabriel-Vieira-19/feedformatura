import { config } from "../config.js";
import { getAccessToken } from "./supabase.js";
import { wait } from "./utils.js";
import { renderMusicVersion, unlockAudio } from "./musicVersion.js";

const PHOTO_PREVIEW_TYPE = "image/jpeg";

async function apiFetch(path, options = {}) {
  const token = await getAccessToken();
  const response = await fetch(path, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...(options.headers || {}),
    },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `Erro ${response.status}.`);
  return data;
}

/* ---------- prévia leve da foto para o feed ---------- */

async function decodeImage(blob) {
  if ("createImageBitmap" in window) {
    try {
      const bitmap = await createImageBitmap(blob, { imageOrientation: "from-image" });
      return {
        width: bitmap.width,
        height: bitmap.height,
        draw(ctx, width, height) { ctx.drawImage(bitmap, 0, 0, width, height); },
        close() { bitmap.close?.(); },
      };
    } catch {
      // Safari com alguns formatos cai no fallback abaixo.
    }
  }
  const url = URL.createObjectURL(blob);
  try {
    const image = new Image();
    image.decoding = "async";
    image.src = url;
    await image.decode();
    return {
      width: image.naturalWidth,
      height: image.naturalHeight,
      draw(ctx, width, height) { ctx.drawImage(image, 0, 0, width, height); },
      close() {},
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}

function canvasToBlob(canvas, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => (blob ? resolve(blob) : reject(new Error("Não foi possível gerar a prévia."))), PHOTO_PREVIEW_TYPE, quality);
  });
}

export async function createFeedPreview(blob) {
  const source = await decodeImage(blob);
  try {
    if (!source.width || !source.height) throw new Error("Não foi possível ler as dimensões da foto.");
    let maxDimension = 1600;
    let quality = 0.86;
    let result = null;
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const scale = Math.min(1, maxDimension / Math.max(source.width, source.height));
      const width = Math.max(1, Math.round(source.width * scale));
      const height = Math.max(1, Math.round(source.height * scale));
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d", { alpha: false });
      if (!ctx) throw new Error("Seu navegador não conseguiu preparar a prévia.");
      ctx.imageSmoothingQuality = "high";
      ctx.fillStyle = "#230209";
      ctx.fillRect(0, 0, width, height);
      source.draw(ctx, width, height);
      result = await canvasToBlob(canvas, quality);
      canvas.width = 1;
      canvas.height = 1;
      if (result.size <= config.previewMaxBytes) break;
      quality = Math.max(0.66, quality - 0.08);
      maxDimension = Math.max(1000, Math.round(maxDimension * 0.86));
    }
    if (!result || result.size > config.previewMaxBytes) throw new Error("A foto é complexa demais para uma prévia leve. Tire outra.");
    return { blob: result, width: source.width, height: source.height };
  } finally {
    source.close();
  }
}

/* ---------- upload em blocos pelo servidor ---------- */

function extensionFromMime(mimeType) {
  const mime = String(mimeType || "").split(";")[0].trim().toLowerCase();
  if (mime === "video/mp4") return "mp4";
  if (mime === "video/webm") return "webm";
  if (mime === "image/png") return "png";
  if (mime === "image/webp") return "webp";
  return "jpg";
}

function baseMime(mimeType) {
  return String(mimeType || "").split(";")[0].trim().toLowerCase() || "application/octet-stream";
}

async function createUploadSession({ kind, mediaType, uploadGroupId, filename, mimeType, size }) {
  return apiFetch("/api/drive-upload-session", {
    method: "POST",
    body: JSON.stringify({ kind, mediaType, uploadGroupId, filename, mimeType: baseMime(mimeType), size }),
  });
}

async function proxyUploadRequest(sessionUrl, { body = null, contentType = "application/octet-stream", contentRange }) {
  const token = await getAccessToken();
  const headers = {
    Authorization: `Bearer ${token}`,
    "X-Drive-Session-Url": sessionUrl,
    "Content-Range": contentRange,
  };
  if (body) headers["Content-Type"] = contentType;

  let response;
  try {
    response = await fetch("/api/drive-upload-proxy", { method: "PUT", headers, body });
  } catch {
    throw new Error("Não foi possível alcançar o servidor de upload. Verifique sua conexão.");
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `Falha no envio (${response.status}).`);
  return data;
}

async function queryUploadOffset(sessionUrl, total) {
  const result = await proxyUploadRequest(sessionUrl, { contentRange: `bytes */${total}` });
  if (result.complete) return { complete: true, metadata: result.metadata };
  return { complete: false, next: Number.isInteger(result.next) ? result.next : 0 };
}

async function uploadBlobResumable(sessionUrl, blob, onProgress) {
  let offset = 0;
  let retries = 0;
  const total = blob.size;

  while (offset < total) {
    if (!navigator.onLine) throw new Error("Você está sem conexão. Quando a internet voltar, toque em publicar de novo.");
    const end = Math.min(total, offset + config.uploadChunkBytes);
    try {
      const result = await proxyUploadRequest(sessionUrl, {
        body: blob.slice(offset, end),
        contentType: blob.type || "application/octet-stream",
        contentRange: `bytes ${offset}-${end - 1}/${total}`,
      });
      if (result.complete) {
        onProgress?.(1);
        return result.metadata;
      }
      offset = Number.isInteger(result.next) ? result.next : end;
      retries = 0;
      onProgress?.(Math.min(0.99, offset / total));
    } catch (error) {
      retries += 1;
      if (retries > 4 || !navigator.onLine) throw error;
      await wait(500 * 2 ** (retries - 1));
      const status = await queryUploadOffset(sessionUrl, total);
      if (status.complete) return status.metadata;
      offset = status.next;
    }
  }

  const status = await queryUploadOffset(sessionUrl, total);
  if (status.complete) return status.metadata;
  throw new Error("O Google Drive não confirmou o fim do upload.");
}

async function uploadOrReuse(session, blob, onProgress) {
  if (session?.alreadyUploaded && session?.file?.id) {
    onProgress?.(1);
    return session.file;
  }
  if (!session?.sessionUrl) throw new Error("O servidor não devolveu uma sessão de upload válida.");
  return uploadBlobResumable(session.sessionUrl, blob, onProgress);
}

/**
 * Publica uma captura (foto, boomerang ou vídeo).
 * capture: { blob, previewBlob? (vídeo), mediaType: "photo"|"boomerang"|"video", uploadGroupId, durationMs?, width?, height? }
 * Repetir a chamada com o mesmo uploadGroupId reaproveita o que já chegou ao Drive.
 */
export async function publishCapture(capture, onProgress) {
  const { blob, mediaType, uploadGroupId } = capture;
  // O áudio precisa ser liberado já, dentro do toque em Publicar (iPhone); é usado mais adiante para a versão com música.
  const audioContext = capture.music?.id ? unlockAudio() : null;
  const mime = baseMime(blob.type);
  const stamp = new Date().toISOString().replace(/[-:T.Z]/g, "").slice(0, 14);
  const prefix = mediaType === "boomerang" ? "boomerang" : mediaType === "video" ? "video" : "foto";
  const originalName = `${prefix}-${stamp}.${extensionFromMime(mime)}`;

  let previewBlob;
  let previewName;
  let width = capture.width || null;
  let height = capture.height || null;

  if (mediaType === "video") {
    // O vídeo grava duas versões na hora: o original (boa qualidade) e uma prévia leve para o feed tocar.
    if (!capture.previewBlob?.size) throw new Error("A prévia do vídeo não foi gerada. Grave de novo.");
    if (blob.size > config.maxPhotoBytes) throw new Error("O vídeo ficou pesado demais. Grave um mais curto.");
    if (capture.previewBlob.size > config.videoPreviewMaxBytes) throw new Error("O vídeo ficou pesado demais para o feed. Grave um mais curto.");
    previewBlob = capture.previewBlob;
    previewName = `${prefix}-${stamp}-preview.${extensionFromMime(baseMime(previewBlob.type))}`;
  } else if (mediaType === "boomerang") {
    // O boomerang já é leve (poucos segundos): a prévia é o mesmo vídeo.
    if (blob.size > config.previewMaxBytes) throw new Error("O boomerang ficou pesado demais. Grave outro.");
    previewBlob = blob;
    previewName = `${prefix}-${stamp}-preview.${extensionFromMime(mime)}`;
  } else {
    onProgress?.({ label: "Preparando a prévia", value: 0.03 });
    const preview = await createFeedPreview(blob);
    previewBlob = preview.blob;
    previewName = `${prefix}-${stamp}-preview.jpg`;
    width = preview.width;
    height = preview.height;
  }

  onProgress?.({ label: "Verificando envio anterior", value: 0.08 });
  const [originalSession, previewSession] = await Promise.all([
    createUploadSession({ kind: "original", mediaType, uploadGroupId, filename: originalName, mimeType: mime, size: blob.size }),
    createUploadSession({ kind: "preview", mediaType, uploadGroupId, filename: previewName, mimeType: previewBlob.type, size: previewBlob.size }),
  ]);

  const original = await uploadOrReuse(originalSession, blob, ratio => {
    onProgress?.({ label: "Enviando o original", value: 0.12 + ratio * 0.62 });
  });
  const preview = await uploadOrReuse(previewSession, previewBlob, ratio => {
    onProgress?.({ label: "Enviando a prévia", value: 0.76 + ratio * 0.16 });
  });

  // Versão "com música" para o Drive (pasta separada). Se o aparelho não conseguir gerar, a publicação sai sem ela.
  let musicFile = null;
  if (capture.music?.id) {
    try {
      const music = { ...capture.music, volume: undefined };
      const rendered = await renderMusicVersion({
        blob, mediaType, music,
        musicVolume: mediaType === "video" ? capture.musicVolume ?? 1 : 1,
        videoVolume: capture.videoVolume ?? 1,
        audioContext,
        onProgress: ratio => onProgress?.({ label: "Gerando a versão com música (não feche a tela)", value: 0.92 + ratio * 0.05 }),
      });
      if (rendered) {
        const renderedMime = baseMime(rendered.type);
        const session = await createUploadSession({ kind: "withmusic", mediaType, uploadGroupId, filename: `${prefix}-${stamp}-com-musica.${extensionFromMime(renderedMime)}`, mimeType: renderedMime, size: rendered.size });
        musicFile = await uploadOrReuse(session, rendered, () => {});
      }
    } catch (error) {
      console.warn("Versão com música não enviada:", error);
    }
  }
  audioContext?.close?.().catch(() => {});

  onProgress?.({ label: "Publicando no feed", value: 0.98 });
  const published = await apiFetch("/api/photo-publish", {
    method: "POST",
    body: JSON.stringify({
      uploadGroupId,
      mediaType,
      originalFileId: original.id,
      previewFileId: preview.id,
      musicFileId: musicFile?.id || null,
      durationMs: capture.durationMs || null,
      videoVolume: capture.videoVolume,
      music: capture.music ? { id: capture.music.id, title: capture.music.title, artist: capture.music.artist, cover: capture.music.cover, style: capture.music.style || "cover", x: capture.music.x, y: capture.music.y, volume: capture.music.volume ?? capture.musicVolume } : null,
      width,
      height,
    }),
  });

  onProgress?.({ label: "Publicado", value: 1 });
  return { ...published.photo, preview_url: `/api/media?photo=${encodeURIComponent(published.photo.id)}` };
}

/* ---------- download do original (somente do próprio autor) ---------- */

export async function downloadOriginal(photo, onProgress) {
  if (!photo?.id || !photo?.size_bytes) throw new Error("Dados do original indisponíveis.");
  const total = Number(photo.size_bytes);
  if (!Number.isFinite(total) || total <= 0 || total > config.maxPhotoBytes) throw new Error("Tamanho do arquivo inválido.");

  const token = await getAccessToken();
  const chunks = [];
  let offset = 0;

  while (offset < total) {
    const end = Math.min(total - 1, offset + config.downloadChunkBytes - 1);
    const response = await fetch(`/api/original-chunk?photo=${encodeURIComponent(photo.id)}&start=${offset}&end=${end}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data.error || `Falha ao baixar (${response.status}).`);
    }
    const chunk = await response.blob();
    if (!chunk.size) throw new Error("O servidor devolveu um bloco vazio.");
    chunks.push(chunk);
    offset += chunk.size;
    onProgress?.(Math.min(1, offset / total));
  }

  const mimeType = baseMime(photo.mime_type || chunks[0]?.type);
  const prefix = photo.media_type === "boomerang" ? "boomerang" : photo.media_type === "video" ? "video" : "foto";
  const filename = `${config.eventTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "formatura"}-${prefix}-${photo.id.slice(0, 8)}.${extensionFromMime(mimeType)}`;
  return { blob: new Blob(chunks, { type: mimeType }), filename };
}
