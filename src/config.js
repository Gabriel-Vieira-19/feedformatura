const env = import.meta.env;

export const config = Object.freeze({
  supabaseUrl: String(env.VITE_SUPABASE_URL || "").trim().replace(/\/$/, ""),
  supabasePublishableKey: String(env.VITE_SUPABASE_PUBLISHABLE_KEY || "").trim(),
  appName: String(env.VITE_APP_NAME || "Revela").trim(),
  eventTitle: String(env.VITE_EVENT_TITLE || "Nossa Formatura").trim(),
  schoolName: String(env.VITE_SCHOOL_NAME || "SESI").trim(),
  eventSubtitle: String(env.VITE_EVENT_SUBTITLE || "9º e 3º ano").trim(),
  feedPageSize: 12,
  maxPhotoBytes: 30 * 1024 * 1024,
  maxDisplayNameLength: 40,
  refreshIntervalMs: 30_000,
  previewMaxBytes: 2 * 1024 * 1024,
  videoPreviewMaxBytes: Math.floor(3.8 * 1024 * 1024),
  maxVideoMs: 30_000,
  uploadChunkBytes: 3 * 1024 * 1024,
  downloadChunkBytes: 3 * 1024 * 1024,
});

/** Turmas convidadas: o valor vai para o banco; o rótulo aparece na tela. */
export const TURMAS = Object.freeze([
  { id: "9ano", label: "Convidado do 9º ano" },
  { id: "3ano", label: "Convidado do 3º ano" },
]);
export const turmaLabel = id => TURMAS.find(item => item.id === id)?.label || "";

export function assertPublicConfig() {
  const missing = [];
  if (!config.supabaseUrl) missing.push("VITE_SUPABASE_URL");
  if (!config.supabasePublishableKey) missing.push("VITE_SUPABASE_PUBLISHABLE_KEY");
  return missing;
}

/** "Nossa Formatura" -> { name: "PEDRO", number: "18" }. Sem número, number fica vazio. */
export function splitEventTitle(title = config.eventTitle) {
  const match = /^(.*?)(\d{1,3})\s*$/.exec(title.trim());
  if (!match) return { name: title.trim(), number: "" };
  return { name: match[1].trim(), number: match[2] };
}
