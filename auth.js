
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

  window.bandelAuth = {
    db: authClient,

    async requireApprovedMember() {
      document.documentElement.style.visibility = "hidden";

      try {
        const { data, error } =
          await authClient.auth.getSession();

        if (error) throw error;

        const session = data.session;

        if (!session) {
          window.location.replace("register.html");
          return false;
        }

        const { data: profile, error: profileError } =
          await authClient
            .from("profiles")
            .select("id,full_name,village,language,account_status,role")
            .eq("id", session.user.id)
            .maybeSingle();

        if (profileError) throw profileError;

        if (
          !profile ||
          profile.village !== "Bandel" ||
          profile.account_status !== "approved"
        ) {
          await authClient.auth.signOut();
          window.location.replace("login.html");
          return false;
        }

        document.documentElement.style.visibility = "visible";

        return {
          user: session.user,
          profile: profile,
          db: authClient
        };

      } catch (error) {
        console.error("Bandel Connect access check:", error);

        try {
          await authClient.auth.signOut();
        } catch (signOutError) {
          console.error("Sign out error:", signOutError);
        }

        window.location.replace("login.html");
        return false;
      }
    }
  };

  // Shared Dark Mode
  function setupBandelTheme() {
    // Show the theme switch only on the public homepage.
    const pagePath = window.location.pathname.replace(/\/+$/, "");
    const isHomePage = pagePath === "" || pagePath === "/bandel-connect" || pagePath.endsWith("/index.html");
    if (!isHomePage) return;

    if (document.getElementById("bandelThemeStyle")) return;

    const savedTheme = localStorage.getItem("bandel_theme");
    const initialTheme = savedTheme === "dark" ? "dark" : "light";

    document.documentElement.setAttribute(
      "data-bandel-theme",
      initialTheme
    );

    const style = document.createElement("style");
    style.id = "bandelThemeStyle";

    style.textContent = `
      html[data-bandel-theme="dark"] {
        color-scheme: dark;
        background: #0d1711 !important;
      }

      html[data-bandel-theme="dark"] body {
        background: #0d1711 !important;
        color: #e5f1e8 !important;
      }

      html[data-bandel-theme="dark"] main,
      html[data-bandel-theme="dark"] section,
      html[data-bandel-theme="dark"] article,
      html[data-bandel-theme="dark"] .card,
      html[data-bandel-theme="dark"] .info-card,
      html[data-bandel-theme="dark"] .news-card,
      html[data-bandel-theme="dark"] .item,
      html[data-bandel-theme="dark"] .faq-item,
      html[data-bandel-theme="dark"] .notification-card,
      html[data-bandel-theme="dark"] .request-card,
      html[data-bandel-theme="dark"] .post-card,
      html[data-bandel-theme="dark"] .message,
      html[data-bandel-theme="dark"] .modal-content,
      html[data-bandel-theme="dark"] .container-card {
        background-color: #17251c !important;
        color: #e5f1e8 !important;
        border-color: #31543b !important;
      }

      html[data-bandel-theme="dark"] p,
      html[data-bandel-theme="dark"] li,
      html[data-bandel-theme="dark"] label,
      html[data-bandel-theme="dark"] small,
      html[data-bandel-theme="dark"] span,
      html[data-bandel-theme="dark"] h1,
      html[data-bandel-theme="dark"] h2,
      html[data-bandel-theme="dark"] h3,
      html[data-bandel-theme="dark"] h4,
      html[data-bandel-theme="dark"] summary {
        color: inherit;
      }

      html[data-bandel-theme="dark"] input,
      html[data-bandel-theme="dark"] textarea,
      html[data-bandel-theme="dark"] select {
        background: #101c14 !important;
        color: #e5f1e8 !important;
        border-color: #456b4e !important;
      }

      html[data-bandel-theme="dark"] input::placeholder,
      html[data-bandel-theme="dark"] textarea::placeholder {
        color: #a9b9ad !important;
      }

      html[data-bandel-theme="dark"] a:not(.theme-toggle) {
        color: #a9e6b8;
      }

      html[data-bandel-theme="dark"] table,
      html[data-bandel-theme="dark"] th,
      html[data-bandel-theme="dark"] td,
      html[data-bandel-theme="dark"] hr {
        border-color: #31543b !important;
      }

      .bandel-theme-toggle {
        position: fixed;
        right: 14px;
        bottom: 18px;
        z-index: 99999;
        border: 1px solid #a7d9b5;
        border-radius: 999px;
        padding: 11px 15px;
        background: #14532d;
        color: #fff;
        font: 600 13px Arial, sans-serif;
        box-shadow: 0 3px 12px rgba(0,0,0,.22);
        cursor: pointer;
      }

      html[data-bandel-theme="dark"] .bandel-theme-toggle {
        background: #e3f4e8;
        color: #12351f;
        border-color: #e3f4e8;
      }
    `;

    document.head.appendChild(style);

    const button = document.createElement("button");
    button.type = "button";
    button.className = "bandel-theme-toggle";
    button.setAttribute("aria-label", "Change color theme");

    function updateButton() {
      const dark =
        document.documentElement.getAttribute(
          "data-bandel-theme"
        ) === "dark";

      button.textContent = dark
        ? "☀️ Light Mode"
        : "🌙 Dark Mode";

      button.setAttribute(
        "aria-pressed",
        dark ? "true" : "false"
      );
    }

    button.addEventListener("click", function () {
      const dark =
        document.documentElement.getAttribute(
          "data-bandel-theme"
        ) !== "dark";

      document.documentElement.setAttribute(
        "data-bandel-theme",
        dark ? "dark" : "light"
      );

      localStorage.setItem(
        "bandel_theme",
        dark ? "dark" : "light"
      );

      updateButton();
    });

    document.body.appendChild(button);
    updateButton();
  }

  if (document.readyState === "loading") {
    document.addEventListener(
      "DOMContentLoaded",
      setupBandelTheme,
      { once: true }
    );
  } else {
    setupBandelTheme();
  }

})();
