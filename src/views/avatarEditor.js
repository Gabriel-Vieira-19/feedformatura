import { saveAvatar } from "../lib/supabase.js";
import { AVATAR_BGS, AVATAR_FGS, AVATAR_FONTS, AVATAR_SYMBOLS, DEFAULT_AVATAR, avatarFromRow, avatarHtml } from "../ui/avatar.js";
import { toast } from "../ui/toast.js";

/* Card de edição do ícone de perfil: a prévia grande no topo muda na hora, e as opções ficam logo abaixo. */
export function openAvatarEditor({ profile, onSaved = () => {} }) {
  const pick = { ...DEFAULT_AVATAR };
  Object.entries(avatarFromRow(profile)).forEach(([k, v]) => { if (v != null) pick[k] = v; });
  const el = document.createElement("div");
  el.className = "avatar-editor";
  el.setAttribute("role", "dialog");
  el.setAttribute("aria-modal", "true");
  el.setAttribute("aria-label", "Editar ícone");
  el.innerHTML = `
    <div class="avatar-card">
      <header class="avatar-card-head">
        <button class="round-btn" type="button" data-cancel aria-label="Fechar">✕</button>
        <strong>Editar ícone</strong>
        <span style="width:2.9rem"></span>
      </header>
      <div class="avatar-preview" data-preview></div>
      <div class="avatar-controls">
        <div class="seg" data-seg="mode" role="radiogroup" aria-label="Tipo de ícone">
          <button type="button" role="radio" data-v="1">Uma inicial</button>
          <button type="button" role="radio" data-v="2">Duas iniciais</button>
          <button type="button" role="radio" data-v="symbol">Desenho</button>
        </div>
        <div data-grp="symbol"><h3 class="mini-title">Desenho</h3><div class="dot-row" data-opts="symbol" role="radiogroup" aria-label="Desenho"></div></div>
        <div data-grp="font"><h3 class="mini-title">Fonte</h3><div class="font-row" data-opts="font" role="radiogroup" aria-label="Fonte"></div></div>
        <h3 class="mini-title" data-fg-title>Cor</h3>
        <div class="dot-row" data-opts="fg" role="radiogroup" aria-label="Cor do desenho"></div>
        <h3 class="mini-title">Cor do fundo</h3>
        <div class="dot-row" data-opts="bg" role="radiogroup" aria-label="Cor do fundo"></div>
      </div>
      <footer class="avatar-card-foot">
        <button class="btn btn-ghost" type="button" data-cancel>Cancelar</button>
        <button class="btn btn-primary" type="button" data-save>Salvar</button>
      </footer>
    </div>`;
  document.body.appendChild(el);

  if (pick.layout === "hat") pick.layout = "text"; // ícones antigos "letra + desenho" viram letra
  const mode = () => (pick.layout === "symbol" ? "symbol" : String(pick.chars));
  if (!AVATAR_SYMBOLS.some(o => o.id === pick.icon)) pick.icon = AVATAR_SYMBOLS[0].id;
  const dot = (attr, id, label, hex, checked, disabled) => `<button type="button" class="dot-opt" role="radio" ${attr}="${id}" aria-label="${label}" aria-checked="${checked}" ${disabled ? "disabled" : ""}><i style="background:${hex}"></i></button>`;
  const art = (kind, id, label, cfg, checked) => `<button type="button" class="dot-opt" role="radio" data-${kind}="${id}" aria-label="${label}" aria-checked="${checked}"><span class="dot-art">${avatarHtml(cfg, profile.display_name, "is-opt")}</span></button>`;

  function paint() {
    el.querySelector("[data-preview]").innerHTML = avatarHtml(pick, profile.display_name, "is-huge");
    el.querySelectorAll('[data-seg="mode"] button').forEach(b => b.setAttribute("aria-checked", String(mode() === b.dataset.v)));
    const symbolOnly = pick.layout === "symbol";
    el.querySelector('[data-grp="font"]').hidden = symbolOnly;
    el.querySelector('[data-grp="symbol"]').hidden = !symbolOnly;
    el.querySelector("[data-fg-title]").textContent = symbolOnly ? "Cor do desenho" : "Cor da letra";
    const base = { bg: pick.bg, fg: pick.fg, chars: pick.chars, font: pick.font };
    el.querySelector('[data-opts="symbol"]').innerHTML = AVATAR_SYMBOLS.map(o => art("symbol", o.id, o.label, { ...base, layout: "symbol", icon: o.id }, o.id === pick.icon)).join("");
    el.querySelector('[data-opts="font"]').innerHTML = AVATAR_FONTS.map(f => `<button type="button" class="font-opt" role="radio" data-font="${f.id}" aria-label="${f.label}" aria-checked="${f.id === pick.font}"><span class="dot-art">${avatarHtml({ ...base, layout: "text", font: f.id }, profile.display_name, "is-opt")}</span><small>${f.label}</small></button>`).join("");
    el.querySelector('[data-opts="fg"]').innerHTML = AVATAR_FGS.map(c => dot("data-fg", c.id, c.label, c.hex, c.id === pick.fg, false)).join("");
    el.querySelector('[data-opts="bg"]').innerHTML = AVATAR_BGS.map(c => dot("data-bg", c.id, c.label, c.hex, c.id === pick.bg, false)).join("");
  }
  paint();

  const close = () => { el.remove(); document.removeEventListener("keydown", onKey); };
  const onKey = event => { if (event.key === "Escape") close(); };
  document.addEventListener("keydown", onKey);
  el.addEventListener("click", async event => {
    if (event.target === el) return close();
    const t = event.target.closest("button");
    if (!t || t.disabled) return;
    if (t.hasAttribute("data-cancel")) return close();
    if (t.hasAttribute("data-save")) {
      t.disabled = true;
      try {
        await saveAvatar(profile.id, pick);
        Object.assign(profile, { avatar_layout: pick.layout, avatar_chars: pick.chars, avatar_font: pick.font, avatar_icon: pick.icon, avatar_fg: pick.fg, avatar_color: pick.bg });
        toast("Ícone salvo.");
        onSaved(pick);
        close();
      } catch {
        toast("Não foi possível salvar o ícone agora.", "error");
        t.disabled = false;
      }
      return;
    }
    const seg = t.closest("[data-seg]");
    if (seg) {
      if (t.dataset.v === "symbol") pick.layout = "symbol";
      else { pick.layout = "text"; pick.chars = Number(t.dataset.v); }
    }
    else if (t.dataset.symbol) pick.icon = t.dataset.symbol;
    else if (t.dataset.font) pick.font = t.dataset.font;
    else if (t.dataset.fg) pick.fg = t.dataset.fg;
    else if (t.dataset.bg) pick.bg = t.dataset.bg;
    else return;
    paint();
  });
}
