import { getAccessToken } from "./supabase.js";
import { canSetVolume, canMixVolume, setElementVolume } from "./volume.js";

/* Músicas do Deezer: busca (via servidor) e um único player de trechos de 30 s, para tocar uma de cada vez. */

// No painel do administrador não há login de participante: vale a chave de administração.
async function authHeaders() {
  let adminKey = "";
  try { adminKey = sessionStorage.getItem("feed_admin_key") || ""; } catch { /* sem armazenamento */ }
  if (adminKey) return { "X-Admin-Key": adminKey };
  return { Authorization: `Bearer ${await getAccessToken()}` };
}

async function api(path) {
  const response = await fetch(path, { headers: await authHeaders() });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `Erro ${response.status}.`);
  return data;
}

/** Busca por nome de música ou artista. `index` pede a página seguinte; `next` vem preenchido se ainda há mais. */
export async function searchMusic(query, index = 0) {
  const data = await api(`/api/media?music=1&q=${encodeURIComponent(query)}&index=${index}`);
  return { tracks: data.tracks || [], next: data.next ?? null };
}

export async function musicSections() {
  return (await api("/api/media?music=1&sections=1")).sections || [];
}

export async function sectionTracks(key) {
  return (await api(`/api/media?music=1&section=${encodeURIComponent(key)}`)).tracks || [];
}

export async function artistTracks(artistId) {
  return (await api(`/api/media?music=1&artist=${encodeURIComponent(artistId)}`)).tracks || [];
}

const audio = typeof Audio !== "undefined" ? new Audio() : null;
if (audio) { audio.loop = false; audio.preload = "none"; audio.playsInline = true; }
// No iPhone o volume do <audio> é ignorado. A saída: o trecho passa pelo nosso servidor (vira "do mesmo site") e o volume vai por um ganho do Web Audio.
const viaGain = !canSetVolume && canMixVolume;
let blobUrl = null;
let currentStart = 0;
// O trecho toca do ponto escolhido até o fim e recomeça dali (em vez de voltar ao 0).
if (audio) audio.addEventListener("ended", () => { audio.currentTime = currentStart; audio.play().catch(() => {}); });
let currentId = null;
let musicVolume = 1;
/** Volume da música (0 a 1). No iPhone o navegador ignora; vale o volume do aparelho. */
export function setMusicVolume(value) {
  musicVolume = Math.min(1, Math.max(0, Number(value) || 0));
  if (!audio) return;
  if (canSetVolume) audio.volume = musicVolume;
  else if (viaGain) setElementVolume(audio, musicVolume, true);
}
const listeners = new Set();
const notify = () => listeners.forEach(fn => fn(currentId));

/** Avisa quando muda a música que está tocando (id ou null). */
export function onMusicChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }
export function playingMusicId() { return currentId; }

export function stopMusic() {
  if (!audio) return;
  audio.pause();
  currentId = null;
  notify();
}

/* "Música ligada": depois que a pessoa toca em uma música, o feed passa a tocar a da publicação que está na tela. */
let enabled = false;
const enabledListeners = new Set();
export const musicEnabled = () => enabled;
export function onMusicEnabled(fn) { enabledListeners.add(fn); return () => enabledListeners.delete(fn); }
export function setMusicEnabled(value) {
  if (enabled === value) return;
  enabled = value;
  if (!value) stopMusic();
  enabledListeners.forEach(fn => fn(enabled));
}

