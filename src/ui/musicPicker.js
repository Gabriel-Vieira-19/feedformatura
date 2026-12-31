import { escapeHtml } from "../lib/utils.js";
import { searchMusic, stopMusic, toggleMusic, onMusicChange } from "../lib/music.js";
import { toast } from "./toast.js";

/* Folha "Escolher música": busca no Deezer, ouve o trecho e escolhe. Devolve { id, title, artist, cover }. */
export function openMusicPicker(host, { onPick }) {
  const el = document.createElement("div");
  el.className = "sheet-backdrop";
  el.innerHTML = `
    <div class="sheet music-sheet" role="dialog" aria-label="Escolher música">
      <h2>Escolher música</h2>
      <p class="sheet-note">Busque pelo nome da música ou do artista. Toque na capa para ouvir o trecho de 30 segundos.</p>
      <form class="music-search" data-form><input type="search" class="input" placeholder="Ex.: Anitta, Coldplay..." maxlength="80" autocomplete="off" data-q /><button class="btn btn-primary" type="submit">Buscar</button></form>
      <div class="music-list" data-list></div>
      <button class="btn btn-ghost btn-block" type="button" data-close>Cancelar</button>
    </div>`;
  host.appendChild(el);
  const list = el.querySelector("[data-list]");
  const input = el.querySelector("[data-q]");
  let tracks = [];
  const paint = playing => {
    el.querySelectorAll("[data-play]").forEach(b => b.setAttribute("aria-pressed", String(String(playing) === b.dataset.play)));
  };
  const off = onMusicChange(paint);
  const close = () => { off(); stopMusic(); el.remove(); };
  el.querySelector("[data-close]").addEventListener("click", close);
  el.addEventListener("click", event => { if (event.target === el) close(); });
  el.querySelector("[data-form]").addEventListener("submit", async event => {
    event.preventDefault();
    const q = input.value.trim();
    if (q.length < 2) return;
    list.innerHTML = `<p class="sheet-note">Buscando...</p>`;
    try {
      tracks = await searchMusic(q);
    } catch (error) {
      list.innerHTML = `<p class="sheet-note">${escapeHtml(error.message || "Não foi possível buscar agora.")}</p>`;
      return;
    }
    list.innerHTML = tracks.length ? tracks.map(t => `
      <div class="music-row">
        <button class="music-cover" type="button" data-play="${t.id}" aria-pressed="false" aria-label="Ouvir ${escapeHtml(t.title)}"><img src="${escapeHtml(t.cover)}" alt="" loading="lazy" /><span aria-hidden="true"></span></button>
        <span class="music-meta"><strong>${escapeHtml(t.title)}</strong><small>${escapeHtml(t.artist)}</small></span>
        <button class="btn btn-primary music-use" type="button" data-use="${t.id}">Usar</button>
      </div>`).join("") : `<p class="sheet-note">Nada encontrado. Tente outro nome.</p>`;
  });
  list.addEventListener("click", async event => {
    const play = event.target.closest("[data-play]");
    if (play) { try { await toggleMusic(Number(play.dataset.play)); } catch (error) { toast(error.message || "Não foi possível tocar.", "error"); } return; }
    const use = event.target.closest("[data-use]");
    if (use) {
      const track = tracks.find(t => String(t.id) === use.dataset.use);
      if (track) { close(); onPick(track); }
    }
  });
  setTimeout(() => input.focus(), 50);
}
