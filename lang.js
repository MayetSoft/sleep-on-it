// Sleep on it: chooses French or English for every page.
// The first supported language in the browser's preferences wins; a choice made with
// sleepLang.set() is remembered in this browser. Load it in <head>, before any text is drawn:
//   <script src="lang.js"></script>            (landing page)
//   <script src="../../lang.js"></script>      (a game)
// Then, in the page:
//   sleepLang.code                  "fr" or "en"
//   sleepLang.tr("next", "suivant") the text for the current language
//   sleepLang.set("fr")             remember a choice and reload
// Static markup can carry both languages: <span class="en">…</span><span class="fr">…</span>;
// the stylesheet below shows only the current one.
(function () {
  var KEY = "sleep.lang", SUPPORTED = ["en", "fr"], saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) {}
  function fromBrowser() {
    var list = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language || "en"];
    for (var i = 0; i < list.length; i++) {
      var code = String(list[i]).slice(0, 2).toLowerCase();
      if (SUPPORTED.indexOf(code) >= 0) return code;
    }
    return "en";
  }
  var code = SUPPORTED.indexOf(saved) >= 0 ? saved : fromBrowser();
  document.documentElement.lang = code;
  var style = document.createElement("style");
  style.textContent = 'html[lang="fr"] .en, html:not([lang="fr"]) .fr { display: none !important; }';
  document.head.appendChild(style);
  window.sleepLang = {
    code: code,
    tr: function (en, fr) { return code === "fr" ? fr : en; },
    set: function (c) { try { localStorage.setItem(KEY, c); } catch (e) {} location.reload(); },
  };
})();
