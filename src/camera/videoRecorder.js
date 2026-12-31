/*
  Vídeo de até 30 segundos, com som.
  Grava DUAS versões ao mesmo tempo, a partir do mesmo desenho do palco:
    - original: boa qualidade (vai para o Drive da organização);
    - prévia: leve, para o feed tocar sem pesar (cabe no limite de resposta do servidor).
  Os dois quadros vêm de um canvas 2D que copiamos do palco a cada quadro (o canvas WebGL não pode ser gravado direto
  com segurança em todos os aparelhos).
*/
import { pickRecorderMime } from "./boomerang.js";

const even = value => Math.max(2, Math.round(value / 2) * 2); // H.264 exige dimensões pares

export function videoSupported(settings) {
  const canCapture = typeof HTMLCanvasElement !== "undefined" && "captureStream" in HTMLCanvasElement.prototype;
  return canCapture && Boolean(pickRecorderMime(settings.mimeTypes));
}

async function openMicrophone() {
  try {
    return await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      video: false,
    });
  } catch {
    return null; // sem microfone (ou negado): o vídeo sai sem som
  }
}

function makeRecorder(stream, mimeType, videoBitsPerSecond, audioBitsPerSecond) {
  const options = { mimeType, videoBitsPerSecond };
  if (stream.getAudioTracks().length) options.audioBitsPerSecond = audioBitsPerSecond;
  const recorder = new MediaRecorder(stream, options);
  const chunks = [];
  recorder.ondataavailable = event => { if (event.data?.size) chunks.push(event.data); };
  const stopped = new Promise((resolve, reject) => {
    recorder.onstop = resolve;
    recorder.onerror = event => reject(event.error || new Error("Falha ao gravar o vídeo."));
  });
  return { recorder, chunks, stopped };
}

/**
 * source: canvas (ou função que devolve o canvas) com o palco; renderNow desenha o quadro atual nele.
 * Devolve { stop(): Promise<{ blob, previewBlob, durationMs, width, height, hasAudio }>, cancel(), hasAudio }.
 */
export async function startVideoRecording({ source, renderNow, settings }) {
  const mimeType = pickRecorderMime(settings.mimeTypes);
  if (!mimeType) throw new Error("Este navegador não grava vídeo. Use o modo foto.");

  const scale = Math.min(1, settings.maxLongSide / Math.max(source.width, source.height));
  const width = even(source.width * scale);
  const height = even(source.height * scale);
  const previewScale = Math.min(1, settings.previewLongSide / Math.max(width, height));
  const pw = even(width * previewScale);
  const ph = even(height * previewScale);

  const out = document.createElement("canvas");
  out.width = width; out.height = height;
  const outCtx = out.getContext("2d", { alpha: false });
  const small = document.createElement("canvas");
  small.width = pw; small.height = ph;
  const smallCtx = small.getContext("2d", { alpha: false });
  outCtx.imageSmoothingQuality = "high";
  smallCtx.imageSmoothingQuality = "high";

  const draw = () => {
    renderNow();
    outCtx.drawImage(source, 0, 0, width, height);
    smallCtx.drawImage(out, 0, 0, pw, ph);
  };
  draw();

  const mic = await openMicrophone();
  const audioTrack = mic?.getAudioTracks()[0] || null;

  const bigStream = out.captureStream(settings.fps);
  const smallStream = small.captureStream(settings.fps);
  if (audioTrack) {
    bigStream.addTrack(audioTrack);
    smallStream.addTrack(audioTrack.clone());
  }

  const big = makeRecorder(bigStream, mimeType, settings.videoBitsPerSecond, settings.audioBitsPerSecond);
  const lite = makeRecorder(smallStream, mimeType, settings.previewVideoBitsPerSecond, settings.previewAudioBitsPerSecond);

  let raf = 0;
  let lastDraw = 0;
  let running = true;
  const frameGap = 1000 / settings.fps;
  const loop = now => {
    if (!running) return;
    if (now - lastDraw >= frameGap - 2) { lastDraw = now; draw(); }
    raf = requestAnimationFrame(loop);
  };

  const release = () => {
    running = false;
    cancelAnimationFrame(raf);
    for (const stream of [bigStream, smallStream, mic]) stream?.getTracks().forEach(track => track.stop());
  };

  big.recorder.start(1000);
  lite.recorder.start(1000);
  const startedAt = performance.now();
  raf = requestAnimationFrame(loop);

  let finished = null;
  return {
    hasAudio: Boolean(audioTrack),
    get elapsedMs() { return performance.now() - startedAt; },
    stop() {
      if (finished) return finished;
      finished = (async () => {
        const durationMs = Math.round(performance.now() - startedAt);
        draw(); // quadro final
        running = false;
        cancelAnimationFrame(raf);
        await new Promise(resolve => setTimeout(resolve, 250)); // deixa o último quadro entrar
        try {
          if (big.recorder.state !== "inactive") big.recorder.stop();
          if (lite.recorder.state !== "inactive") lite.recorder.stop();
          await Promise.all([big.stopped, lite.stopped]);
        } finally {
          release();
        }
        const baseType = String(big.recorder.mimeType || mimeType).split(";")[0] || "video/mp4";
        const blob = new Blob(big.chunks, { type: baseType });
        const previewBlob = new Blob(lite.chunks, { type: String(lite.recorder.mimeType || mimeType).split(";")[0] || baseType });
        if (!blob.size || !previewBlob.size) throw new Error("O vídeo saiu vazio. Tente de novo.");
        return { blob, previewBlob, durationMs, width, height, hasAudio: Boolean(audioTrack) };
      })();
      return finished;
    },
    cancel() {
      if (finished) return;
      finished = Promise.resolve(null);
      try { if (big.recorder.state !== "inactive") big.recorder.stop(); } catch { /* já parou */ }
      try { if (lite.recorder.state !== "inactive") lite.recorder.stop(); } catch { /* já parou */ }
      release();
    },
  };
}
