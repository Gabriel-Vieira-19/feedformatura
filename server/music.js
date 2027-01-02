import { handleError, json, methodNotAllowed } from "./http.js";
import { requireUser } from "./supabase-admin.js";
import { requireAdmin } from "./http.js";
import { SECTIONS } from "./musicLibrary.js";

/*
  Busca de músicas no Deezer (só trechos de 30 s). O navegador não fala direto com o Deezer (CORS),
  então a busca passa por aqui. O link do trecho expira em minutos: por isso ele é pedido na hora de tocar
  e nunca fica guardado no banco (só o id, o título, o artista e a capa).
    GET /api/media?music=1&q=texto   -> lista de músicas
    GET /api/media?music=1&id=123    -> link novo do trecho
    GET /api/media?music=1&q=texto&index=25 -> próxima página da busca
    GET /api/media?music=1&sections=1 -> nomes das seções da biblioteca
    GET /api/media?music=1&section=chave -> músicas de uma seção (ver musicLibrary.js)
    GET /api/media?music=1&artist=123 -> músicas mais tocadas de um artista
*/

async function deezer(path) {
  const response = await fetch(`https://api.deezer.com${path}`, { headers: { Accept: "application/json" } });
  if (!response.ok) { const error = new Error("O Deezer não respondeu. Tente de novo."); error.statusCode = 502; throw error; }
  const data = await response.json();
  if (data?.error) { const error = new Error("Música não encontrada."); error.statusCode = 404; throw error; }
  return data;
}

const clean = track => ({
  id: track.id,
  title: String(track.title_short || track.title || "").slice(0, 200),
  artist: String(track.artist?.name || "").slice(0, 200),
  artistId: track.artist?.id || null,
  cover: String(track.album?.cover_medium || track.album?.cover_small || "").slice(0, 500),
});

const usable = list => (list || []).filter(item => item && item.preview && item.readable !== false).map(clean);

/* guarda o resultado de cada seção por algumas horas, para não refazer dezenas de buscas a cada abertura */
const cache = new Map();
const TTL = 6 * 60 * 60 * 1000;

async function resolvePick(pick) {
  const [artist, title] = pick.split("|").map(part => part.trim());
  const attempts = [`artist:"${artist}" track:"${title}"`, `${artist} ${title}`];
  for (const q of attempts) {
    try {
      const data = await deezer(`/search?q=${encodeURIComponent(q)}&limit=5`);
      const found = usable(data.data)[0];
      if (found) return found;
    } catch { /* tenta a próxima forma de busca */ }
  }
  return null;
}

async function inBatches(items, size, fn) {
  const out = [];
  for (let i = 0; i < items.length; i += size) out.push(...await Promise.all(items.slice(i, i + size).map(fn)));
  return out;
}

async function loadSection(section) {
  const hit = cache.get(section.key);
  if (hit && Date.now() - hit.at < TTL) return hit.tracks;
  let tracks = [];
  if (section.playlist) {
    for (const id of [section.playlist, section.fallback].filter(Boolean)) {
      try { tracks = usable((await deezer(`/playlist/${id}/tracks?limit=100`)).data); } catch { tracks = []; }
      if (tracks.length) break;
    }
  } else {
    tracks = (await inBatches(section.picks, 6, resolvePick)).filter(Boolean);
  }
  const seen = new Set();
  tracks = tracks.filter(t => !seen.has(t.id) && seen.add(t.id));
  if (tracks.length) cache.set(section.key, { at: Date.now(), tracks });
  return tracks;
}

