import { getAccessToken } from "./supabase.js";

/*
  Versão "com música" da publicação, para guardar no Drive ao lado do original (que fica sem música).
  O navegador monta um vídeo: a foto ou o vídeo com a faixa desenhada no lugar escolhido e o som da música
  (no vídeo, misturada com o som original, nos volumes que a pessoa escolheu). É gravado em tempo real,
  então leva o tempo do próprio vídeo (até 15 s para foto e boomerang). Se o aparelho não conseguir, devolve null
  e a publicação sai do mesmo jeito, só sem esta versão.
*/

const MAX_SIDE = 1280;
const PHOTO_MS = 15_000;
const BOOMERANG_MS = 12_000;
const FPS = 24;

const MIME_CANDIDATES = [
  "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
  "video/mp4",
  "video/webm;codecs=vp9,opus",
  "video/webm;codecs=vp8,opus",
  "video/webm",
];

const pickMime = () => MIME_CANDIDATES.find(type => { try { return MediaRecorder.isTypeSupported(type); } catch { return false; } }) || "";

export function canRenderMusicVersion() {
  return typeof MediaRecorder !== "undefined" && typeof HTMLCanvasElement !== "undefined"
    && typeof HTMLCanvasElement.prototype.captureStream === "function"
    && Boolean(window.AudioContext || window.webkitAudioContext) && Boolean(pickMime());
}

/** Cria (e libera) o áudio do navegador. Chame de dentro do toque em "Publicar": o iPhone só libera o áudio assim. */
export function unlockAudio() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    const context = new AC();
    context.resume?.();
    return context;
  } catch { return null; }
}

async function apiBlob(path) {
  const token = await getAccessToken();
  const response = await fetch(path, { headers: { Authorization: `Bearer ${token}` } });
  if (!response.ok) throw new Error("Não foi possível baixar a música.");
  return response.blob();
}

const decodeAudio = (context, buffer) => new Promise((resolve, reject) => {
  const promise = context.decodeAudioData(buffer, resolve, reject);
  promise?.catch?.(reject);
});

