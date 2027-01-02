import { filtrosConfig, getEnabledEffects } from "../camera/filtrosConfig.js";
import { openMusicPicker } from "../ui/musicPicker.js";
import { previewMusic, setMusicVolume, stopMusic } from "../lib/music.js";
import { canMixVolume, setElementVolume } from "../lib/volume.js";
import { applyStillFilter } from "../camera/stillFilter.js";
import { MUSIC_STYLES, musicChipInner, normalizeMusicStyle } from "../ui/musicChip.js";
import { enableMusicDrag } from "../ui/musicDrag.js";
import { config } from "../config.js";
import { publishCapture } from "../lib/drive.js";
import { deleteDraft, saveDraft } from "../lib/drafts.js";
import { clearPendingCapture, savePendingCapture } from "../lib/pending-upload.js";
import { escapeHtml, uuid } from "../lib/utils.js";
import { icons } from "../ui/icons.js";
import { toast } from "../ui/toast.js";

/*
  Tela da câmera. O código pesado (Three.js, MediaPipe, WebGL) só é baixado quando ela abre.

  openCamera({ restore, onPublished }) -> fecha sozinha ao publicar ou ao tocar em fechar.
  restore: { file, meta } de uma captura que ficou pela metade (queda de internet, recarga da página).
*/

const svgAttrs = 'fill="none" stroke="currentColor" stroke-width="1.9"';

function chip({ id, label, group, thumb, swatch, pressed }) {
  const inner = swatch
    ? `<span class="chip-thumb" style="background:${swatch}"></span>`
    : `<span class="chip-thumb">${thumb ? `<img src="${thumb}" alt="" loading="lazy" />` : icons.none.replace("<svg", `<svg width="28" height="28" ${svgAttrs}`)}</span>`;
  return `<button class="chip" type="button" data-${group}="${id}" aria-pressed="${pressed}">${inner}<span>${escapeHtml(label)}</span></button>`;
}

