import { getAccessToken } from "./supabase.js";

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

/** Toca (ou pausa, se já for a que está tocando). O link do trecho é pedido na hora porque expira. */
export async function toggleMusic(id) {
  if (!audio) return;
  if (currentId === id) return stopMusic();
  audio.pause();
  currentId = id;
  notify();
  try {
    const { preview } = await api(`/api/media?music=1&id=${encodeURIComponent(id)}`);
    if (currentId !== id) return;
    audio.src = preview;
    await audio.play();
  } catch (error) {
    if (currentId === id) { currentId = null; notify(); }
    throw error;
  }
}
