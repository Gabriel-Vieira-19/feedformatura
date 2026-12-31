import { config, turmaLabel } from "../config.js";
import { fetchMyStats, saveAvatar, saveProfile } from "../lib/supabase.js";
import { AVATAR_BGS, AVATAR_FGS, AVATAR_FONTS, AVATAR_HATS, AVATAR_SYMBOLS, DEFAULT_AVATAR, MIN_CONTRAST, avatarContrast, avatarFromRow, avatarHtml, bestForeground } from "../ui/avatar.js";
import { getPrefs, isPushActive, setPref, systemPermission } from "../lib/notify.js";
import { isIos, isStandalone, pushSupported } from "../lib/push.js";
import { escapeHtml, normalizeName } from "../lib/utils.js";
import { shareApp } from "../lib/share.js";
import { icons } from "../ui/icons.js";
import { toast } from "../ui/toast.js";
import { manualUpdate } from "../ui/update.js";
import { BUILD_ID, onUpdateAvailable } from "../lib/updates.js";
import { openHelp } from "./help.js";
import { startTour } from "../ui/tour.js";

/* Configurações do perfil: nome, números de curtidas e avisos. */

function switchRow(id, title, text, checked) {
  return `<label class="switch-row" for="${id}"><span><b>${title}</b><small>${text}</small></span><input id="${id}" class="switch" type="checkbox" role="switch" ${checked ? "checked" : ""} /></label>`;
}

