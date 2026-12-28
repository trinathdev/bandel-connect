
/* Shared theme helper; leaves existing auth.js theme control untouched. */
(function () {
  try {
    var saved = localStorage.getItem("bandel_theme");

    if (saved === "dark") {
      document.documentElement.setAttribute("data-bandel-theme", "dark");
    } else {
      document.documentElement.removeAttribute("data-bandel-theme");
    }

    function add() {
      var pagePath = window.location.pathname.replace(/\/+$/, "");

      // Show Dark/Light button only on Bandel Connect homepage.
      var isHomePage =
        pagePath === "" ||
        pagePath === "/bandel-connect" ||
        pagePath.endsWith("/index.html");

      if (!isHomePage) return;

      if (document.querySelector(".bandel-theme-toggle")) return;

      var button = document.createElement("button");
      button.type = "button";
      button.className = "bandel-theme-toggle";
      button.setAttribute("aria-label", "Toggle dark mode");

      function paint() {
        var dark =
          document.documentElement.getAttribute("data-bandel-theme") === "dark";

        button.textContent = dark ? "☀️ Light" : "🌙 Dark";
      }

      paint();

      button.addEventListener("click", function () {
        var dark =
          document.documentElement.getAttribute("data-bandel-theme") === "dark";

        if (dark) {
          document.documentElement.removeAttribute("data-bandel-theme");
          localStorage.setItem("bandel_theme", "light");
        } else {
          document.documentElement.setAttribute("data-bandel-theme", "dark");
          localStorage.setItem("bandel_theme", "dark");
        }

        paint();
      });

      document.body.appendChild(button);
    }

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", add, { once: true });
    } else {
      add();
    }
  } catch (error) {
    console.error("Bandel theme error:", error);
  }
})();