/*
  Modo "pick" (usado pelas colagens): só foto, sem boomerang, sem publicar e sem galeria.
  Ao confirmar, chama onPick({ blob, width, height }) e fecha. Só entra imagem tirada aqui dentro.
*/
export async function openCamera({ restore = null, onPublished = () => {}, onSaved = () => {}, pick = null, draft = null } = {}) {
  stopMusic();
  const effects = getEnabledEffects();

  const root = document.createElement("div");
  root.className = "studio";
  root.setAttribute("role", "dialog");
  root.setAttribute("aria-modal", "true");
  root.setAttribute("aria-label", "Câmera da formatura");
  root.innerHTML = `
    <div class="stage-wrap" data-wrap>
      <div class="stage" data-stage style="width:0;height:0">
        <video class="is-source" playsinline muted autoplay></video>
        <canvas></canvas>
        <div class="rec-bar" data-recbar></div>
        <div class="stage-note" data-note hidden></div>
      </div>
    </div>
    <div class="studio-top">
      <button class="round-btn glass" type="button" data-act="close" aria-label="Fechar câmera">${icons.close}</button>
      <div class="studio-actions">
        <button class="round-btn glass" type="button" data-act="flash" aria-label="Flash" aria-pressed="false" hidden>${icons.bolt}</button>
        <button class="round-btn glass" type="button" data-act="flip" aria-label="Virar câmera">${icons.flip}</button>
      </div>
    </div>
    <div class="studio-music" data-topmusic hidden></div>
    <div class="flash-hint" data-flashhint hidden>Dica: o brilho do celular regula a força do flash da frente</div>
    <div class="studio-rail" data-rail></div>
    <div class="studio-bottom" data-bottom></div>
    <div class="screen-flash" data-screenflash aria-hidden="true"></div>`;
  document.body.appendChild(root);
  document.documentElement.style.overflow = "hidden";

  const wrap = root.querySelector("[data-wrap]");
  const stageEl = root.querySelector("[data-stage]");
  const video = root.querySelector("video");
  const canvas = root.querySelector("canvas");
  const note = root.querySelector("[data-note]");
  const recBar = root.querySelector("[data-recbar]");
  const bottom = root.querySelector("[data-bottom]");
  const rail = root.querySelector("[data-rail]");
  const topMusic = root.querySelector("[data-topmusic]");
  const flashHint = root.querySelector("[data-flashhint]");
  const flipButton = root.querySelector('[data-act="flip"]');
  const flashButton = root.querySelector('[data-act="flash"]');
  const screenFlash = root.querySelector("[data-screenflash]");

  let studio = null;
  let closed = false;
  let mode = "photo"; // "photo" | "boomerang" | "video"
  let recording = null; // controle da gravação de vídeo em andamento
  let recTimer = 0;
  let panel = null; // "filters" | "effects" | null (câmera limpa, como no Instagram)
  let busy = false;
  let chosenMusic = null; // música escolhida antes de gravar/tirar
  let capture = null; // { blob, mediaType, uploadGroupId, durationMs, width, height }
  let reviewUrl = null;
  let videoSize = { width: 9, height: 16 };

  /* ---------- flash ---------- */
  // Câmera de trás: a lanterna acende só na hora do clique (onde o aparelho deixa).
  // Câmera da frente: a tela acende em branco na foto, e vira um "anel de luz" enquanto grava o boomerang.
  const FLASH_KEY = "feed_flash_on";
  const FLASH_HINT_KEY = "feed_flash_hint";
  const store = {
    get: key => { try { return localStorage.getItem(key); } catch { return null; } },
    set: (key, value) => { try { localStorage.setItem(key, value); } catch { /* sem armazenamento */ } },
  };
  let flashOn = store.get(FLASH_KEY) === "1";
  let topVisible = true;
  // Vídeo longo não usa o flash de tela (esconderia os controles por até 30 segundos); só a lanterna da câmera de trás.
  const flashAvailable = () => Boolean(studio) && (studio.facing === "user" ? mode !== "video" : studio.torchSupported);
  const refreshFlashButton = () => {
    flashButton.hidden = !topVisible || !flashAvailable();
    flashHint.hidden = flashButton.hidden || studio?.facing !== "user";
    flashButton.setAttribute("aria-pressed", String(flashOn));
    flashButton.setAttribute("aria-label", flashOn ? "Flash ligado" : "Flash desligado");
  };
  const setTopButtons = visible => {
    topVisible = visible;
    flipButton.hidden = !visible;
    refreshFlashButton();
  };
  /**
   * Acende a luz para o clique e devolve a função que apaga. Sem flash ligado (ou sem como acender) não faz nada.
   * kind: "photo" (tela toda em branco por instantes) ou "video" (anel de luz com a prévia visível).
   */
  async function lightUp(kind) {
    if (!flashOn || !flashAvailable()) return { off: async () => {}, screen: false };
    // O flash só entra quando precisa: em ambiente claro ele estoura a foto, então não acende. No meio-termo a força é menor.
    const dark = studio.darkness;
    const power = dark < 0.18 ? 0 : Math.min(1, 0.55 + ((dark - 0.18) / 0.42) * 0.45);
    if (power === 0) {
      showNote("Ambiente claro: flash não foi necessário");
      setTimeout(() => !busy && !recording && showNote(""), 1400);
      return { off: async () => {}, screen: false };
    }
    if (studio.facing === "user") {
      screenFlash.style.setProperty("--flash", String(power));
      // a cor do anel (vídeo) também acompanha a força
      root.style.setProperty("--ring-bg", `rgb(${Math.round(10 + 245 * power)}, ${Math.round(24 + 229 * power)}, ${Math.round(46 + 200 * power)})`);
      if (kind === "photo") { screenFlash.innerHTML = "<span>Olhe para a câmera</span>"; screenFlash.classList.add("is-on"); }
      else root.classList.add("is-ringlight");
      studio.setLightBoost(true); // só a luz da tela: sem clarear a imagem por software
      // Espera a luz da tela chegar ao rosto e a câmera ajustar a exposição.
      await studio.waitLightSettled(kind === "photo" ? 1300 : 700, kind === "photo" ? 2800 : 1400, true);
      return {
        screen: kind === "photo",
        off: async () => { studio?.setLightBoost(false); screenFlash.classList.remove("is-on"); screenFlash.innerHTML = ""; root.classList.remove("is-ringlight"); },
      };
    }
    // Câmera de trás: acende a lanterna e só tira a foto depois que a exposição do aparelho se ajustou a ela.
    const ok = await studio.setTorch(true);
    if (!ok) return { screen: false, off: async () => {} };
    studio.setLightBoost(true); // sem ganho digital por cima da lanterna
    await studio.waitLightSettled(kind === "photo" ? 900 : 500, kind === "photo" ? 2200 : 1000, true);
    return { screen: false, off: async () => { studio?.setLightBoost(false); await studio.setTorch(false); } };
  }

  const showNote = text => {
    note.textContent = text;
    note.hidden = !text;
  };

  /* ---------- tamanho do palco: encaixa a imagem sem cortar e sem esticar ---------- */
  function layoutStage() {
    const box = wrap.getBoundingClientRect();
    const availW = Math.max(0, box.width);
    const availH = Math.max(0, box.height);
    if (!availW || !availH) return;
    const scale = Math.min(availW / videoSize.width, availH / videoSize.height);
    stageEl.style.width = `${Math.floor(videoSize.width * scale)}px`;
    stageEl.style.height = `${Math.floor(videoSize.height * scale)}px`;
  }
  // A câmera fica ENTRE o topo e os controles: nada de botão ou painel por cima da imagem e dos efeitos.
  // Sempre que o topo ou o painel de baixo mudam de altura (abas, listas, revisão), o palco se recalcula.
  const topEl = root.querySelector(".studio-top");
  const syncInsets = () => {
    root.style.setProperty("--top-h", `${topEl.offsetHeight}px`);
    root.style.setProperty("--bottom-h", `${bottom.offsetHeight}px`);
    layoutStage();
  };
  const onResize = () => syncInsets();
  let resizeObserver = null;
  if ("ResizeObserver" in window) {
    resizeObserver = new ResizeObserver(syncInsets);
    resizeObserver.observe(wrap);
    resizeObserver.observe(topEl);
    resizeObserver.observe(bottom);
  }
  window.visualViewport?.addEventListener("resize", onResize);
  window.addEventListener("resize", onResize);
  window.addEventListener("orientationchange", onResize);

  const onVisibility = () => {
    if (document.hidden && recording) stopVideo(); // o navegador pausa o desenho em segundo plano: encerra a gravação aqui
    if (!document.hidden && studio?.isOpen) studio.resume();
  };
  document.addEventListener("visibilitychange", onVisibility);

  /* ---------- fechar ---------- */
  function close() {
    if (closed) return;
    closed = true;
    stopMusic();
    window.removeEventListener("resize", onResize);
    window.visualViewport?.removeEventListener("resize", onResize);
    resizeObserver?.disconnect();
    window.removeEventListener("orientationchange", onResize);
    document.removeEventListener("visibilitychange", onVisibility);
    document.removeEventListener("keydown", onKey);
    if (reviewUrl) URL.revokeObjectURL(reviewUrl);
    clearInterval(recTimer);
    recording?.cancel();
    recording = null;
    studio?.dispose();
    root.remove();
    document.documentElement.style.overflow = "";
  }
  const onKey = event => {
    if (event.key === "Escape" && !busy) close();
  };
  document.addEventListener("keydown", onKey);
  root.querySelector('[data-act="close"]').addEventListener("click", () => {
    if (!busy) close();
  });

  /* ---------- painel inferior: controles ---------- */
  // Música no alto: em vídeo/boomerang já antes de gravar; na foto só aparece depois de tirada (na revisão).
  function renderTopMusic() {
    const show = !pick && !capture && !recording && mode !== "photo";
    topMusic.hidden = !show;
    if (!show) return;
    topMusic.innerHTML = chosenMusic
      ? `<button type="button" class="music-add" data-topmusic-act>♪ ${escapeHtml(chosenMusic.title || "Música")} · tirar</button>`
      : `<button type="button" class="music-add" data-topmusic-act>♪ Música</button>`;
    topMusic.querySelector("button").onclick = () => {
      if (busy) return;
      if (chosenMusic) { chosenMusic = null; stopMusic(); renderTopMusic(); return; }
      openMusicPicker(root, { onPick: track => { chosenMusic = { x: 0.05, y: 0.95, style: "cover", ...track }; renderTopMusic(); previewMusic(track.id, 1); } });
    };
  }

  function renderControls() {
    renderTopMusic();
    rail.hidden = false;
    rail.innerHTML = `
      <button class="rail-btn" type="button" data-panel="filters" aria-pressed="${panel === "filters"}"><span class="glass">${icons.palette}</span><small>Filtros</small></button>
      ${effects.length ? `<button class="rail-btn" type="button" data-panel="effects" aria-pressed="${panel === "effects"}"><span class="glass">${icons.sparkle}</span><small>Efeitos</small></button>` : ""}`;
    bottom.innerHTML = `
      <div data-panel-body></div>
      <div class="capture-row">
        ${pick || mode !== "photo" ? "<span></span>" : `<label class="rail-btn native-cam" title="Câmera do celular: flash de verdade e foto em alta qualidade, sem filtros e efeitos"><span class="glass">${icons.camera}</span><small>Nativa</small><input type="file" accept="image/*" capture="environment" hidden data-native /></label>`}
        <button class="shutter${recording ? " is-recording" : ""}" type="button" data-act="shoot" aria-label="${shootLabel()}"><span>${recording ? "" : icons.cap.replace("<svg", '<svg width="30" height="30"')}</span></button>
        <span></span>
      </div>
      <div class="mode-switch" role="group" aria-label="Tipo de registro">
        <button type="button" data-mode="photo" aria-pressed="${mode === "photo"}">${pick ? escapeHtml(pick.title || "Foto") : "Foto"}</button>
        ${pick ? "" : `<button type="button" data-mode="video" aria-pressed="${mode === "video"}" ${studio?.supportsVideo === false ? "disabled title=\"Este navegador não grava vídeo\"" : ""}>Vídeo</button>`}
        ${pick ? "" : `<button type="button" data-mode="boomerang" aria-pressed="${mode === "boomerang"}" ${studio?.supportsBoomerang === false ? "disabled title=\"Este navegador não grava boomerang\"" : ""}>Boomerang</button>`}
      </div>`;
    renderPanelBody();
  }

  const shootLabel = () => (mode === "photo" ? "Tirar foto" : mode === "video" ? (recording ? "Parar a gravação" : "Gravar vídeo") : "Gravar boomerang");

  function renderPanelBody() {
    const body = bottom.querySelector("[data-panel-body]");
    if (!body) return;
    const keepScroll = body.querySelector(".rail")?.scrollLeft || 0;
    queueMicrotask(() => { const rail = body.querySelector(".rail"); if (rail && keepScroll) rail.scrollLeft = keepScroll; });
    if (!panel) {
      body.innerHTML = "";
    } else if (panel === "filters") {
      body.innerHTML = `<div class="rail">${presets().map(p => chip({ id: p.id, label: p.label, group: "preset", swatch: p.swatch, pressed: (studio?.presetId || "original") === p.id })).join("")}</div>`;
    } else if (panel === "effects") {
      body.innerHTML = `<div class="rail">${effects.map(e => chip({ id: e.id, label: e.label, group: "effect", thumb: e.thumb, pressed: (studio?.effectId || "none") === e.id })).join("")}</div>`;
    }
  }
  const presets = () => filtrosConfig.colorPresets;

  // Câmera nativa do celular: usa o flash de verdade e a qualidade total do aparelho (sem filtros nem efeitos).
  async function onNativePhoto(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || busy) return;
    if (!file.type.startsWith("image/")) return toast("Escolha uma imagem.", "error");
    let width = null;
    let height = null;
    try {
      const bitmap = await createImageBitmap(file); // já considera a rotação gravada pelo celular
      width = bitmap.width; height = bitmap.height; bitmap.close?.();
    } catch { /* sem medidas: o feed usa o formato padrão */ }
    capture = { blob: file, mediaType: "photo", uploadGroupId: uuid(), width, height };
    savePendingCapture(file, { mediaType: "photo", uploadGroupId: capture.uploadGroupId, width, height }).catch(() => {});
    showReview();
  }
  bottom.addEventListener("change", event => { if (event.target.matches?.("[data-native]")) onNativePhoto(event); });
  bottom.addEventListener("click", event => { const i = event.target.closest?.(".native-cam")?.querySelector("[data-native]"); if (i) i.setAttribute("capture", studio?.facing === "user" ? "user" : "environment"); }, true);

  const onControls = async event => {
    if (busy) return;
    const target = event.target.closest("button");
    if (!target) return;
    if (recording && target.dataset.act !== "shoot") return; // gravando: só o botão grande (parar) responde

    if (target.dataset.panel) {
      panel = panel === target.dataset.panel ? null : target.dataset.panel;
      rail.querySelectorAll("[data-panel]").forEach(el => el.setAttribute("aria-pressed", String(el.dataset.panel === panel)));
      renderPanelBody();
    } else if (target.dataset.mode) {
      mode = target.dataset.mode;
      bottom.querySelectorAll("[data-mode]").forEach(el => el.setAttribute("aria-pressed", String(el.dataset.mode === mode)));
      bottom.querySelector('[data-act="shoot"]').setAttribute("aria-label", shootLabel());
      showNote(mode === "boomerang" ? "Toque e se mexa por um segundo." : mode === "video" ? "Vídeo de até 30 segundos, com som." : "");
      if (mode !== "photo") setTimeout(() => !busy && !recording && showNote(""), 2600);
      refreshFlashButton();
      renderControls();
    } else if (target.dataset.preset) {
      studio?.setPreset(target.dataset.preset);
      target.parentElement.querySelectorAll("[data-preset]").forEach(el => el.setAttribute("aria-pressed", String(el === target)));
    } else if (target.dataset.effect) {
      await chooseEffect(target);
    } else if (target.dataset.act === "shoot") {
      if (mode === "video") await toggleVideo();
      else await shoot();
    }
  };
  bottom.addEventListener("click", onControls);
  rail.addEventListener("click", onControls);

  async function chooseEffect(target) {
    const id = target.dataset.effect;
    if (!studio) return;
    const rail = target.parentElement;
    if (id !== "none") showNote("Preparando o efeito…");
    busy = true;
    const result = await studio.setEffect(id);
    busy = false;
    showNote("");
    if (!result.ok) {
      toast(result.reason === "tracker"
        ? "Não foi possível ligar o rastreamento de rosto neste aparelho."
        : "A imagem desse efeito não foi encontrada.", "error", 4500);
    }
    renderPanelBody();
  }

  /* ---------- captura ---------- */
  function flash() {
    const el = document.createElement("div");
    el.style.cssText = "position:absolute;inset:0;background:#fff;opacity:.9;pointer-events:none;transition:opacity .35s ease";
    stageEl.appendChild(el);
    requestAnimationFrame(() => { el.style.opacity = "0"; });
    setTimeout(() => el.remove(), 450);
  }

  async function shoot() {
    if (!studio?.isOpen || busy) return;
    busy = true;
    const shutter = bottom.querySelector('[data-act="shoot"]');
    shutter.disabled = true;
    let light = { off: async () => {}, screen: false };
    stopMusic(); // a prévia da música não pode sair no microfone nem atrapalhar o registro
    try {
      if (mode === "photo") {
        // Câmera de trás sem filtro: a foto sai pela câmera do próprio aparelho (mesma qualidade, flash de verdade).
        if (studio.canNativeStill()) {
          const native = await studio.captureNativePhoto({ flash: flashOn });
          if (native) {
            capture = { blob: native.blob, mediaType: "photo", uploadGroupId: uuid(), width: native.width, height: native.height };
            if (!pick) try { savePendingCapture(new File([capture.blob], "foto.jpg", { type: capture.blob.type }), { mediaType: "photo", uploadGroupId: capture.uploadGroupId, width: capture.width, height: capture.height }).catch(() => {}); } catch { /* sem cópia local */ }
            showNote(""); busy = false; showReview();
            return;
          }
        }
        light = await lightUp("photo");
        studio.freezeLight(true); // a luz fica como a pessoa viu, sem mudar no meio do registro
        if (!light.screen) flash();
        const shot = await studio.capturePhoto();
        studio.freezeLight(false);
        await light.off(); // apaga logo depois do clique
        capture = { blob: shot.blob, mediaType: "photo", uploadGroupId: uuid(), width: shot.width, height: shot.height };
      } else {
        showNote("Mexa! Gravando…");
        recBar.style.width = "0";
        light = await lightUp("video");
        studio.freezeLight(true);
        // A barra enche junto com a gravação (a parte que será repetida). Depois, só monta o vai-e-volta.
        const result = await studio.recordBoomerang(progress => {
          if (progress.phase === "capture") recBar.style.width = `${Math.round(progress.value * 100)}%`;
          else {
            light.off(); // acabou de gravar: apaga a luz
            light = { off: async () => {}, screen: false };
            showNote("Montando o boomerang…"); recBar.classList.add("is-busy");
          }
        });
        studio.freezeLight(false);
        await light.off();
        recBar.classList.remove("is-busy");
        capture = { blob: result.blob, mediaType: "boomerang", uploadGroupId: uuid(), durationMs: result.durationMs, width: result.width, height: result.height };
      }
      // Cópia de segurança em segundo plano: nunca pode travar a tela de revisão (o IndexedDB do iOS às vezes não responde).
      if (!pick) try {
        savePendingCapture(
          new File([capture.blob], capture.mediaType === "photo" ? "foto.jpg" : "boomerang", { type: capture.blob.type }),
          { mediaType: capture.mediaType, uploadGroupId: capture.uploadGroupId, durationMs: capture.durationMs, width: capture.width, height: capture.height },
        ).catch(() => {});
      } catch { /* sem cópia local */ }
      showNote("");
      recBar.style.width = "0";
      busy = false;
      showReview();
    } catch (error) {
      console.error(error);
      studio?.freezeLight(false);
      await light.off();
      showNote("");
      recBar.style.width = "0";
      toast(error.message || "Não foi possível registrar. Tente de novo.", "error", 5000);
      busy = false;
      shutter.disabled = false;
    }
  }

  /* ---------- vídeo (até 30 segundos, com som) ---------- */
  const clock = ms => `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, "0")}`;
  const VIDEO_MAX_MS = filtrosConfig.video.maxMs;

  async function toggleVideo() {
    if (recording) return stopVideo();
    if (!studio?.isOpen || busy) return undefined;
    busy = true;
    const shutter = bottom.querySelector('[data-act="shoot"]');
    shutter.disabled = true;
    stopMusic();
    try {
      const light = await lightUp("video"); // lanterna da câmera de trás, se ligada
      studio.freezeLight(false);
      recording = await studio.startVideo();
      recording.light = light;
      if (!recording.hasAudio) toast("Sem microfone: este vídeo vai sem som.", "info", 4000);
    } catch (error) {
      console.error(error);
      recording = null;
      toast(error.message || "Não foi possível gravar o vídeo.", "error", 5000);
      busy = false;
      renderControls();
      return undefined;
    }
    busy = false;
    setTopButtons(false);
    rail.hidden = true;
    renderControls();
    rail.hidden = true;
    recBar.style.width = "0";
    const tick = () => {
      if (!recording) return;
      const elapsed = recording.elapsedMs;
      recBar.style.width = `${Math.min(100, (elapsed / VIDEO_MAX_MS) * 100)}%`;
      showNote(`● ${clock(elapsed)} / ${clock(VIDEO_MAX_MS)}`);
      if (elapsed >= VIDEO_MAX_MS - 150) stopVideo();
    };
    tick();
    recTimer = setInterval(tick, 200);
    return undefined;
  }

  async function stopVideo() {
    const current = recording;
    if (!current) return;
    clearInterval(recTimer);
    recording = null;
    busy = true;
    showNote("Finalizando o vídeo…");
    recBar.classList.add("is-busy");
    try {
      const result = await current.stop();
      await current.light?.off();
      if (!result) throw new Error("Gravação cancelada.");
      if (result.previewBlob.size > config.videoPreviewMaxBytes || result.blob.size > config.maxPhotoBytes) {
        throw new Error("O vídeo ficou pesado demais para publicar. Grave um mais curto.");
      }
      capture = { blob: result.blob, previewBlob: result.previewBlob, mediaType: "video", uploadGroupId: uuid(), durationMs: result.durationMs, width: result.width, height: result.height };
      showNote("");
      recBar.classList.remove("is-busy");
      recBar.style.width = "0";
      busy = false;
      showReview();
    } catch (error) {
      console.error(error);
      await current.light?.off();
      showNote("");
      recBar.classList.remove("is-busy");
      recBar.style.width = "0";
      toast(error.message || "Não foi possível finalizar o vídeo.", "error", 5000);
      busy = false;
      setTopButtons(true);
      renderControls();
    }
  }

  /* ---------- revisão e publicação ---------- */
  function showReview() {
    studio?.pause();
    if (reviewUrl) URL.revokeObjectURL(reviewUrl);
    reviewUrl = URL.createObjectURL(capture.blob);

    if (capture.width && capture.height) {
      videoSize = { width: capture.width, height: capture.height };
      layoutStage();
    }
    capture.originalBlob = capture.originalBlob || capture.blob; // para voltar ao "Original" depois de um filtro
    capture.originalPreview = capture.originalPreview !== undefined ? capture.originalPreview : capture.previewBlob || null;
    if (!pick && !capture.music && chosenMusic) capture.music = chosenMusic;
    chosenMusic = null;
    capture.musicVolume = capture.musicVolume ?? 1;
    capture.videoVolume = capture.videoVolume ?? 1;
    stageEl.querySelectorAll("[data-review], [data-music-slot], [data-music-layer]").forEach(el => el.remove());
    canvas.style.visibility = "hidden";
    const media = capture.mediaType === "boomerang"
      ? `<video data-review src="${reviewUrl}" autoplay muted loop playsinline></video>`
      : `<img data-review src="${reviewUrl}" alt="Prévia do que você registrou" />`;
    const mediaHtml = capture.mediaType === "video"
      ? `<video data-review src="${reviewUrl}" controls autoplay playsinline></video>`
      : media;
    stageEl.insertAdjacentHTML("beforeend", mediaHtml);
    const reviewVideo = stageEl.querySelector("video[data-review]");
    if (reviewVideo) {
      const isClip = capture.mediaType === "video";
      reviewVideo.muted = !isClip; // boomerang nunca tem som
      if (!isClip) reviewVideo.defaultMuted = true;
      if (isClip) setElementVolume(reviewVideo, capture.videoVolume);
      reviewVideo.play?.().catch(() => { if (isClip) { reviewVideo.muted = true; reviewVideo.play?.().catch(() => {}); } });
    }
    setTopButtons(false);
    // Mesmo botão "Filtros" da câmera, na lateral; a fileira abre embaixo das ações (nada fica acima de "Publicar").
    rail.hidden = false;
    rail.innerHTML = `<button class="rail-btn" type="button" data-rtoggle aria-pressed="false"><span class="glass">${icons.palette}</span><small>Filtros</small></button>`;
    topMusic.hidden = true;

    bottom.innerHTML = `
      <div class="upload-info" data-info hidden>
        <strong data-label>Preparando</strong>
        <div class="progress"><div data-bar></div></div>
        <p data-hint>Não feche esta tela. Se a internet cair, a próxima tentativa continua de onde parou.</p>
      </div>
      <div class="review-actions">
        <button class="btn btn-primary btn-block" type="button" data-act="publish">${pick ? "Usar esta foto" : "Publicar no feed"}</button>
        ${pick ? "" : `<button class="btn btn-ghost btn-block" type="button" data-act="draft">${capture.draftId ? "Salvar alterações no rascunho" : "Salvar em Meus cliques (sem publicar)"}</button>`}
        <button class="btn btn-ghost btn-block" type="button" data-act="retake">${capture.mediaType === "photo" ? "Tirar outra" : "Gravar outro"}</button>
      </div>
      <div class="review-vol" data-vol></div>
      ${`<div class="rail review-filters" data-rfilters hidden>${presets().map(p => chip({ id: p.id, label: p.label, group: "rfilter", swatch: p.swatch, pressed: (capture.presetId || "original") === p.id })).join("")}</div>`}`;
    if (!pick) mountMusicSlot();
    renderVolumes();
    bottom.querySelector("[data-rfilters]")?.addEventListener("click", onReviewFilter);
    rail.querySelector("[data-rtoggle]").onclick = event => {
      const row = bottom.querySelector("[data-rfilters]");
      row.hidden = !row.hidden;
      event.currentTarget.setAttribute("aria-pressed", String(!row.hidden));
    };
    bottom.querySelector('[data-act="draft"]')?.addEventListener("click", saveForLater);
    bottom.querySelector('[data-act="publish"]').addEventListener("click", publish);
    bottom.querySelector('[data-act="retake"]').addEventListener("click", retake);
  }

  // Volumes: só em vídeo, onde o som do ambiente, a voz e a música se misturam.
  function renderVolumes() {
    const box = bottom.querySelector("[data-vol]");
    if (!box || !capture) return;
    const hasVideo = capture.mediaType === "video";
    const hasMusic = Boolean(capture.music);
    box.hidden = !hasVideo;
    box.innerHTML = hasVideo ? `
      <label>Som do vídeo<input type="range" min="0" max="1" step="0.05" value="${capture.videoVolume}" data-vol-video /></label>
      ${hasMusic ? `<label>Música<input type="range" min="0" max="1" step="0.05" value="${capture.musicVolume}" data-vol-music ${canMixVolume ? "" : "disabled"} /></label>${canMixVolume ? "" : `<small>Este navegador não deixa o app mudar o volume da música. Ajuste pelos botões do aparelho e use o Som do vídeo para equilibrar.</small>`}` : ""}` : "";
    box.querySelector("[data-vol-video]")?.addEventListener("input", e => {
      capture.videoVolume = Number(e.target.value);
      const v = stageEl.querySelector("video[data-review]");
      if (v) setElementVolume(v, capture.videoVolume);
    });
    box.querySelector("[data-vol-music]")?.addEventListener("input", e => {
      capture.musicVolume = Number(e.target.value);
      setMusicVolume(capture.musicVolume);
    });
  }

  let filterToken = 0;
  async function onReviewFilter(event) {
    const b = event.target.closest("[data-rfilter]");
    if (!b || !capture?.originalBlob || busy) return;
    const id = b.dataset.rfilter;
    if ((capture.presetId || "original") === id) return;
    const token = ++filterToken;
    const chips = b.parentElement.querySelectorAll("[data-rfilter]");
    chips.forEach(el => el.setAttribute("aria-pressed", String(el === b)));
    const isVideo = capture.mediaType !== "photo";
    const setMedia = () => {
      if (reviewUrl) URL.revokeObjectURL(reviewUrl);
      reviewUrl = URL.createObjectURL(capture.blob);
      const el = stageEl.querySelector("[data-review]");
      if (!el) return;
      el.src = reviewUrl;
      if (el.tagName === "VIDEO") {
        if (capture.mediaType === "video") setElementVolume(el, capture.videoVolume ?? 1);
        el.play?.().catch(() => {});
      }
    };
    try {
      if (!isVideo) {
        const out = id === "original" ? capture.originalBlob : await applyStillFilter(capture.originalBlob, id);
        if (token !== filterToken || !capture) return;
        capture.blob = out;
        capture.presetId = id;
        setMedia();
        return;
      }
      if (id === "original") {
        capture.blob = capture.originalBlob; capture.previewBlob = capture.originalPreview; capture.presetId = id;
        setMedia();
        return;
      }
      // Vídeo e boomerang: o filtro é gravado de novo em tempo real. Trava a tela até terminar.
      busy = true;
      stageEl.querySelector("video[data-review]")?.pause();
      const { applyVideoFilter } = await import("../camera/videoFilter.js");
      const done = await applyVideoFilter(capture.originalBlob, id, {
        kind: capture.mediaType === "boomerang" ? "boomerang" : "video",
        onProgress: ratio => showNote(`Aplicando o filtro… ${Math.round(ratio * 100)}%`),
      });
      showNote("");
      if (token !== filterToken || !capture) { busy = false; return; }
      capture.blob = done.blob;
      capture.previewBlob = capture.mediaType === "boomerang" ? null : done.previewBlob;
      capture.presetId = id;
      busy = false;
      setMedia();
    } catch (error) {
      console.warn(error);
      busy = false;
      showNote("");
      chips.forEach(el => el.setAttribute("aria-pressed", String((el.dataset.rfilter) === (capture?.presetId || "original"))));
      stageEl.querySelector("video[data-review]")?.play?.().catch(() => {});
      toast("Não foi possível aplicar este filtro. A publicação segue como estava.", "error", 4500);
    }
  }


  // A música fica como uma pílula sobre a própria foto (como nos stories), não ao lado das ações de publicar.
  function mountMusicSlot() {
    stageEl.querySelector("[data-music-slot]")?.remove();
    // Mesmo lugar do botão de música da câmera: no alto, ao centro.
    topMusic.hidden = false;
    topMusic.innerHTML = `<div class="music-slot" data-music-slot></div>`;
    renderMusicSlot();
  }

  function renderMusicSlot() {
    const slot = topMusic.querySelector("[data-music-slot]");
    if (!slot || !capture) return;
    const music = capture.music;
    const style = normalizeMusicStyle(music?.style);
    stageEl.querySelector("[data-music-layer]")?.remove();
    slot.innerHTML = music
      ? `<div class="music-styles" role="radiogroup" aria-label="Como a música aparece na publicação">${MUSIC_STYLES.map(o => `<button type="button" role="radio" data-music-style="${o.id}" aria-checked="${o.id === style}">${o.label}</button>`).join("")}<button type="button" data-music-remove aria-label="Tirar a música">Tirar ✕</button></div>`
      : `<button class="music-add" type="button" data-music-add>♪ Música</button>`;
    slot.querySelectorAll("[data-music-style]").forEach(b => b.addEventListener("click", () => { capture.music = { ...capture.music, style: b.dataset.musicStyle }; renderMusicSlot(); }));
    slot.querySelector("[data-music-add]")?.addEventListener("click", () => openMusicPicker(root, { onPick: track => { capture.music = { x: 0.05, y: 0.95, style: "cover", ...track }; renderMusicSlot(); renderVolumes(); previewMusic(track.id, capture.musicVolume ?? 1); } }));
    slot.querySelector("[data-music-remove]")?.addEventListener("click", () => { capture.music = null; stopMusic(); renderMusicSlot(); renderVolumes(); });
    if (music && style !== "none") {
      // o chip fica sobre a foto e pode ser arrastado para onde a pessoa quiser
      stageEl.insertAdjacentHTML("beforeend", `<div class="music-layer-edit" data-music-layer><div class="music-chip is-floating is-${style}">${musicChipInner(music, style)}</div></div>`);
      const layer = stageEl.querySelector("[data-music-layer]");
      enableMusicDrag(layer, layer.firstElementChild, {
        get: () => ({ x: capture.music?.x ?? 0.05, y: capture.music?.y ?? 0.95 }),
        set: pos => { if (capture.music) capture.music = { ...capture.music, ...pos }; },
      });
    }
  }

  async function retake() {
    if (busy) return;
    stopMusic();
    capture = null;
    if (!pick) await clearPendingCapture();
    if (reviewUrl) URL.revokeObjectURL(reviewUrl);
    reviewUrl = null;
    stageEl.querySelectorAll("[data-review]").forEach(el => el.remove());
    setTopButtons(true);
    canvas.style.visibility = "";
    if (!studio?.isOpen) {
      await startCamera();
      return;
    }
    videoSize = studio.size;
    layoutStage();
    studio.unpause();
    renderControls();
  }

  async function saveForLater() {
    if (busy || !capture) return;
    const saved = await saveDraft(capture.blob, { kind: capture.draftKind || (capture.mediaType === "boomerang" ? "boomerang" : capture.mediaType === "video" ? "video" : "foto"), previewBlob: capture.previewBlob || null, music: capture.music || null, width: capture.width, height: capture.height, durationMs: capture.durationMs });
    if (!saved) return toast("Não foi possível guardar neste aparelho. Publique agora ou tire outra.", "error", 5000);
    await clearPendingCapture();
    if (capture.draftId) await deleteDraft(capture.draftId).catch(() => {});
    toast(capture.draftId ? "Rascunho atualizado." : capture.mediaType === "boomerang" ? "Boomerang guardado em Meus cliques. Publique quando quiser." : capture.mediaType === "video" ? "Vídeo guardado em Meus cliques. Publique quando quiser." : "Guardada em Meus cliques. Publique quando quiser.");
    close();
    onSaved(saved);
  }

  async function publish() {
    if (busy || !capture) return;
    if (pick) {
      const result = { blob: capture.blob, width: capture.width, height: capture.height };
      // Toda foto tirada na colagem também fica guardada em Meus cliques para usar de novo.
      saveDraft(capture.blob, { kind: "foto", width: capture.width, height: capture.height }).catch(() => {});
      close();
      pick.onPick(result);
      return;
    }
    if (!navigator.onLine) {
      toast("Você está sem internet. Tente de novo quando voltar.", "error");
      return;
    }
    busy = true;
    const publishButton = bottom.querySelector('[data-act="publish"]');
    const retakeButton = bottom.querySelector('[data-act="retake"]');
    const info = bottom.querySelector("[data-info]");
    const label = bottom.querySelector("[data-label]");
    const bar = bottom.querySelector("[data-bar]");
    const hint = bottom.querySelector("[data-hint]");
    publishButton.disabled = true;
    retakeButton.disabled = true;
    publishButton.textContent = "Publicando";
    info.hidden = false;

    try {
      const photo = await publishCapture(capture, progress => {
        label.textContent = progress.label;
        bar.style.width = `${Math.max(2, Math.round(progress.value * 100))}%`;
      });
      await clearPendingCapture();
      if (capture.draftId) await deleteDraft(capture.draftId).catch(() => {});
      toast(capture.mediaType === "boomerang" ? "Boomerang publicado" : capture.mediaType === "video" ? "Vídeo publicado" : "Foto publicada");
      busy = false;
      close();
      onPublished(photo);
    } catch (error) {
      console.error(error);
      busy = false;
      label.textContent = "Não foi possível terminar";
      hint.textContent = navigator.onLine
        ? "Toque em Publicar de novo. O que já foi enviado será reaproveitado."
        : "Seu registro ficou salvo neste aparelho. Quando a internet voltar, toque em Publicar.";
      bar.style.width = "2%";
      publishButton.disabled = false;
      retakeButton.disabled = false;
      publishButton.textContent = "Tentar publicar de novo";
      toast(error.message || "Não foi possível publicar.", "error", 6000);
    }
  }

  /* ---------- câmera ---------- */
  async function startCamera() {
    showNote("Abrindo a câmera…");
    // Os controles já aparecem; o disparo só libera quando o vídeo chegar.
    renderControls();
    bottom.querySelector('[data-act="shoot"]').disabled = true;
    try {
      const { CameraStudio } = await import("../camera/CameraStudio.js");
      if (closed) return;
      if (!studio) {
        studio = new CameraStudio({
          canvas,
          video,
          onResize: size => {
            videoSize = size;
            layoutStage();
          },
        });
      }
      await studio.start(studio.facing);
      if (closed) { studio.dispose(); return; }
      showNote("");
      layoutStage();
      renderControls();
      refreshFlashButton();
      studio.warmup();
    } catch (error) {
      console.error(error);
      showNote("");
      renderCameraFallback(error);
    }
  }

  flashButton.addEventListener("click", () => {
    if (busy) return;
    flashOn = !flashOn;
    store.set(FLASH_KEY, flashOn ? "1" : "0");
    refreshFlashButton();
    if (flashOn && !store.get(FLASH_HINT_KEY)) {
      store.set(FLASH_HINT_KEY, "1");
      showNote(studio?.facing === "user"
        ? "Flash ligado: a tela fica toda branca na hora da foto. Com o brilho do celular no máximo, o rosto fica bem iluminado."
        : "Flash ligado: a lanterna acende na hora da foto.");
      setTimeout(() => !busy && showNote(""), 2600);
    }
  });

  flipButton.addEventListener("click", async () => {
    if (!studio || busy) return;
    busy = true;
    try {
      await studio.flip();
    } catch (error) {
      toast(error.message || "Não foi possível virar a câmera.", "error");
    } finally {
      busy = false;
      refreshFlashButton(); // a lanterna só existe na câmera de trás de alguns aparelhos
    }
  });

  /* Se a câmera não abrir (permissão negada, navegador sem suporte), ainda dá para publicar
     uma foto tirada com o app de câmera do celular, só que sem filtros e efeitos. */
  function renderCameraFallback(error) {
    setTopButtons(false);
    rail.hidden = true;
    if (pick) {
      bottom.innerHTML = `
        <div class="upload-info"><strong>${escapeHtml(error?.message || "A câmera não abriu.")}</strong>
        <p>Nas colagens só valem fotos tiradas pela câmera do app. Libere a câmera no navegador e tente de novo.</p></div>
        <div class="review-actions"><button class="btn btn-primary btn-block" type="button" data-act="retry">Tentar abrir a câmera de novo</button></div>`;
      bottom.querySelector('[data-act="retry"]').addEventListener("click", () => startCamera());
      return;
    }
    bottom.innerHTML = `
      <div class="upload-info">
        <strong>${escapeHtml(error?.message || "A câmera não abriu.")}</strong>
        <p>Você ainda pode tirar a foto com a câmera do celular, sem filtros e efeitos.</p>
      </div>
      <div class="review-actions">
        <label class="btn btn-primary btn-block" style="cursor:pointer">Usar a câmera do celular
          <input type="file" accept="image/*" capture="environment" hidden data-fallback />
        </label>
        <button class="btn btn-ghost btn-block" type="button" data-act="retry">Tentar abrir a câmera de novo</button>
      </div>`;
    bottom.querySelector('[data-act="retry"]').addEventListener("click", () => startCamera());
    bottom.querySelector("[data-fallback]").addEventListener("change", async event => {
      const file = event.target.files?.[0];
      if (!file) return;
      if (!file.type.startsWith("image/")) return toast("Escolha uma imagem.", "error");
      capture = { blob: file, mediaType: "photo", uploadGroupId: uuid() };
      savePendingCapture(file, { mediaType: "photo", uploadGroupId: capture.uploadGroupId }).catch(() => {});
      setTopButtons(false);
      showReview();
    });
  }

  /* ---------- início ---------- */
  if (draft) {
    const isPhoto = draft.kind === "foto" || draft.kind === "colagem";
    capture = {
      blob: draft.blob,
      previewBlob: draft.previewBlob || null,
      mediaType: draft.kind === "boomerang" ? "boomerang" : draft.kind === "video" ? "video" : "photo",
      uploadGroupId: uuid(),
      durationMs: draft.durationMs || null,
      width: draft.width || null,
      height: draft.height || null,
      music: draft.music || null,
      draftId: draft.id,
      draftKind: draft.kind,
    };
    void isPhoto;
    layoutStage();
    showReview();
  } else if (restore?.file) {
    const { file, meta } = restore;
    capture = {
      blob: file,
      mediaType: meta.mediaType || (file.type.startsWith("video/") ? "boomerang" : "photo"),
      uploadGroupId: meta.uploadGroupId || uuid(),
      durationMs: meta.durationMs || null,
      width: meta.width || null,
      height: meta.height || null,
    };
    layoutStage();
    showReview();
    toast("Encontramos um registro que não foi publicado. Toque em Publicar para terminar.", "info", 5000);
  } else {
    layoutStage();
    await startCamera();
  }

  return { close };
}
