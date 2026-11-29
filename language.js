
(function () {
  const translations = {
    English: {
      welcome: "Welcome to Bandel",
      tagline: "Our village, our people, our community.",
      register: "Register",
      login: "Login",
      news: "News",
      photos: "Photos",
      videos: "Videos",
      events: "Events",
      jobs: "Village Jobs",
      chat: "Chat",
      buySell: "Buy & Sell",
      profile: "My Profile",
      language: "English & Odia",
      latestNews: "Latest Village News",
      viewNews: "View Village News",
      explore: "Explore Bandel",
      logout: "Logout",
      save: "Save Profile"
    },
    Odia: {
      welcome: "ବାଣ୍ଡେଲକୁ ସ୍ୱାଗତ",
      tagline: "ଆମ ଗାଁ, ଆମ ଲୋକ, ଆମ ସମ୍ପ୍ରଦାୟ।",
      register: "ପଞ୍ଜୀକରଣ",
      login: "ଲଗଇନ୍",
      news: "ଖବର",
      photos: "ଫଟୋ",
      videos: "ଭିଡିଓ",
      events: "କାର୍ଯ୍ୟକ୍ରମ",
      jobs: "ଗାଁର ଚାକିରି",
      chat: "ଚାଟ୍",
      buySell: "କିଣା ଓ ବିକ୍ରି",
      profile: "ମୋ ପ୍ରୋଫାଇଲ୍",
      language: "ଇଂରାଜୀ ଓ ଓଡ଼ିଆ",
      latestNews: "ଗାଁର ସର୍ବଶେଷ ଖବର",
      viewNews: "ଗାଁର ଖବର ଦେଖନ୍ତୁ",
      explore: "ବାଣ୍ଡେଲକୁ ଜାଣନ୍ତୁ",
      logout: "ଲଗଆଉଟ୍",
      save: "ପ୍ରୋଫାଇଲ୍ ସେଭ୍ କରନ୍ତୁ"
    }
  };

  function getLanguage() {
    return localStorage.getItem("bandel_language") || "English";
  }

  function setLanguage(language) {
    if (!translations[language]) return;

    localStorage.setItem("bandel_language", language);
    applyLanguage();
    window.dispatchEvent(new Event("bandel-language-changed"));
  }

  function applyLanguage() {
    const language = getLanguage();
    const words = translations[language];

    document.documentElement.lang =
      language === "Odia" ? "or" : "en";

    document.querySelectorAll("[data-translate]").forEach(element => {
      const key = element.getAttribute("data-translate");

      if (words[key]) {
        element.textContent = words[key];
      }
    });

    document.querySelectorAll("[data-translate-placeholder]").forEach(element => {
      const key = element.getAttribute("data-translate-placeholder");

      if (words[key]) {
        element.placeholder = words[key];
      }
    });

    const selector = document.getElementById("bandelLanguage");
    if (selector) selector.value = language;
  }

  function addLanguageSelector() {
    if (document.getElementById("bandelLanguage")) return;

    const selector = document.createElement("select");
    selector.id = "bandelLanguage";
    selector.innerHTML = `
      <option value="English">English</option>
      <option value="Odia">ଓଡ଼ିଆ (Odia)</option>
    `;

    selector.style.cssText =
      "padding:10px;border:1px solid #a7d9b5;border-radius:8px;margin:10px;";

    selector.addEventListener("change", function () {
      setLanguage(this.value);
    });

    const header = document.querySelector("header");
    if (header) header.appendChild(selector);

    applyLanguage();
  }

  window.BandelLanguage = {
    setLanguage,
    getLanguage,
    applyLanguage,
    translations
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", addLanguageSelector);
  } else {
    addLanguageSelector();
  }
})();