async function start(id, startAt = 0) {
  if (!audio) return;
  audio.pause();
  currentId = id;
  currentStart = Math.max(0, Number(startAt) || 0);
  notify();
  try {
    let src;
    if (viaGain) {
      // mesmo que falhe, não cai para o link direto: depois que o ganho existe, áudio de outro site sai mudo
      const response = await fetch(`/api/media?music=1&audio=${encodeURIComponent(id)}`, { headers: await authHeaders() });
      if (!response.ok) throw new Error("Não foi possível carregar a música.");
      const blob = await response.blob();
      if (blobUrl) URL.revokeObjectURL(blobUrl);
      blobUrl = URL.createObjectURL(blob);
      src = blobUrl;
    } else {
      src = (await api(`/api/media?music=1&id=${encodeURIComponent(id)}`)).preview;
    }
    if (currentId !== id) return;
    audio.src = src;
    setMusicVolume(musicVolume);
    if (currentStart > 0) {
      await new Promise(resolve => {
        const done = () => { audio.removeEventListener("loadedmetadata", done); resolve(); };
        audio.addEventListener("loadedmetadata", done);
        audio.load();
        setTimeout(done, 4000);
      });
      if (currentId !== id) return;
      try { audio.currentTime = currentStart; } catch { /* sem busca: toca do começo */ }
    }
    if (document.hidden) { resumeId = id; return; } // o app saiu da tela enquanto carregava: toca quando voltar
    await audio.play();
  } catch (error) {
    if (currentId === id) { currentId = null; notify(); }
    throw error;
  }
}

/** Pula para outro ponto do trecho que já está tocando (ou começa dali). Usado ao arrastar o seletor de trecho. */
export async function seekMusic(id, startAt = 0, volume = 1) {
  if (!audio) return;
  setMusicVolume(volume);
  const at = Math.max(0, Number(startAt) || 0);
  if (currentId === id && audio.src) {
    currentStart = at;
    try { audio.currentTime = at; } catch { /* ignora */ }
    if (audio.paused && !document.hidden) await audio.play().catch(() => {});
    return;
  }
  return start(id, at);
}

/** Toque na música de uma publicação: liga (e toca) ou desliga tudo. O link do trecho é pedido na hora porque expira. */
export async function toggleMusic(id, volume = 1, startAt = 0) {
  if (!audio) return;
  setMusicVolume(volume);
  if (currentId === id) { setMusicEnabled(false); return stopMusic(); }
  setMusicEnabled(true);
  return start(id, startAt);
}

/** Ouvir um trecho sem ligar a música do feed (usado na escolha da música). */
export async function previewMusic(id, volume = 1, startAt = 0) {
  if (!audio) return;
  setMusicVolume(volume);
  if (currentId === id) return stopMusic();
  return start(id, startAt);
}

/** O feed chama isto quando a publicação em foco muda: toca a música dela, ou para se ela não tiver. */
export async function followMusic(id, volume = 1, startAt = 0) {
  if (!audio || !enabled) return;
  setMusicVolume(volume);
  if (!id) return stopMusic();
  if (currentId !== id) return start(id, startAt);
  if (audio.paused && !document.hidden) audio.play().catch(() => {});
}

/** Guarda o estado (ligada/desligada e o que toca) para devolver igual depois, ex.: ao fechar a tela cheia. */
export function snapshotMusic() { return { id: currentId, enabled, volume: musicVolume, start: currentStart }; }
export async function restoreMusic(snap) {
  if (!audio || !snap) return;
  if (enabled !== snap.enabled) { enabled = snap.enabled; enabledListeners.forEach(fn => fn(enabled)); }
  setMusicVolume(snap.volume);
  if (!snap.id) return stopMusic();
  if (currentId !== snap.id) return start(snap.id, snap.start).catch(() => {});
  if (audio.paused && !document.hidden) audio.play().catch(() => {});
}

/* Fora do app a música não continua: pausa ao sair da tela e volta quando a pessoa voltar. */
let resumeId = null;
if (typeof document !== "undefined" && audio) {
  const pauseForLeave = () => { if (currentId != null) { resumeId = currentId; audio.pause(); } };
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pauseForLeave();
    else if (resumeId != null) { const id = resumeId; resumeId = null; if (currentId === id) audio.play().catch(() => {}); }
  });
  window.addEventListener("pagehide", pauseForLeave);
}
