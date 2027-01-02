import { beginEarly } from "./camera/earlyStream.js";
import { requestMotionPermission } from "./camera/orientation.js";
import "./styles.css";
import "./ui/mediaGuard.js";
import { assertPublicConfig, config, splitEventTitle } from "./config.js";
import { stopMusic } from "./lib/music.js";
import { ensureAnonymousSession, fetchMyStats, getOwnProfile, getSupabase, saveProfile, subscribeToPhotoChanges } from "./lib/supabase.js";
import { loadPendingCapture, requestPersistentStorage } from "./lib/pending-upload.js";
import { escapeHtml, normalizeName } from "./lib/utils.js";
import { icons } from "./ui/icons.js";
import { toast } from "./ui/toast.js";
import { clearNotifications, getPrefs, listenForPush, refreshPush } from "./lib/notify.js";
import { openProfile } from "./views/profile.js";
import { openHelp } from "./views/help.js";
import { shareApp } from "./lib/share.js";
import { runFirstTime, startTour } from "./ui/tour.js";
import { offerInstallLater } from "./ui/install.js";
import { BUILD_ID, consumeUpdateResult, onUpdateAvailable, watchForUpdates } from "./lib/updates.js";
import { manualUpdate } from "./ui/update.js";
import { renderOnboarding } from "./views/onboarding.js";
import { renderInstallGate } from "./views/installGate.js";
import { isIos, isStandalone } from "./lib/push.js";
import { Stream } from "./views/stream.js";
import { avatarFromRow, avatarHtml } from "./ui/avatar.js";

const NAME_KEY = "feed_display_name";
const TURMA_KEY = "feed_turma";
const app = document.getElementById("app");

document.title = `${config.appName} · ${config.eventTitle}`;
// iPhone: manifesto sem endereço inicial fixo, para o ícone guardar a página em que a pessoa estava.
if (isIos()) document.querySelector('link[rel="manifest"]')?.setAttribute("href", "/manifest-ios.webmanifest");

function renderConfigError(missing) {
  app.innerHTML = `
    <main class="welcome">
      <div>
        <h1 class="display">Falta configurar o app</h1>
        <p>Defina estas variáveis de ambiente na Vercel e publique de novo: ${missing.map(escapeHtml).join(", ")}.</p>
      </div>
    </main>`;
}

function readStoredName() {
  try { return localStorage.getItem(NAME_KEY) || ""; } catch { return ""; }
}

function storeName(name) {
  try { localStorage.setItem(NAME_KEY, name); } catch { /* sem armazenamento local */ }
}

const validTurma = value => (value === "3ano" || value === "9ano" ? value : "");

function readStoredTurma() {
  try { return validTurma(localStorage.getItem(TURMA_KEY) || ""); } catch { return ""; }
}

function storeTurma(turma) {
  try { if (validTurma(turma)) localStorage.setItem(TURMA_KEY, turma); } catch { /* sem armazenamento local */ }
}

/*
  O app da tela inicial do iPhone não enxerga o armazenamento do Safari. Para a pessoa não precisar
  escrever o nome de novo, o nome fica no endereço da página (?n=...&t=...): ao adicionar à tela inicial,
  o ícone guarda esse endereço. Só vale por 3 horas, para um link copiado e enviado depois não levar o nome de outra pessoa.
*/
const CARRY_MS = 3 * 3600 * 1000;

function carryName(name, turma = "") {
  try {
    const url = new URL(location.href);
    if (url.searchParams.get("admin")) return;
    url.searchParams.set("n", normalizeName(name));
    if (validTurma(turma)) url.searchParams.set("g", turma);
    url.searchParams.set("t", String(Date.now()));
    history.replaceState(null, "", url.pathname + url.search + url.hash);
  } catch { /* sem história do navegador */ }
}

function readCarriedName() {
  try {
    const params = new URLSearchParams(location.search);
    const name = normalizeName(params.get("n") || "");
    const at = Number(params.get("t") || 0);
    const turma = validTurma(params.get("g") || "");
    return { name, turma, fresh: name.length >= 2 && Date.now() - at < CARRY_MS && at <= Date.now() + 60_000 };
  } catch { return { name: "", turma: "", fresh: false }; }
}