export async function musicHandler(req, res) {
  if (req.method !== "GET") return methodNotAllowed(res, ["GET"]);
  try {
    if (req.headers["x-admin-key"]) requireAdmin(req); // o painel do administrador também ouve as músicas
    else await requireUser(req);
    const url = new URL(req.url, "http://x");
    const id = String(url.searchParams.get("id") || "");
    if (id) {
      if (!/^\d{1,15}$/.test(id)) { const error = new Error("Música inválida."); error.statusCode = 400; throw error; }
      const track = await deezer(`/track/${id}`);
      if (!track.preview) { const error = new Error("Esta música não tem trecho disponível."); error.statusCode = 404; throw error; }
      return json(res, 200, { preview: track.preview });
    }
    const audioId = String(url.searchParams.get("audio") || "");
    if (audioId) {
      // Trecho de 30 s repassado pelo nosso servidor: vindo do mesmo site, o iPhone consegue controlar o volume.
      if (!/^\d{1,15}$/.test(audioId)) { const error = new Error("Música inválida."); error.statusCode = 400; throw error; }
      const track = await deezer(`/track/${audioId}`);
      const host = track.preview ? new URL(track.preview).hostname : "";
      if (!track.preview || !/(^|\.)dzcdn\.net$/.test(host)) { const error = new Error("Esta música não tem trecho disponível."); error.statusCode = 404; throw error; }
      const upstream = await fetch(track.preview);
      if (!upstream.ok) { const error = new Error("Não foi possível baixar o trecho."); error.statusCode = 502; throw error; }
      const buffer = Buffer.from(await upstream.arrayBuffer());
      if (buffer.length > 3 * 1024 * 1024) { const error = new Error("Trecho grande demais."); error.statusCode = 413; throw error; }
      res.statusCode = 200;
      res.setHeader("Content-Type", "audio/mpeg");
      res.setHeader("Content-Length", String(buffer.length));
      res.setHeader("Cache-Control", "private, max-age=600");
      return res.end(buffer);
    }
    const coverId = String(url.searchParams.get("cover") || "");
    if (coverId) {
      // Capa repassada pelo servidor para poder ser desenhada no vídeo "com música" sem bloqueio do navegador.
      if (!/^\d{1,15}$/.test(coverId)) { const error = new Error("Música inválida."); error.statusCode = 400; throw error; }
      const track = await deezer(`/track/${coverId}`);
      const src = track.album?.cover_medium || track.album?.cover || "";
      if (!src || !/(^|\.)dzcdn\.net$/.test(new URL(src).hostname)) { const error = new Error("Sem capa."); error.statusCode = 404; throw error; }
      const upstream = await fetch(src);
      if (!upstream.ok) { const error = new Error("Capa indisponível."); error.statusCode = 502; throw error; }
      const buffer = Buffer.from(await upstream.arrayBuffer());
      res.statusCode = 200;
      res.setHeader("Content-Type", upstream.headers.get("Content-Type") || "image/jpeg");
      res.setHeader("Content-Length", String(buffer.length));
      res.setHeader("Cache-Control", "private, max-age=3600");
      return res.end(buffer);
    }
    if (url.searchParams.get("sections")) {
      res.setHeader("Cache-Control", "private, max-age=3600");
      return json(res, 200, { sections: SECTIONS.map(({ key, label }) => ({ key, label })) });
    }
    const key = String(url.searchParams.get("section") || "");
    if (key) {
      const section = SECTIONS.find(s => s.key === key);
      if (!section) { const error = new Error("Seção não encontrada."); error.statusCode = 404; throw error; }
      const tracks = await loadSection(section);
      res.setHeader("Cache-Control", "private, max-age=600");
      return json(res, 200, { tracks });
    }
    const artist = String(url.searchParams.get("artist") || "");
    if (artist) {
      if (!/^\d{1,15}$/.test(artist)) { const error = new Error("Artista inválido."); error.statusCode = 400; throw error; }
      const data = await deezer(`/artist/${artist}/top?limit=40`);
      return json(res, 200, { tracks: usable(data.data) });
    }
    const q = String(url.searchParams.get("q") || "").trim().slice(0, 80);
    if (q.length < 2) return json(res, 200, { tracks: [] });
    const index = Math.min(200, Math.max(0, Number(url.searchParams.get("index")) || 0));
    const data = await deezer(`/search?q=${encodeURIComponent(q)}&limit=25&index=${index}`);
    return json(res, 200, { tracks: usable(data.data), next: data.next ? index + 25 : null });
  } catch (error) {
    return handleError(res, error);
  }
}
