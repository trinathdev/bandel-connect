// Bandel Connect - Common Member Authentication
// Use this file on every protected page.

(function () {
  "use strict";

  const SUPABASE_URL =
    "https://khehpylzvawykhqypuhe.supabase.co";

  const SUPABASE_KEY =
    "sb_publishable_4wYsvToMqPcuU9kEOqI23Q_06yUCIf0";

  // Keep the login session saved in this browser.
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
      // Hide page content until access is verified.
      document.documentElement.style.visibility = "hidden";

      try {
        const { data, error } = await authClient.auth.getSession();

        if (error) throw error;

        const session = data.session;

        if (!session) {
          window.location.replace("login.html");
          return false;
        }

        const { data: profile, error: profileError } =
          await authClient
            .from("profiles")
            .select("id,full_name,village,account_status,role")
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

        // Approved Bandel member.
        document.documentElement.style.visibility = "visible";

        return {
          user: session.user,
          profile: profile,
          db: authClient
        };

      } catch (error) {
        console.error("Bandel Connect access check:", error);

        await authClient.auth.signOut();

        window.location.replace("login.html");
        return false;
      }
    }
  };
})();