/* ---------- aplicativo principal ---------- */
function startApp(profile) {
  const { name, number } = splitEventTitle();
  const state = { profile, tab: "feed", mine: null };
  /* No topo só cabe o primeiro nome; o nome completo fica no perfil. */
  const firstName = full => String(full || "").trim().split(/\s+/)[0] || String(full || "");

  app.innerHTML = `
    <div class="shell">
      <header class="topbar">
        <div class="brand"><span class="brand-mark" aria-hidden="true"></span><div class="brand-text"><strong>${escapeHtml(config.appName)}</strong><span>Formatura ${escapeHtml(config.schoolName)}</span></div></div>
        <div class="top-actions"><button class="round-btn mini" type="button" data-share aria-label="Convidar amigos">${icons.share.replace("<svg", '<svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"')}</button>
        <button class="round-btn mini" type="button" data-refresh aria-label="Atualizar o app">${icons.refresh}</button>
        <button class="round-btn mini" type="button" data-help aria-label="Ajuda e dúvidas">${icons.help}</button>
        <button class="profile-pill" type="button" data-profile aria-label="Abrir meu perfil">${icons.user.replace("<svg", '<svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"')}<span data-profile-name>${escapeHtml(firstName(profile.display_name))}</span></button></div>
      </header>
      <div data-banner></div>
      <section data-view="feed" aria-label="Feed da formatura"></section>
      <section data-view="collage" aria-label="Colagens" hidden></section>
      <section data-view="mine" aria-label="Meus cliques" hidden></section>
      <nav class="tabbar" aria-label="Navegação">
        <button class="tab" type="button" data-tab="feed" aria-current="page">${icons.feed}<span>Feed</span></button>
        <button class="tab" type="button" data-tab="collage">${icons.collage}<span>Colagens</span></button>
        <button class="shutter-open" type="button" data-open-camera aria-label="Abrir a câmera">${icons.cap}</button>
        <button class="tab" type="button" data-tab="mine">${icons.heart}<span>Meus cliques</span><i class="tab-dot" data-like-dot hidden></i></button>
        <button class="tab" type="button" data-tab-profile>${icons.user}<span>Perfil</span></button>
      </nav>
    </div>`;

  const views = {
    feed: app.querySelector('[data-view="feed"]'),
    collage: app.querySelector('[data-view="collage"]'),
    mine: app.querySelector('[data-view="mine"]'),
  };
  const banner = app.querySelector("[data-banner]");
  const getUserId = () => state.profile.id;

  const feed = new Stream({ root: views.feed, mode: "all", getUserId });
  feed.load(true);

  function showTab(tab) {
    state.tab = tab;
    stopMusic(); // a música é do feed: ao trocar de aba ela para e, se a música estiver ligada, volta com a publicação em foco
    for (const key of Object.keys(views)) views[key].hidden = key !== tab;
    app.querySelectorAll("[data-tab]").forEach(button => {
      if (button.dataset.tab === tab) button.setAttribute("aria-current", "page");
      else button.removeAttribute("aria-current");
    });
    if (tab === "collage" && !state.collageMounted) {
      state.collageMounted = true;
      import("./views/collage.js").then(({ mountCollageSection }) => mountCollageSection(views.collage, { getUserId, onPublished: afterPublish, onSaved: afterSaved }));
    }
    if (tab === "mine") {
      if (!state.mine) {
        state.mine = new Stream({ root: views.mine, mode: "mine", getUserId, onPublished: () => afterPublish(), onOpenDraft: draft => launchCamera(null, draft) });
        state.mine.load(true);
      } else {
        state.mine.load(true, true);
      }
      markLikesSeen(); // abriu Meus cliques: a bolinha some
      clearNotifications("likes");
    } else if (tab === "feed") {
      clearNotifications("posts");
      feed.syncMusic(true);
    }
    window.scrollTo({ top: 0 });
  }

  /* ---------- bolinha de curtidas novas (única "notificação" dentro do app) ---------- */
  const mineTab = app.querySelector('[data-tab="mine"]');
  const likeDot = app.querySelector("[data-like-dot]");
  const SEEN_KEY = `feed_likes_seen_${profile.id}`;
  const readSeen = () => { try { const value = localStorage.getItem(SEEN_KEY); return value === null ? null : Number(value); } catch { return null; } };
  const writeSeen = value => { try { localStorage.setItem(SEEN_KEY, String(value)); } catch { /* sem armazenamento */ } };
  let likesNow = null; // total de curtidas nas minhas publicações, na última conferência

  function paintDot(on) {
    likeDot.hidden = !on;
    mineTab.setAttribute("aria-label", on ? "Meus cliques, tem curtidas novas" : "Meus cliques");
  }
  const lookingAtMine = () => state.tab === "mine" && !document.hidden;

  async function refreshLikeDot() {
    try {
      const { likes } = await fetchMyStats(profile.id);
      likesNow = likes;
      let seen = readSeen();
      // Na primeira vez, com os avisos de curtida desligados, olhando Meus cliques ou se tiraram curtidas: nada de bolinha.
      if (seen === null || likes < seen || lookingAtMine() || !getPrefs().likes) { seen = likes; writeSeen(likes); }
      paintDot(likes > seen);
    } catch { /* sem internet: deixa como está */ }
  }
  function markLikesSeen() {
    if (likesNow !== null) writeSeen(likesNow);
    paintDot(false);
    refreshLikeDot();
  }
  let dotTimer = 0;
  const refreshLikeDotSoon = () => { window.clearTimeout(dotTimer); dotTimer = window.setTimeout(refreshLikeDot, 500); };

  app.querySelectorAll("[data-tab]").forEach(button => button.addEventListener("click", () => showTab(button.dataset.tab)));

  function afterSaved() {
    showTab("mine");
  }

  function afterPublish() {
    showTab("feed");
    feed.load(true);
    state.mine?.load(true, true);
    banner.innerHTML = "";
  }

  /* ---------- câmera ---------- */
  let cameraOpen = false;
  async function launchCamera(restore = null, draft = null) {
    if (cameraOpen) return;
    cameraOpen = true;
    if (!restore) beginEarly(); // já pede a câmera ao aparelho enquanto a tela monta
    requestMotionPermission(); // sensor de posição (iPhone pede permissão num toque)
    try {
      const { openCamera } = await import("./views/camera.js");
      await openCamera({
        restore,
        draft,
        onPublished: afterPublish,
        onSaved: afterSaved,
      });
    } catch (error) {
      console.error(error);
      toast(error.message || "Não foi possível abrir a câmera.", "error");
    } finally {
      // A tela da câmera remove a si mesma do DOM; liberamos para a próxima abertura.
      const watcher = setInterval(() => {
        if (!document.querySelector(".studio")) {
          cameraOpen = false;
          clearInterval(watcher);
        }
      }, 300);
    }
  }
  app.querySelector("[data-open-camera]").addEventListener("click", () => launchCamera());

  /* ---------- nome ---------- */
  app.querySelector("[data-help]").addEventListener("click", () => openHelp({ onTour: startTour }));
  app.querySelector("[data-share]")?.addEventListener("click", () => shareApp());
  const openMyProfile = () => openProfile({
    profile: state.profile,
    onNameChanged: clean => {
      storeName(clean);
      app.querySelector("[data-profile-name]").textContent = firstName(clean);
    },
  });
  app.querySelector("[data-profile]").addEventListener("click", openMyProfile);
  app.querySelector("[data-tab-profile]").addEventListener("click", openMyProfile);

  /* ---------- tempo real ---------- */
  const cameraIsOpen = () => document.querySelector(".studio") !== null;
  const refreshNow = () => {
    if (document.hidden || cameraIsOpen()) return;
    feed.load(true, true);
    state.mine?.load(true, true);
    refreshLikeDot();
  };
  let reloadTimer = 0;
  const reloadSoon = () => {
    window.clearTimeout(reloadTimer);
    reloadTimer = window.setTimeout(refreshNow, 700);
  };

  // quando alguém troca nome ou ícone, o banco atualiza todas as publicações dessa pessoa; aqui a tela acompanha
  const patchAuthor = row => {
    document.querySelectorAll(`article.print[data-id="${CSS.escape(String(row.id))}"] .author`).forEach(author => {
      const fresh = avatarHtml(avatarFromRow(row), row.display_name, "is-post");
      const old = author.querySelector(".avatar");
      if (old && old.getAttribute("data-av") !== new DOMParser().parseFromString(fresh, "text/html").body.firstElementChild.getAttribute("data-av")) old.outerHTML = fresh;
      const nameEl = author.querySelector("strong");
      if (nameEl && row.display_name && nameEl.textContent !== row.display_name) nameEl.textContent = row.display_name;
    });
  };

  subscribeToPhotoChanges(payload => {
    const row = payload.new;
    if (payload.eventType === "INSERT") {
      if (row?.user_id === state.profile.id || row?.published === false) return;
      reloadSoon(); // a publicação nova aparece sozinha no feed, sem aviso na tela
    } else if (payload.eventType === "DELETE" || row?.published === false) {
      reloadSoon();
    } else if (payload.eventType === "UPDATE" && row?.id) {
      feed.syncLikes(row.id, Number(row.likes_count || 0));
      state.mine?.syncLikes(row.id, Number(row.likes_count || 0));
      if (row.user_id === state.profile.id) refreshLikeDotSoon();
      patchAuthor(row); // nome ou ícone novo do autor aparece na hora, sem recarregar
    }
  });

  /* ---------- registro que ficou pela metade ---------- */
  loadPendingCapture().then(pending => {
    if (!pending) return;
    banner.innerHTML = `<button class="banner" style="border:0;color:inherit;width:100%" type="button" data-resume>Você tem um registro que não foi publicado. Toque para continuar.</button>`;
    banner.querySelector("[data-resume]").addEventListener("click", () => {
      banner.innerHTML = "";
      launchCamera(pending);
    });
  });

  // O service worker também é o que deixa o navegador oferecer "adicionar à tela inicial".
  navigator.serviceWorker?.register("/sw.js").catch(() => {});
  listenForPush({
    onPush: () => { reloadSoon(); refreshLikeDotSoon(); }, // chegou aviso: atualiza em silêncio
    onOpenTab: tab => { if (tab === "mine" || tab === "feed") showTab(tab); }, // tocou no aviso do celular
  });
  refreshPush(profile.id);
  refreshLikeDot();

  // Abriu pelo toque numa notificação (/?tab=mine): vai direto para a aba.
  const wantedTab = new URLSearchParams(location.search).get("tab");
  if (wantedTab) {
    if (wantedTab === "mine" || wantedTab === "feed") showTab(wantedTab);
    try { history.replaceState(null, "", location.pathname); } catch { /* sem history */ }
  }

  // Botão de atualizar o app e a luzinha de "tem versão nova".
  const refreshButton = app.querySelector("[data-refresh]");
  refreshButton.addEventListener("click", () => manualUpdate(refreshButton));
  onUpdateAvailable(isNew => {
    refreshButton.classList.toggle("has-update", isNew);
    refreshButton.setAttribute("aria-label", isNew ? "Atualizar o app: tem versão nova" : "Atualizar o app");
  });
  const justUpdated = consumeUpdateResult();
  if (justUpdated) setTimeout(() => toast(justUpdated === "updated" ? `App atualizado (versão ${BUILD_ID}).` : "Tudo em dia: você já está na versão mais recente."), 700);

  // Primeira visita: pede a câmera e mostra o tutorial.
  setTimeout(() => { runFirstTime(); offerInstallLater(); }, 900);

  // Baixa a câmera (Three.js etc.) em segundo plano para ela abrir rápido quando a pessoa tocar.
  const prefetch = () => {
    import("./views/camera.js").catch(() => {});
    import("./camera/CameraStudio.js").catch(() => {});
    // Modelo de rosto usado só pela colagem (centralizar o rosto): baixa em segundo plano.
    setTimeout(() => {
      const saver = navigator.connection?.saveData || /(^|-)2g$/.test(navigator.connection?.effectiveType || "");
      if (saver) return;
      for (const url of ["/mediapipe/face_landmarker.task", "/mediapipe/wasm/vision_wasm_internal.wasm", "/mediapipe/wasm/vision_wasm_internal.js"]) {
        fetch(url, { priority: "low" }).catch(() => {});
      }
    }, 2500);
  };
  if ("requestIdleCallback" in window) window.requestIdleCallback(prefetch, { timeout: 4000 });
  else setTimeout(prefetch, 2500);

  // Atualização automática: ao voltar para o app, quando a internet volta e a cada 20 s (caso o tempo real falhe).
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) return;
    refreshNow();
    if (state.tab === "mine") clearNotifications("likes"); else if (state.tab === "feed") clearNotifications("posts");
  });
  window.addEventListener("pageshow", refreshNow);
  window.addEventListener("online", refreshNow);
  window.setInterval(refreshNow, 20_000);

  // Versão nova do app: se a pessoa não estiver no meio de algo, o app se atualiza sozinho.
  const busyNow = () => cameraIsOpen()
    || state.tab === "collage"
    || document.querySelector(".modal-backdrop, .profile-screen, .tour-card, .camera-card, .install-card, .upload-info:not([hidden])") !== null;
  watchForUpdates({ busy: busyNow });
}

