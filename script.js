(() => {
  const SUPPORTED = ["zh", "en", "fr", "it", "es", "de", "ru", "ja", "ko"];
  const root = document.documentElement;

  function normalizeLang(raw) {
    if (!raw) return null;
    const s = String(raw).trim().toLowerCase();
    if (SUPPORTED.includes(s)) return s;
    if (s.startsWith("zh")) return "zh";
    if (s.startsWith("fr")) return "fr";
    if (s.startsWith("it")) return "it";
    if (s.startsWith("es")) return "es";
    if (s.startsWith("de")) return "de";
    if (s.startsWith("ru")) return "ru";
    if (s.startsWith("ja")) return "ja";
    if (s.startsWith("ko")) return "ko";
    if (s.startsWith("en")) return "en";
    return null;
  }

  function resolveInitial() {
    const params = new URLSearchParams(window.location.search);
    const fromQuery = normalizeLang(params.get("lang"));
    if (fromQuery) return fromQuery;
    try {
      const saved = normalizeLang(localStorage.getItem("celvion_stack_lang"));
      if (saved) return saved;
    } catch (_) {}
    return normalizeLang(navigator.language || "en") || "en";
  }

  const originals = new WeakMap();
  function captureOriginals() {
    document.querySelectorAll("[data-i18n], [data-i18n-html]").forEach((el) => {
      if (!originals.has(el)) {
        originals.set(el, el.hasAttribute("data-i18n-html") ? el.innerHTML : el.textContent);
      }
    });
  }

  function setLanguage(language, updateAddress = false) {
    captureOriginals();
    const active = normalizeLang(language) || "en";
    const blockMode = active === "zh" ? "zh" : "en";
    root.dataset.language = blockMode;
    root.dataset.uiLanguage = active;
    root.lang = active === "zh" ? "zh-Hans" : active;

    try {
      localStorage.setItem("celvion_stack_lang", active);
    } catch (_) {}

    document.querySelectorAll("[data-language-select]").forEach((sel) => {
      if (sel.value !== active) sel.value = active;
    });

    const dict = (window.CELVION_STACK_I18N && window.CELVION_STACK_I18N[active]) || null;
    document.querySelectorAll("[data-i18n], [data-i18n-html]").forEach((el) => {
      const isHtml = el.hasAttribute("data-i18n-html");
      const key = el.getAttribute(isHtml ? "data-i18n-html" : "data-i18n");
      if (active === "en" || active === "zh") {
        const orig = originals.get(el);
        if (orig !== undefined) {
          if (isHtml) el.innerHTML = orig;
          else el.textContent = orig;
        }
      } else if (dict && dict[key] !== undefined) {
        if (isHtml) el.innerHTML = dict[key];
        else el.textContent = dict[key];
      }
    });

    // Show reference notice on legal / support subpages when non-en/zh is selected
    const pageHero = document.querySelector(".page-hero .container");
    if (pageHero) {
      let notice = document.getElementById("i18n-doc-notice");
      if (!notice) {
        notice = document.createElement("p");
        notice.id = "i18n-doc-notice";
        notice.className = "i18n-doc-notice";
        pageHero.appendChild(notice);
      }
      if (dict && dict["doc.notice"]) {
        notice.textContent = dict["doc.notice"];
        notice.style.display = "block";
      } else {
        notice.style.display = "none";
      }
    }

    document.querySelectorAll("a[data-preserve-language]").forEach((link) => {
      const rawHref = link.getAttribute("data-base-href") || link.getAttribute("href");
      if (!rawHref || rawHref.startsWith("#") || rawHref.startsWith("mailto:") || rawHref.startsWith("http")) return;
      link.setAttribute("data-base-href", rawHref);
      const url = new URL(rawHref, window.location.href);
      url.searchParams.set("lang", active);
      link.href = `${url.pathname.split("/").pop() || "index.html"}${url.search}${url.hash}`;
    });

    if (updateAddress && window.history && window.history.replaceState) {
      const url = new URL(window.location.href);
      url.searchParams.set("lang", active);
      window.history.replaceState({}, "", url);
    }
  }

  setLanguage(resolveInitial(), false);

  document.querySelectorAll("[data-language-select]").forEach((sel) => {
    sel.addEventListener("change", () => setLanguage(sel.value, true));
  });

  const header = document.querySelector(".site-header");
  const updateHeader = () => header?.classList.toggle("is-scrolled", window.scrollY > 8);
  updateHeader();
  window.addEventListener("scroll", updateHeader, { passive: true });

  document.querySelectorAll("pre[data-license-source]").forEach(async (element) => {
    const source = element.dataset.licenseSource;
    if (!source) return;
    try {
      const response = await fetch(source);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      element.textContent = await response.text();
    } catch {
      element.textContent = root.dataset.language === "zh"
        ? "无法在此处载入许可证文本。请使用上方链接打开原始文本。"
        : "The license text could not be loaded here. Use the link above to open the original text.";
    }
  });
})();
