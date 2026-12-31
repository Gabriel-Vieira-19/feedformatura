import { handleError, json, methodNotAllowed } from "./http.js";
import { requireUser } from "./supabase-admin.js";

/*
  Busca de músicas no Deezer (só trechos de 30 s). O navegador não fala direto com o Deezer (CORS),
  então a busca passa por aqui. O link do trecho expira em minutos: por isso ele é pedido na hora de tocar
  e nunca fica guardado no banco (só o id, o título, o artista e a capa).
    GET /api/media?music=1&q=texto   -> lista de músicas
    GET /api/media?music=1&id=123    -> link novo do trecho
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
  cover: String(track.album?.cover_medium || track.album?.cover_small || "").slice(0, 500),
});

export async function musicHandler(req, res) {
  if (req.method !== "GET") return methodNotAllowed(res, ["GET"]);
  try {
    await requireUser(req);
    const url = new URL(req.url, "http://x");
    const id = String(url.searchParams.get("id") || "");
    if (id) {
      if (!/^\d{1,15}$/.test(id)) { const error = new Error("Música inválida."); error.statusCode = 400; throw error; }
      const track = await deezer(`/track/${id}`);
      if (!track.preview) { const error = new Error("Esta música não tem trecho disponível."); error.statusCode = 404; throw error; }
      return json(res, 200, { preview: track.preview });
    }
    const q = String(url.searchParams.get("q") || "").trim().slice(0, 80);
    if (q.length < 2) return json(res, 200, { tracks: [] });
    const data = await deezer(`/search?q=${encodeURIComponent(q)}&limit=15`);
    const tracks = (data.data || []).filter(item => item.preview && item.readable !== false).map(clean);
    return json(res, 200, { tracks });
  } catch (error) {
    return handleError(res, error);
  }
}