export function openProfile({ profile, onNameChanged = () => {} }) {
  const prefs = getPrefs();
  const root = document.createElement("div");
  root.className = "profile-screen";
  root.setAttribute("role", "dialog");
  root.setAttribute("aria-modal", "true");
  root.setAttribute("aria-label", "Configurações do perfil");
  root.innerHTML = `
    <header class="profile-head">
      <button class="round-btn" type="button" data-close aria-label="Fechar">${icons.close}</button>
      <strong>Perfil</strong>
      <span style="width:2.9rem"></span>
    </header>
    <div class="profile-body">
      <div class="avatar-big-wrap" data-avatar></div>
      <div class="stat-row">
        <div class="stat-pill"><b data-stat-posts>–</b><span>publicações</span></div>
        <div class="stat-pill"><b data-stat-likes>–</b><span>curtidas recebidas</span></div>
      </div>

      <form class="panel" data-form novalidate>
        <h2>Seu nome</h2>
        <p class="panel-note">Aparece nas suas publicações, inclusive nas que você já fez.</p>
        <input class="input" data-name maxlength="${config.maxDisplayNameLength}" autocomplete="given-name" autocapitalize="words" value="${escapeHtml(profile.display_name)}" aria-label="Seu nome" />
        <div class="error-text" data-error role="alert"></div>
        <button class="btn btn-primary" type="submit">Salvar nome</button>
      </form>

      <section class="panel" data-avatar-panel>
        <h2>Seu ícone</h2>
        <p class="panel-note">Monte do seu jeito. Ele aparece ao lado do seu nome nas publicações.</p>
        <div class="seg" data-seg="layout" role="radiogroup" aria-label="Estilo">
          <button type="button" role="radio" data-v="text">Letra</button>
          <button type="button" role="radio" data-v="hat">Letra com chapéu</button>
          <button type="button" role="radio" data-v="symbol">Símbolo</button>
        </div>
        <div data-grp="chars"><h3 class="mini-title">Quantas letras</h3>
          <div class="seg" data-seg="chars" role="radiogroup" aria-label="Quantas letras"><button type="button" role="radio" data-v="1">Só a inicial</button><button type="button" role="radio" data-v="2">Duas iniciais</button></div>
        </div>
        <div data-grp="hat"><h3 class="mini-title">Chapéu</h3><div class="dot-row" data-opts="hat" role="radiogroup" aria-label="Chapéu"></div></div>
        <div data-grp="symbol"><h3 class="mini-title">Símbolo</h3><div class="dot-row" data-opts="symbol" role="radiogroup" aria-label="Símbolo"></div></div>
        <div data-grp="font"><h3 class="mini-title">Fonte da letra</h3><div class="font-row" data-opts="font" role="radiogroup" aria-label="Fonte"></div></div>
        <h3 class="mini-title">Cor do desenho</h3>
        <div class="dot-row" data-opts="fg" role="radiogroup" aria-label="Cor do desenho"></div>
        <h3 class="mini-title">Cor do fundo</h3>
        <div class="dot-row" data-opts="bg" role="radiogroup" aria-label="Cor do fundo"></div>
        <button class="btn btn-primary" type="button" data-save-avatar>Salvar ícone</button>
      </section>

      ${profile.turma ? `<section class="panel"><h2>Sua turma</h2><p class="panel-note">${escapeHtml(turmaLabel(profile.turma))}. A turma é escolhida na entrada e não muda depois.</p></section>` : ""}

      <section class="panel">
        <h2>Convidar a galera</h2>
        <p class="panel-note">Mande o link do app para amigos e colegas pelo WhatsApp, Instagram ou onde preferir.</p>
        <button class="btn btn-primary" type="button" data-share>Convidar amigos</button>
      </section>

      <section class="panel">
        <h2>Notificações</h2>
        ${switchRow("n-likes", "Curtidas", "Aviso no celular quando alguém curtir uma publicação sua. No app, uma bolinha aparece em Meus cliques.", prefs.likes)}
        ${switchRow("n-posts", "Novas publicações", "Aviso no celular quando alguém publicar no feed.", prefs.posts)}
        <p class="panel-note" data-notify-note></p>
      </section>

      <section class="panel">
        <h2>Aplicativo</h2>
        <p class="panel-note" data-version-note></p>
        <button class="btn btn-ghost" type="button" data-update>Atualizar o app agora</button>
      </section>

      <section class="panel">
        <h2>Ajuda</h2>
        <button class="btn btn-ghost" type="button" data-help-open>Dúvidas e passo a passo</button>
        <button class="btn btn-ghost" type="button" data-tour-open>Ver o tutorial de novo</button>
      </section>

      <section class="panel">
        <h2>Privacidade</h2>
        <p class="panel-note">Suas publicações aparecem para as outras pessoas da formatura, e a organização da formatura tem acesso a todas elas, inclusive aos originais. Rascunhos ficam só neste aparelho.</p>
      </section>
    </div>`;
  document.body.appendChild(root);
  document.documentElement.style.overflow = "hidden";

  const versionNote = root.querySelector("[data-version-note]");
  const stopWatching = onUpdateAvailable(isNew => {
    versionNote.textContent = isNew
      ? `Tem uma versão nova do app. Toque em Atualizar para pegar (você está na ${BUILD_ID}).`
      : `Versão ${BUILD_ID}. Se alguma novidade não apareceu, toque em Atualizar.`;
  });
  root.querySelector("[data-update]").addEventListener("click", event => manualUpdate(event.currentTarget));

  const close = () => {
    stopWatching();
    root.remove();
    document.documentElement.style.overflow = "";
    document.removeEventListener("keydown", onKey);
  };
  const onKey = event => { if (event.key === "Escape" && !document.querySelector(".modal-backdrop")) close(); };
  document.addEventListener("keydown", onKey);
  root.querySelector("[data-close]").addEventListener("click", close);
  root.querySelector("[data-help-open]").addEventListener("click", () => openHelp({ onTour: () => { close(); startTour(); } }));
  root.querySelector("[data-tour-open]").addEventListener("click", () => { close(); startTour(); });

  fetchMyStats(profile.id).then(stats => {
    root.querySelector("[data-stat-posts]").textContent = stats.posts;
    root.querySelector("[data-stat-likes]").textContent = stats.likes;
  }).catch(() => {
    root.querySelector("[data-stat-posts]").textContent = "0";
    root.querySelector("[data-stat-likes]").textContent = "0";
  });

  const note = root.querySelector("[data-notify-note]");
  function updateNote(result = null) {
    const anyOn = getPrefs().likes || getPrefs().posts;
    if (isIos() && !isStandalone()) note.textContent = "No iPhone, os avisos só funcionam depois de adicionar o app à tela inicial: toque em Compartilhar no Safari e depois em Adicionar à Tela de Início. Abra o app por lá e ligue os avisos de novo.";
    else if (!pushSupported()) note.textContent = "Este navegador não recebe avisos no celular. Em Meus cliques, uma bolinha ainda mostra quando chegam curtidas novas.";
    else if (systemPermission() === "denied") note.textContent = "As notificações estão bloqueadas neste navegador. Libere nas configurações do site (cadeado ao lado do endereço) e ligue de novo.";
    else if (result && !result.active && result.reason === "server") note.textContent = "Não foi possível ativar os avisos agora. Tente de novo em instantes.";
    else if (anyOn && isPushActive()) note.textContent = "Ativado. Os avisos aparecem no celular, fora do app, como qualquer notificação. Você recebe um aviso de curtida por pessoa em cada publicação.";
    else note.textContent = "Ative para receber avisos no celular, mesmo com o app fechado.";
  }
  updateNote();
  const toggle = kind => async event => {
    event.target.disabled = true;
    const { result } = await setPref(kind, event.target.checked, profile.id);
    event.target.disabled = false;
    updateNote(result);
  };
  root.querySelector("[data-share]")?.addEventListener("click", () => shareApp());

  // Ícone de perfil
  let pick = { ...DEFAULT_AVATAR, ...avatarFromRow(profile) };
  Object.keys(pick).forEach(k => { if (pick[k] == null) pick[k] = DEFAULT_AVATAR[k]; });
  const panel = root.querySelector("[data-avatar-panel]");
  const dot = (attr, id, label, style, checked, disabled = false) => `<button type="button" class="dot-opt" role="radio" ${attr}="${id}" aria-label="${label}" aria-checked="${checked}" ${disabled ? 'aria-disabled="true" disabled' : ""}><i style="${style}"></i></button>`;
  const paintAvatar = () => {
    root.querySelector("[data-avatar]").innerHTML = avatarHtml(pick, profile.display_name, "is-big");
    panel.querySelectorAll("[data-seg] button").forEach(b => b.setAttribute("aria-checked", String(String(pick[b.parentElement.dataset.seg]) === b.dataset.v)));
    panel.querySelector('[data-grp="chars"]').hidden = pick.layout === "symbol";
    panel.querySelector('[data-grp="font"]').hidden = pick.layout === "symbol";
    panel.querySelector('[data-grp="hat"]').hidden = pick.layout !== "hat";
    panel.querySelector('[data-grp="symbol"]').hidden = pick.layout !== "symbol";
    const mini = (kind, list, current) => list.map(o => `<button type="button" class="dot-opt" role="radio" data-${kind}="${o.id}" aria-label="${o.label}" aria-checked="${o.id === current}"><span class="dot-art">${avatarHtml({ layout: kind === "hat" ? "hat" : "symbol", icon: o.id, bg: pick.bg, fg: pick.fg, chars: 1 }, "A", "is-opt")}</span></button>`).join("");
    panel.querySelector('[data-opts="hat"]').innerHTML = mini("hat", AVATAR_HATS, pick.icon);
    panel.querySelector('[data-opts="symbol"]').innerHTML = mini("symbol", AVATAR_SYMBOLS, pick.icon);
    panel.querySelector('[data-opts="font"]').innerHTML = AVATAR_FONTS.map(f => `<button type="button" class="font-opt" role="radio" data-font="${f.id}" aria-label="${f.label}" aria-checked="${f.id === pick.font}"><span class="dot-art">${avatarHtml({ layout: "text", font: f.id, bg: pick.bg, fg: pick.fg, chars: 1 }, profile.display_name, "is-opt")}</span><small>${f.label}</small></button>`).join("");
    panel.querySelector('[data-opts="fg"]').innerHTML = AVATAR_FGS.map(c => dot("data-fg", c.id, c.label, `background:${c.hex}`, c.id === pick.fg, avatarContrast(c.id, pick.bg) < MIN_CONTRAST)).join("");
    panel.querySelector('[data-opts="bg"]').innerHTML = AVATAR_BGS.map(c => dot("data-bg", c.id, c.label, `background:${c.hex}`, c.id === pick.bg)).join("");
  };
  const fixIcon = () => {
    const list = pick.layout === "hat" ? AVATAR_HATS : AVATAR_SYMBOLS;
    if (!list.some(o => o.id === pick.icon)) pick.icon = list[0].id;
  };
  fixIcon();
  paintAvatar();
  panel.addEventListener("click", event => {
    const t = event.target.closest("button"); if (!t || t.disabled || t.dataset.saveAvatar !== undefined) return;
    const seg = t.closest("[data-seg]");
    if (seg) { pick[seg.dataset.seg] = seg.dataset.seg === "chars" ? Number(t.dataset.v) : t.dataset.v; if (seg.dataset.seg === "layout") fixIcon(); }
    else if (t.dataset.hat) pick.icon = t.dataset.hat;
    else if (t.dataset.symbol) pick.icon = t.dataset.symbol;
    else if (t.dataset.font) pick.font = t.dataset.font;
    else if (t.dataset.fg) pick.fg = t.dataset.fg;
    else if (t.dataset.bg) { pick.bg = t.dataset.bg; if (avatarContrast(pick.fg, pick.bg) < MIN_CONTRAST) pick.fg = bestForeground(pick.bg); }
    else return;
    paintAvatar();
  });
  root.querySelector("[data-save-avatar]").addEventListener("click", async event => {
    const button = event.currentTarget;
    button.disabled = true;
    try {
      await saveAvatar(profile.id, pick);
      Object.assign(profile, { avatar_layout: pick.layout, avatar_chars: pick.chars, avatar_font: pick.font, avatar_icon: pick.icon, avatar_fg: pick.fg, avatar_color: pick.bg });
      toast("Ícone salvo.");
    } catch { toast("Não foi possível salvar o ícone agora.", "error"); }
    button.disabled = false;
  });
  root.querySelector("#n-likes").addEventListener("change", toggle("likes"));
  root.querySelector("#n-posts").addEventListener("change", toggle("posts"));

  root.querySelector("[data-form]").addEventListener("submit", async event => {
    event.preventDefault();
    const input = root.querySelector("[data-name]");
    const error = root.querySelector("[data-error]");
    const clean = normalizeName(input.value);
    if (clean.length < 2) { error.textContent = "Use pelo menos 2 letras."; input.focus(); return; }
    error.textContent = "";
    const button = event.submitter || root.querySelector("[data-form] button");
    button.disabled = true;
    try {
      await saveProfile(profile.id, clean);
      profile.display_name = clean;
      root.querySelector("[data-avatar]").textContent = clean.charAt(0).toUpperCase();
      onNameChanged(clean);
      toast("Nome atualizado.");
    } catch {
      error.textContent = "Não foi possível trocar o nome agora.";
    } finally {
      button.disabled = false;
    }
  });
  return { close };
}
