// Bandel Connect - Common Member Authentication
(function () {
  "use strict";

  const SUPABASE_URL =
    "https://khehpylzvawykhqypuhe.supabase.co";

  const SUPABASE_KEY =
    "sb_publishable_4wYsvToMqPcuU9kEOqI23Q_06yUCIf0";

  const authClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY,
    {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    }
  );
const pagePath = window.location.pathname.replace(/\/+$/, "");

const isHomePage =
  pagePath === "" ||
  pagePath === "/bandel-connect" ||
  pagePath.endsWith("/index.html");

if (!isHomePage) return;