/* ---------- inicialização ---------- */
async function bootstrap() {
  if (new URLSearchParams(location.search).get("admin") === "drive") {
    // A administração é só para o navegador. Se o endereço dela cair no app da tela inicial (alguns aparelhos
    // mandam links do site para o app instalado), o app NÃO abre a administração: limpa o endereço e segue no feed.
    const installed = window.matchMedia?.("(display-mode: standalone)").matches || window.navigator.standalone === true;
    if (!installed) {
      const { mountAdmin } = await import("./views/admin.js");
      mountAdmin(app);
      return;
    }
    history.replaceState(null, "", "/");
    setTimeout(() => toast("A administração abre só no navegador (Safari ou Chrome), não no app da tela inicial.", "info", 6000), 1500);
  }

  const missing = assertPublicConfig();
  if (missing.length) return renderConfigError(missing);

  requestPersistentStorage();

  let profile = null;
  let carriedNameFallback = "";
  const { data } = await getSupabase().auth.getSession();
  if (data.session) profile = await getOwnProfile().catch(() => null);
  // Perfil sem turma (entrou antes da escolha existir): pede a turma uma vez, com o nome já preenchido.
  if (profile && !profile.turma) { carriedNameFallback = profile.display_name; profile = null; }

  const standalone = isStandalone();
  const carried = readCarriedName();

  if (profile) {
    storeTurma(profile.turma);
    if (!standalone) carryName(profile.display_name, profile.turma);
    return startApp(profile);
  }

  const enter = async (displayName, turmaChoice) => {
    const clean = normalizeName(displayName);
    const turma = validTurma(turmaChoice);
    const session = await ensureAnonymousSession(clean, turma);
    storeName(clean);
    storeTurma(turma);
    if (!standalone) carryName(clean, turma);
    startApp({ id: session.user.id, display_name: clean, turma });
  };

  // App da tela inicial (iPhone): o nome que a pessoa escreveu no Safari vem no endereço do ícone.
  if (standalone && carried.fresh && carried.turma) {
    try {
      history.replaceState(null, "", "/");
      await enter(carried.name, carried.turma);
      return undefined;
    } catch { /* cai na tela de entrada, já com o nome preenchido */ }
  }

  const showOnboarding = () => renderOnboarding(app, { prefill: readStoredName() || carried.name || carriedNameFallback, prefillTurma: readStoredTurma() || carried.turma, onSubmit: enter });

  // iPhone no Safari: primeiro adicionar à tela inicial, porque o app instalado não enxerga o que o Safari guardou.
  if (isIos() && !standalone && !sessionStorage.getItem("feed_gate_skip")) {
    renderInstallGate(app, { onContinue: () => { try { sessionStorage.setItem("feed_gate_skip", "1"); } catch { /* sem armazenamento */ } showOnboarding(); } });
    return undefined;
  }

  showOnboarding();
  return undefined;
}

bootstrap().catch(error => {
  console.error(error);
  renderConfigError([error.message || "erro ao iniciar"]);
});
