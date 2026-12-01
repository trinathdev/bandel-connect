
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-push-secret",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const json = (data: unknown, status = 200) =>
    new Response(JSON.stringify(data), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  try {
    if (req.method !== "POST") {
      return json({ error: "POST method required" }, 405);
    }

    const sendSecret = Deno.env.get("PUSH_SEND_SECRET");
    if (!sendSecret || req.headers.get("x-push-secret") !== sendSecret) {
      return json({ error: "Unauthorized" }, 401);
    }

    const publicKey = Deno.env.get("PUSH_VAPID_PUBLIC_KEY");
    const privateKey = Deno.env.get("PUSH_VAPID_PRIVATE_KEY");
    const subject = Deno.env.get("PUSH_VAPID_SUBJECT");

    const secretKeys = Deno.env.get("SUPABASE_SECRET_KEYS");
    const serviceKey = secretKeys
      ? JSON.parse(secretKeys).default
      : Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!publicKey || !privateKey || !subject || !serviceKey) {
      return json({ error: "Server secrets are not configured" }, 500);
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      serviceKey
    );

    const body = await req.json();
    const title = String(body.title || "Bandel Connect").slice(0, 100);
    const message = String(body.body || "You have a new notification.").slice(0, 250);
    const url = String(body.url || "./");

    if (!url.startsWith("/") && !url.startsWith("./")) {
      return json({ error: "Invalid notification URL" }, 400);
    }

    webpush.setVapidDetails(subject, publicKey, privateKey);

    const { data: subscriptions, error } = await supabase
      .from("push_subscriptions")
      .select("id, user_id, endpoint, p256dh, auth");

    if (error) throw error;

    if (!subscriptions?.length) {
      return json({ sent: 0, message: "No subscriptions found" });
    }

    const userIds = [...new Set(subscriptions.map((s) => s.user_id))];

    const { data: profiles, error: profileError } = await supabase
      .from("profiles")
      .select("id")
      .in("id", userIds)
      .eq("village", "Bandel")
      .eq("account_status", "approved");

    if (profileError) throw profileError;

    const approvedIds = new Set((profiles || []).map((p) => p.id));

    const payload = JSON.stringify({ title, body: message, url });

    let sent = 0;
    let failed = 0;

    await Promise.all(
      subscriptions
        .filter((s) => approvedIds.has(s.user_id))
        .map(async (s) => {
          try {
            await webpush.sendNotification(
              {
                endpoint: s.endpoint,
                keys: { p256dh: s.p256dh, auth: s.auth },
              },
              payload
            );
            sent++;
          } catch (error) {
            failed++;
            const status = (error as { statusCode?: number }).statusCode;

            if (status === 404 || status === 410) {
              await supabase
                .from("push_subscriptions")
                .delete()
                .eq("id", s.id);
            }
          }
        })
    );

    return json({ sent, failed, total: subscriptions.length });
  } catch (error) {
    console.error("Push notification error:", error);
    return json({ error: "Notification sending failed" }, 500);
  }
});
