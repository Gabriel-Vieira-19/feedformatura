import { config } from "../config.js";
import { toast } from "../ui/toast.js";

/* Convidar: abre a folha de compartilhar do celular (WhatsApp, Instagram, mensagens…) com o link e um texto pronto. */
export function appInviteUrl() {
  return `${location.origin}/`; // sem o nome da pessoa: o convite é para qualquer um entrar
}

export async function shareApp() {
  const url = appInviteUrl();
  const text = `Entre no ${config.appName}, o feed da ${config.eventTitle.toLowerCase().startsWith("nossa") ? "nossa formatura" : "formatura"}: tire fotos, grave vídeos e veja tudo em tempo real. Abra pelo celular:`;
  try {
    if (navigator.share) {
      await navigator.share({ title: `${config.appName} · ${config.eventTitle}`, text, url });
      return;
    }
  } catch (error) {
    if (error?.name === "AbortError") return; // a pessoa fechou a folha
  }
  try {
    await navigator.clipboard.writeText(`${text} ${url}`);
    toast("Convite copiado. É só colar na conversa.");
  } catch {
    toast(`Copie o link: ${url}`, "info", 8000);
  }
}
