import { filtrosConfig } from "./filtrosConfig.js";
import { pickRecorderMime } from "./boomerang.js";

/*
  Filtro de cor num vídeo ou boomerang que já foi gravado. Usa o mesmo palco da câmera (StageRenderer), então o
  resultado é idêntico ao filtro aplicado antes de gravar. O vídeo é tocado e regravado em tempo real
  (leva o tempo do próprio vídeo). No vídeo o som original é mantido.
  Devolve { blob, previewBlob }; para boomerang o previewBlob é o próprio blob.
*/

const even = v => Math.max(2, Math.round(v / 2) * 2);

function recorder(stream, mimeType, videoBits, audioBits) {
  const options = { mimeType, videoBitsPerSecond: videoBits };
  if (stream.getAudioTracks().length) options.audioBitsPerSecond = audioBits;
  const rec = new MediaRecorder(stream, options);
  const chunks = [];
  rec.ondataavailable = e => { if (e.data?.size) chunks.push(e.data); };
  const stopped = new Promise(resolve => { rec.onstop = resolve; });
  return { rec, chunks, stopped };
}

export async function applyVideoFilter(blob, presetId, { kind = "video", onProgress } = {}) {
  const preset = filtrosConfig.colorPresets.find(p => p.id === presetId);
  if (!preset || presetId === "original") return { blob, previewBlob: kind === "boomerang" ? blob : null };
  const settings = kind === "boomerang" ? filtrosConfig.boomerang : filtrosConfig.video;
  const mimeType = pickRecorderMime(settings.mimeTypes);
  if (!mimeType) throw new Error("Este navegador não regrava vídeo.");
  const { StageRenderer } = await import("./StageRenderer.js");

  const cleanup = [];
  try {
    const url = URL.createObjectURL(blob);
    cleanup.push(() => URL.revokeObjectURL(url));
    const video = document.createElement("video");
    video.src = url; video.muted = true; video.playsInline = true; video.preload = "auto";
    await new Promise((resolve, reject) => { video.onloadedmetadata = resolve; video.onerror = () => reject(new Error("Não foi possível abrir o vídeo.")); });
    const durationMs = Math.max(500, Math.round((video.duration || 5) * 1000));

    const scale = Math.min(1, settings.maxLongSide / Math.max(video.videoWidth, video.videoHeight));
    const width = even(video.videoWidth * scale);
    const height = even(video.videoHeight * scale);

    const glCanvas = document.createElement("canvas");
    const stage = new StageRenderer(glCanvas, { faceConfig: filtrosConfig.face });
    cleanup.push(() => stage.dispose?.());
    stage.setSize(width, height);
    stage.attachVideo(video);
    stage.setMirror(false);
    stage.setColor(preset.params);

    const out = document.createElement("canvas");
    out.width = width; out.height = height;
    const outCtx = out.getContext("2d", { alpha: false });
    let small = null;
    let smallCtx = null;
    if (kind === "video") {
      const k = Math.min(1, settings.previewLongSide / Math.max(width, height));
      small = document.createElement("canvas");
      small.width = even(width * k); small.height = even(height * k);
      smallCtx = small.getContext("2d", { alpha: false });
    }
    const draw = () => {
      stage.render(performance.now());
      outCtx.drawImage(glCanvas, 0, 0, width, height);
      smallCtx?.drawImage(out, 0, 0, small.width, small.height);
    };
    draw();

    // som original do vídeo (decodificado e regravado junto)
    let context = null;
    let audioSource = null;
    let audioTrackBig = null;
    let audioTrackSmall = null;
    if (kind === "video") {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        context = new AC();
        await context.resume?.();
        const bytes = await blob.arrayBuffer();
        const buffer = await new Promise((resolve, reject) => {
          const p = context.decodeAudioData(bytes, resolve, reject); p?.catch?.(reject);
        });
        const dest = context.createMediaStreamDestination();
        audioSource = context.createBufferSource();
        audioSource.buffer = buffer;
        audioSource.connect(dest);
        audioTrackBig = dest.stream.getAudioTracks()[0] || null;
        audioTrackSmall = audioTrackBig ? audioTrackBig.clone() : null;
      } catch { audioSource = null; }
    }
    cleanup.push(() => context?.close?.().catch(() => {}));

    const bigStream = out.captureStream(settings.fps);
    if (audioTrackBig) bigStream.addTrack(audioTrackBig);
    const big = recorder(bigStream, mimeType, settings.videoBitsPerSecond, settings.audioBitsPerSecond || 96_000);
    let lite = null;
    if (small) {
      const smallStream = small.captureStream(settings.fps);
      if (audioTrackSmall) smallStream.addTrack(audioTrackSmall);
      lite = recorder(smallStream, mimeType, settings.previewVideoBitsPerSecond, settings.previewAudioBitsPerSecond || 40_000);
    }

    big.rec.start(500);
    lite?.rec.start(500);
    await video.play();
    audioSource?.start();
    const startedAt = performance.now();
    const timer = setInterval(() => {
      draw();
      onProgress?.(Math.min(1, (performance.now() - startedAt) / durationMs));
    }, 1000 / settings.fps);
    cleanup.push(() => clearInterval(timer));
    await new Promise(resolve => {
      const end = () => resolve();
      video.onended = () => setTimeout(end, 150);
      setTimeout(end, durationMs + 1500);
    });
    clearInterval(timer);
    draw();
    await new Promise(resolve => setTimeout(resolve, 250));
    try { audioSource?.stop(); } catch { /* já parou */ }
    for (const r of [big, lite]) if (r && r.rec.state !== "inactive") r.rec.stop();
    await Promise.all([big.stopped, lite?.stopped]);
    bigStream.getTracks().forEach(t => t.stop());

    const typeOf = r => String(r.rec.mimeType || mimeType).split(";")[0] || "video/mp4";
    const outBlob = new Blob(big.chunks, { type: typeOf(big) });
    if (outBlob.size < 1000) throw new Error("O vídeo com filtro saiu vazio.");
    const previewBlob = lite ? new Blob(lite.chunks, { type: typeOf(lite) }) : outBlob;
    return { blob: outBlob, previewBlob };
  } finally {
    cleanup.forEach(fn => { try { fn(); } catch { /* ok */ } });
  }
}

