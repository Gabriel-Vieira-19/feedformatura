import { escapeHtml } from "../lib/utils.js";
import { artistTracks, musicSections, searchMusic, sectionTracks, stopMusic, previewMusic, onMusicChange } from "../lib/music.js";
import { toast } from "./toast.js";

/*
  Folha "Escolher música": biblioteca por seções (mais tocadas, gêneros, clássicos), busca sem limite e
  "mais do artista". Ouve o trecho de 30 s e escolhe. Devolve { id, title, artist, cover }.
*/
export function openMusicPicker(host, { onPick }) {
  const el = document.createElement("div");
  el.className = "sheet-backdrop";
  el.innerHTML = `
    <div class="sheet music-sheet" role="dialog" aria-label="Escolher música">
      <h2>Escolher música</h2>
      <form class="music-search" data-form><input type="search" class="input" placeholder="Buscar música ou artista" maxlength="80" autocomplete="off" data-q /><button class="btn btn-primary" type="submit">Buscar</button></form>
      <div class="music-tabs" data-tabs role="tablist" aria-label="Biblioteca"></div>
      <p class="sheet-note" data-title>Toque na capa para ouvir o trecho de 30 segundos.</p>
      <div class="music-list" data-list></div>
      <button class="btn btn-ghost btn-block" type="button" data-close>Cancelar</button>
    </div>`;
  host.appendChild(el);
  const list = el.querySelector("[data-list]");
  const input = el.querySelector("[data-q]");
  const tabs = el.querySelector("[data-tabs]");
  const title = el.querySelector("[data-title]");
  let tracks = [];
  let token = 0; // ignora respostas de pedidos antigos
  let more = null; // função que carrega mais, se houver

  const row = t => `
    <div class="music-row">
      <button class="music-cover" type="button" data-play="${t.id}" aria-pressed="false" aria-label="Ouvir ${escapeHtml(t.title)}"><img src="${escapeHtml(t.cover)}" alt="" loading="lazy" /><span aria-hidden="true"></span></button>
      <span class="music-meta"><strong>${escapeHtml(t.title)}</strong>${t.artistId ? `<button class="music-artist" type="button" data-artist="${t.artistId}" data-name="${escapeHtml(t.artist)}">${escapeHtml(t.artist)}</button>` : `<small>${escapeHtml(t.artist)}</small>`}</span>
      <button class="btn btn-primary music-use" type="button" data-use="${t.id}">Usar</button>
    </div>`;

  function show(newTracks, { append = false, heading, empty = "Nada encontrado. Tente outro nome." } = {}) {
    tracks = append ? tracks.concat(newTracks.filter(n => !tracks.some(t => t.id === n.id))) : newTracks;
    if (heading != null) title.textContent = heading;
    list.innerHTML = (tracks.length ? tracks.map(row).join("") : `<p class="sheet-note">${escapeHtml(empty)}</p>`)
      + (more && tracks.length ? `<button class="btn btn-ghost btn-block" type="button" data-more>Ver mais</button>` : "");
    paint(playingNow);
  }
  const loading = text => { list.innerHTML = `<p class="sheet-note">${escapeHtml(text)}</p>`; };
  const fail = error => { list.innerHTML = `<p class="sheet-note">${escapeHtml(error.message || "Não foi possível carregar agora.")}</p>`; };

  async function openSection(key, label) {
    const mine = ++token;
    more = null;
    tabs.querySelectorAll("[data-tab]").forEach(b => b.setAttribute("aria-selected", String(b.dataset.tab === key)));
    title.textContent = label;
    loading("Carregando...");
    try {
      const found = await sectionTracks(key);
      if (mine === token) show(found, { heading: label, empty: "Esta seção não está disponível agora." });
    } catch (error) { if (mine === token) fail(error); }
  }

  async function runSearch(q) {
    const mine = ++token;
    tabs.querySelectorAll("[data-tab]").forEach(b => b.setAttribute("aria-selected", "false"));
    loading("Buscando...");
    try {
      const first = await searchMusic(q, 0);
      if (mine !== token) return;
      more = first.next != null ? async () => {
        const page = await searchMusic(q, first.next);
        first.next = page.next;
        if (page.next == null) more = null;
        show(page.tracks, { append: true });
      } : null;
      show(first.tracks, { heading: `Resultados para “${q}”` });
    } catch (error) { if (mine === token) fail(error); }
  }

  async function openArtist(id, name) {
    const mine = ++token;
    more = null;
    tabs.querySelectorAll("[data-tab]").forEach(b => b.setAttribute("aria-selected", "false"));
    loading("Carregando...");
    try {
      const found = await artistTracks(id);
      if (mine === token) show(found, { heading: `Mais de ${name}` });
    } catch (error) { if (mine === token) fail(error); }
  }

  let playingNow = null;
  function paint(playing) {
    playingNow = playing;
    el.querySelectorAll("[data-play]").forEach(b => b.setAttribute("aria-pressed", String(String(playing) === b.dataset.play)));
  }
  const off = onMusicChange(paint);
  const close = () => { off(); stopMusic(); el.remove(); };
  el.querySelector("[data-close]").addEventListener("click", close);
  el.addEventListener("click", event => { if (event.target === el) close(); });

  el.querySelector("[data-form]").addEventListener("submit", event => {
    event.preventDefault();
    const q = input.value.trim();
    if (q.length >= 2) runSearch(q);
  });
  tabs.addEventListener("click", event => {
    const tab = event.target.closest("[data-tab]");
    if (tab) { input.value = ""; openSection(tab.dataset.tab, tab.textContent); }
  });
  list.addEventListener("click", async event => {
    const play = event.target.closest("[data-play]");
    if (play) { try { await previewMusic(Number(play.dataset.play)); } catch (error) { toast(error.message || "Não foi possível tocar.", "error"); } return; }
    const artist = event.target.closest("[data-artist]");
    if (artist) return openArtist(artist.dataset.artist, artist.dataset.name);
    if (event.target.closest("[data-more]")) {
      const button = event.target.closest("[data-more]");
      button.disabled = true;
      try { await more?.(); } catch (error) { toast(error.message || "Não foi possível carregar mais.", "error"); button.disabled = false; }
      return;
    }
    const use = event.target.closest("[data-use]");
    if (use) {
      const track = tracks.find(t => String(t.id) === use.dataset.use);
      if (track) { close(); onPick(track); }
    }
  });

  // abre já com a biblioteca: as seções viram abas e a primeira (Em alta) carrega sozinha
  loading("Carregando...");
  musicSections().then(sections => {
    tabs.innerHTML = sections.map(s => `<button type="button" role="tab" class="music-tab" data-tab="${s.key}" aria-selected="false">${escapeHtml(s.label)}</button>`).join("");
    if (sections[0]) openSection(sections[0].key, sections[0].label);
  }).catch(fail);
}