function roundRect(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function fit(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let out = text;
  while (out.length > 1 && ctx.measureText(`${out}…`).width > maxWidth) out = out.slice(0, -1);
  return `${out}…`;
}

/** Desenha a faixa/capa como aparece na publicação, na posição escolhida (x e y de 0 a 1). */
function drawChip(ctx, W, H, music, style, cover) {
  if (!music || style === "none") return;
  const f = Math.max(14, Math.round(W * 0.034));
  const ink = "#f4e2cf";
  const bg = "rgba(35,2,9,0.72)";
  ctx.textBaseline = "middle";
  let cw;
  let ch;
  let paint;
  if (style === "sound") {
    cw = ch = f * 2.6;
    paint = (x, y) => {
      ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(x + cw / 2, y + ch / 2, cw / 2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = ink; ctx.font = `700 ${f * 1.3}px system-ui, sans-serif`; ctx.textAlign = "center"; ctx.fillText("♪", x + cw / 2, y + ch / 2 + 1);
    };
  } else if (style === "bar") {
    ctx.font = `700 ${f}px system-ui, sans-serif`;
    const label = fit(ctx, `${music.title || "Música"}${music.artist ? ` · ${music.artist}` : ""}`, W * 0.7);
    cw = ctx.measureText(label).width + f * 2.6;
    ch = f * 2.2;
    paint = (x, y) => {
      ctx.fillStyle = bg; roundRect(ctx, x, y, cw, ch, ch / 2); ctx.fill();
      ctx.fillStyle = ink; ctx.font = `700 ${f}px system-ui, sans-serif`; ctx.textAlign = "left";
      ctx.fillText("♪", x + f * 0.8, y + ch / 2 + 1);
      ctx.fillText(label, x + f * 1.9, y + ch / 2 + 1);
    };
  } else {
    const pad = f * 0.5;
    ch = f * 3.4;
    const art = ch - pad * 2;
    ctx.font = `700 ${f}px system-ui, sans-serif`;
    const title = fit(ctx, music.title || "Música", W * 0.5);
    ctx.font = `500 ${f * 0.8}px system-ui, sans-serif`;
    const artist = fit(ctx, music.artist || "", W * 0.5);
    ctx.font = `700 ${f}px system-ui, sans-serif`;
    const tw = Math.max(ctx.measureText(title).width, (ctx.font = `500 ${f * 0.8}px system-ui, sans-serif`, ctx.measureText(artist).width));
    cw = pad * 3 + art + tw + pad;
    paint = (x, y) => {
      ctx.fillStyle = bg; roundRect(ctx, x, y, cw, ch, pad * 1.6); ctx.fill();
      if (cover) {
        ctx.save(); roundRect(ctx, x + pad, y + pad, art, art, pad); ctx.clip();
        ctx.drawImage(cover, x + pad, y + pad, art, art); ctx.restore();
      } else {
        ctx.fillStyle = "rgba(244,226,207,0.18)"; roundRect(ctx, x + pad, y + pad, art, art, pad); ctx.fill();
        ctx.fillStyle = ink; ctx.font = `700 ${f * 1.3}px system-ui, sans-serif`; ctx.textAlign = "center"; ctx.fillText("♪", x + pad + art / 2, y + ch / 2 + 1);
      }
      ctx.textAlign = "left";
      ctx.fillStyle = ink; ctx.font = `700 ${f}px system-ui, sans-serif`; ctx.fillText(title, x + pad * 2 + art, y + ch / 2 - f * 0.55);
      ctx.fillStyle = "rgba(244,226,207,0.8)"; ctx.font = `500 ${f * 0.8}px system-ui, sans-serif`; ctx.fillText(artist, x + pad * 2 + art, y + ch / 2 + f * 0.6);
    };
  }
  const px = Math.max(0, Math.min(1, music.x ?? 0.05));
  const py = Math.max(0, Math.min(1, music.y ?? 0.95));
  paint(px * (W - cw), py * (H - ch)); // igual ao CSS: left:x% com translate(-x%)
}

const even = n => Math.max(2, Math.round(n / 2) * 2);

/**
 * @param {{ blob: Blob, mediaType: "photo"|"boomerang"|"video", music: object, musicVolume?: number, videoVolume?: number, audioContext?: AudioContext|null, onProgress?: (ratio:number)=>void }} opts
 * @returns {Promise<Blob|null>}
 */
export async function renderMusicVersion({ blob, mediaType, music, musicVolume = 1, videoVolume = 1, audioContext = null, onProgress }) {
  if (!music?.id || !canRenderMusicVersion()) return null;
  const mime = pickMime();
  const context = audioContext || unlockAudio();
  if (!context) return null;
  const cleanup = [];
  try {
    await context.resume?.();
    const style = ["cover", "bar", "sound", "none"].includes(music.style) ? music.style : "cover";

    // áudio da música e (se houver) capa
    const musicBuffer = await decodeAudio(context, await (await apiBlob(`/api/media?music=1&audio=${encodeURIComponent(music.id)}`)).arrayBuffer());
    let cover = null;
    if (style === "cover") { try { cover = await createImageBitmap(await apiBlob(`/api/media?music=1&cover=${encodeURIComponent(music.id)}`)); } catch { cover = null; } }

    // imagem ou vídeo de origem
    let draw;
    let W;
    let H;
    let durationMs;
    let video = null;
    let videoBuffer = null;
    if (mediaType === "photo") {
      const bitmap = await createImageBitmap(blob, { imageOrientation: "from-image" }).catch(() => createImageBitmap(blob));
      const k = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
      W = even(bitmap.width * k); H = even(bitmap.height * k);
      draw = ctx => ctx.drawImage(bitmap, 0, 0, W, H);
      durationMs = PHOTO_MS;
      cleanup.push(() => bitmap.close?.());
    } else {
      const url = URL.createObjectURL(blob);
      cleanup.push(() => URL.revokeObjectURL(url));
      video = document.createElement("video");
      video.src = url; video.muted = true; video.playsInline = true; video.preload = "auto";
      video.loop = mediaType === "boomerang";
      await new Promise((resolve, reject) => { video.onloadedmetadata = resolve; video.onerror = () => reject(new Error("vídeo ilegível")); });
      const k = Math.min(1, MAX_SIDE / Math.max(video.videoWidth, video.videoHeight));
      W = even(video.videoWidth * k); H = even(video.videoHeight * k);
      draw = ctx => ctx.drawImage(video, 0, 0, W, H);
      durationMs = mediaType === "boomerang" ? BOOMERANG_MS : Math.min(31_000, Math.max(1000, Math.round((video.duration || 10) * 1000)));
      if (mediaType === "video") {
        try { videoBuffer = await decodeAudio(context, await blob.arrayBuffer()); } catch { videoBuffer = null; } // vídeo sem som ou formato que o navegador não abre
      }
    }

    const canvas = document.createElement("canvas");
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext("2d");

    // mistura de áudio gravada junto com a imagem
    const destination = context.createMediaStreamDestination();
    const musicGain = context.createGain();
    musicGain.gain.value = Math.min(1, Math.max(0, musicVolume));
    musicGain.connect(destination);
    const musicSource = context.createBufferSource();
    musicSource.buffer = musicBuffer; musicSource.loop = true; musicSource.connect(musicGain);
    let videoSource = null;
    if (videoBuffer) {
      const gain = context.createGain();
      gain.gain.value = Math.min(1, Math.max(0, videoVolume));
      gain.connect(destination);
      videoSource = context.createBufferSource();
      videoSource.buffer = videoBuffer; videoSource.connect(gain);
    }

    const stream = canvas.captureStream(FPS);
    destination.stream.getAudioTracks().forEach(track => stream.addTrack(track));
    const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 2_000_000, audioBitsPerSecond: 128_000 });
    const chunks = [];
    recorder.ondataavailable = event => { if (event.data?.size) chunks.push(event.data); };
    const stopped = new Promise(resolve => { recorder.onstop = resolve; });

    const paint = () => { draw(ctx); drawChip(ctx, W, H, music, style, cover); };
    paint();
    recorder.start(250);
    if (video) await video.play().catch(() => {});
    musicSource.start();
    videoSource?.start();
    const startedAt = performance.now();
    const timer = setInterval(() => {
      const elapsed = performance.now() - startedAt;
      paint();
      onProgress?.(Math.min(1, elapsed / durationMs));
    }, 1000 / FPS);
    cleanup.push(() => clearInterval(timer));
    await new Promise(resolve => {
      const end = () => resolve();
      setTimeout(end, durationMs + 300);
      if (video && mediaType === "video") video.onended = () => setTimeout(end, 200);
    });
    clearInterval(timer);
    try { musicSource.stop(); videoSource?.stop(); } catch { /* já parou */ }
    if (recorder.state !== "inactive") recorder.stop();
    await stopped;
    stream.getTracks().forEach(track => track.stop());
    const out = new Blob(chunks, { type: mime.split(";")[0] });
    return out.size > 1000 ? out : null;
  } catch (error) {
    console.warn("Versão com música não gerada:", error);
    return null;
  } finally {
    cleanup.forEach(fn => { try { fn(); } catch { /* ok */ } });
    if (!audioContext) context.close?.().catch(() => {});
  }
}
