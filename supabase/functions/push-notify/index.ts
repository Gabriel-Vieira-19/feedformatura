import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

/*
  Envia notificações push. Quem chama é o banco (gatilhos em photos e likes), com o cabeçalho x-push-secret.
  As chaves ficam no banco (schema private), nunca no app.
*/

const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

async function loadConfig() {
  const { data, error } = await admin.rpc("get_push_config");
  if (error) throw error;
  return Object.fromEntries((data ?? []).map((row: { key: string; value: string }) => [row.key, row.value]));
}

async function send(subs: any[], payload: Record<string, unknown>) {
  const body = JSON.stringify(payload);
  await Promise.all(subs.map(async sub => {
    try {
      await webpush.sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } }, body, { TTL: 3600, urgency: "normal" });
    } catch (error: any) {
      if (error?.statusCode === 404 || error?.statusCode === 410) await admin.from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
    }
  }));
}

Deno.serve(async req => {
  if (req.method !== "POST") return new Response("ok");
  let config: Record<string, string>;
  try { config = await loadConfig(); } catch { return new Response("config", { status: 500 }); }
  if (!config.push_secret || req.headers.get("x-push-secret") !== config.push_secret) return new Response("no", { status: 401 });

  webpush.setVapidDetails("https://feedformatura.vercel.app", config.vapid_public, config.vapid_private);
  const event = await req.json().catch(() => null);
  if (!event?.type) return new Response("bad", { status: 400 });

  if (event.type === "post") {
    const { data: subs } = await admin.from("push_subscriptions").select("endpoint,p256dh,auth").eq("posts", true).neq("user_id", event.author_id);
    const what = event.media_type === "boomerang" ? "um boomerang" : event.media_type === "video" ? "um vídeo" : "uma publicação";
    await send(subs ?? [], { title: "Nova publicação", body: `${event.author_name || "Alguém"} publicou ${what} no feed`, tag: "posts", url: "/" });
  } else if (event.type === "like") {
    const { data: photo } = await admin.from("photos").select("likes_count").eq("id", event.photo_id).maybeSingle();
    const total = Math.max(Number(photo?.likes_count ?? 0), 1);
    const { data: subs } = await admin.from("push_subscriptions").select("endpoint,p256dh,auth").eq("likes", true).eq("user_id", event.owner_id);
    await send(subs ?? [], { title: "Nova curtida", body: total === 1 ? "Sua publicação recebeu 1 curtida" : `Sua publicação já tem ${total} curtidas`, tag: `likes-${event.photo_id}`, url: "/" });
  }
  return new Response("sent");
});
