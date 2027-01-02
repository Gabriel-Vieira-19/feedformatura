import { getAccessToken } from "./supabase.js";
import { canSetVolume } from "./volume.js";

/* Músicas do Deezer: busca (via servidor) e um único player de trechos de 30 s, para tocar uma de cada vez. */

async function api(path) {
  const token = await getAccessToken();
  const response = await fetch(path, { headers: { Authorization: `Bearer ${token}` } });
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
if (audio) { audio.loop = true; audio.preload = "none"; audio.playsInline = true; }
let currentId = null;
let musicVolume = 1;
/** Volume da música (0 a 1). No iPhone o navegador ignora; vale o volume do aparelho. */
export function setMusicVolume(value) {
  musicVolume = Math.min(1, Math.max(0, Number(value) || 0));
  if (audio && canSetVolume) audio.volume = musicVolume;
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

async function start(id) {
  if (!audio) return;
  audio.pause();
  currentId = id;
  notify();
  try {
    const { preview } = await api(`/api/media?music=1&id=${encodeURIComponent(id)}`);
    if (currentId !== id) return;
    audio.src = preview;
    if (canSetVolume) audio.volume = musicVolume;
    if (document.hidden) { resumeId = id; return; } // o app saiu da tela enquanto carregava: toca quando voltar
    await audio.play();
  } catch (error) {
    if (currentId === id) { currentId = null; notify(); }
    throw error;
  }
}

/** Toque na música de uma publicação: liga (e toca) ou desliga tudo. O link do trecho é pedido na hora porque expira. */
export async function toggleMusic(id, volume = 1) {
  if (!audio) return;
  setMusicVolume(volume);
  if (currentId === id) { setMusicEnabled(false); return stopMusic(); }
  setMusicEnabled(true);
  return start(id);
}

/** Ouvir um trecho sem ligar a música do feed (usado na escolha da música). */
export async function previewMusic(id, volume = 1) {
  if (!audio) return;
  setMusicVolume(volume);
  if (currentId === id) return stopMusic();
  return start(id);
}

/** O feed chama isto quando a publicação em foco muda: toca a música dela, ou para se ela não tiver. */
export async function followMusic(id, volume = 1) {
  if (!audio || !enabled) return;
  setMusicVolume(volume);
  if (!id) return stopMusic();
  if (currentId !== id) return start(id);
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
