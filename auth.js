
// Bandel Connect - Common Member Authentication
// Use this file on every protected page.

(function () {
  "use strict";

  const SUPABASE_URL =
    "https://khehpylzvawykhqypuhe.supabase.co";

  const SUPABASE_KEY =
    "sb_publishable_4wYsvToMqPcuU9kEOqI23Q_06yUCIf0";

  // Create Supabase client with persistent login.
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

      // Hide protected page until member is verified.
      document.documentElement.style.visibility = "hidden";

      try {

        const { data, error } =
          await authClient.auth.getSession();

        if (error) throw error;

        const session = data.session;

        // Visitor has not logged in.
        // Send new visitors to Register first.
        if (!session) {
          window.location.replace("register.html");
          return false;
        }

        // Check member profile.
        const { data: profile, error: profileError } =
          await authClient
            .from("profiles")
            .select(
              "id,full_name,village,account_status,role"
            )
            .eq("id", session.user.id)
            .maybeSingle();

        if (profileError) throw profileError;

        // Check Bandel village and approval status.
        if (
          !profile ||
          profile.village !== "Bandel" ||
          profile.account_status !== "approved"
        ) {

          // Remove unauthorized session.
          await authClient.auth.signOut();

          // Login page will show the account status
          // when the member tries to log in again.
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

        console.error(
          "Bandel Connect access check:",
          error
        );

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

})();
