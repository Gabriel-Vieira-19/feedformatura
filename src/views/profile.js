import { config, turmaLabel } from "../config.js";
import { fetchMyStats, saveAvatar, saveProfile } from "../lib/supabase.js";
import { AVATAR_COLORS, AVATAR_ICONS, DEFAULT_AVATAR, avatarHtml } from "../ui/avatar.js";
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
      <div class="avatar-big-wrap" data-avatar>${avatarHtml(profile.avatar_icon, profile.avatar_color, "is-big")}</div>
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
        <p class="panel-note">Escolha um símbolo e uma cor. Ele aparece ao lado do seu nome nas publicações.</p>
        <div class="avatar-grid" data-icons role="radiogroup" aria-label="Símbolo">${AVATAR_ICONS.map(i => `<button type="button" class="avatar-opt" role="radio" data-icon="${i.id}" aria-label="${i.label}">${avatarHtml(i.id, "creme", "is-opt")}</button>`).join("")}</div>
        <div class="color-row" data-colors role="radiogroup" aria-label="Cor">${AVATAR_COLORS.map(c => `<button type="button" class="color-opt" role="radio" data-color="${c.id}" aria-label="${c.label}" style="background:${c.bg}"></button>`).join("")}</div>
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
  let pick = { icon: profile.avatar_icon || DEFAULT_AVATAR.icon, color: profile.avatar_color || DEFAULT_AVATAR.color };
  const paintAvatar = () => {
    root.querySelector("[data-avatar]").innerHTML = avatarHtml(pick.icon, pick.color, "is-big");
    root.querySelectorAll("[data-icon]").forEach(b => b.setAttribute("aria-checked", String(b.dataset.icon === pick.icon)));
    root.querySelectorAll("[data-color]").forEach(b => b.setAttribute("aria-checked", String(b.dataset.color === pick.color)));
    root.querySelectorAll("[data-icon] .avatar").forEach(el => { const c = AVATAR_COLORS.find(x => x.id === pick.color); el.style.background = c.bg; el.style.color = c.fg; });
  };
  paintAvatar();
  root.querySelector("[data-avatar-panel]").addEventListener("click", event => {
    const i = event.target.closest("[data-icon]"); if (i) { pick.icon = i.dataset.icon; paintAvatar(); }
    const c = event.target.closest("[data-color]"); if (c) { pick.color = c.dataset.color; paintAvatar(); }
  });
  root.querySelector("[data-save-avatar]").addEventListener("click", async event => {
    const button = event.currentTarget;
    button.disabled = true;
    try {
      await saveAvatar(profile.id, pick.icon, pick.color);
      profile.avatar_icon = pick.icon; profile.avatar_color = pick.color;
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
