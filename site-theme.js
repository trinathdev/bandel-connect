/* Shared theme helper; leaves existing auth.js theme control untouched. */
(function(){
  try{
    var saved=localStorage.getItem("bandel_theme");
    if(saved==="dark") document.documentElement.setAttribute("data-bandel-theme","dark");
    if(document.querySelector(".bandel-theme-toggle")) return;
    function add(){
      // Keep the toggle button on the homepage only.
      var pagePath=window.location.pathname.replace(/\/+$/,"");
      if(!(pagePath==="" || pagePath.endsWith("/index.html"))) return;
      if(document.querySelector(".bandel-theme-toggle")) return;
      var b=document.createElement("button");
      b.type="button"; b.className="bandel-theme-toggle"; b.setAttribute("aria-label","Toggle dark mode");
      function paint(){var dark=document.documentElement.getAttribute("data-bandel-theme")==="dark";b.textContent=dark?"☀️ Light":"🌙 Dark";}
      paint();
      b.addEventListener("click",function(){
        var dark=document.documentElement.getAttribute("data-bandel-theme")==="dark";
        if(dark){document.documentElement.removeAttribute("data-bandel-theme");localStorage.setItem("bandel_theme","light");}
        else{document.documentElement.setAttribute("data-bandel-theme","dark");localStorage.setItem("bandel_theme","dark");}
        paint();
      });
      document.body.appendChild(b);
    }
    if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",add); else add();
  }catch(e){}
})();
