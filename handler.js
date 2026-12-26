const language_to_code = {
  "af": "lang_af",
  "ar": "lang_ar",
  "hy": "lang_hy",
  "be": "lang_be",
  "bg": "lang_bg",
  "ca": "lang_ca",
  "zh-CN": "lang_zh-CN",
  "zh-TW": "lang_zh-TW",
  "hr": "lang_hr",
  "cs": "lang_cs",
  "da": "lang_da",
  "nl": "lang_nl",
  "en": "lang_en",
  "eo": "lang_eo",
  "et": "lang_et",
  "tl": "lang_tl",
  "fi": "lang_fi",
  "fr": "lang_fr",
  "de": "lang_de",
  "el": "lang_el",
  "iw": "lang_iw",
  "hi": "lang_hi",
  "hu": "lang_hu",
  "is": "lang_is",
  "id": "lang_id",
  "it": "lang_it",
  "ja": "lang_ja",
  "ko": "lang_ko",
  "lv": "lang_lv",
  "lt": "lang_lt",
  "no": "lang_no",
  "fa": "lang_fa",
  "pl": "lang_pl",
  "pt": "lang_pt",
  "ro": "lang_ro",
  "ru": "lang_ru",
  "sr": "lang_sr",
  "sk": "lang_sk",
  "sl": "lang_sl",
  "es": "lang_es",
  "sw": "lang_sw",
  "sv": "lang_sv",
  "th": "lang_th",
  "tr": "lang_tr",
  "uk": "lang_uk",
  "vi": "lang_vi"
};

function buildLanguageUrl(url, langCode) {
  const parsed = new URL(url);

  if (langCode) {
    parsed.searchParams.set("lr", langCode);
  } else {
    parsed.searchParams.delete("lr");
  }

  const tbs = parsed.searchParams.get("tbs");
  if (tbs) {
    const remainingParts = tbs
      .split(",")
      .filter((part) => part && !part.startsWith("lr:"));
    if (remainingParts.length > 0) {
      parsed.searchParams.set("tbs", remainingParts.join(","));
    } else {
      parsed.searchParams.delete("tbs");
    }
  }

  parsed.searchParams.delete("tbas");
  return parsed.toString();
}

function getLanguageOn() {
  return new Promise((resolve, reject) => {
    chrome.storage.sync.get("languages", function(result) {
      if (chrome.runtime.lastError) {
        reject(chrome.runtime.lastError);
      } else {
        resolve(result.languages);
      }
    });
  });
}

function getNativeMenuItems(menuEl) {
  return [...menuEl.querySelectorAll('[role="listitem"]:not([data-gsl-item])')].filter(
    (el) => el.querySelector("a")
  );
}

function isLanguageMenu(menuEl) {
  if (!menuEl || !menuEl.matches('[jsname="xl07Ob"]')) {
    return false;
  }

  const nativeItems = getNativeMenuItems(menuEl);
  if (nativeItems.length === 0) {
    return false;
  }

  const hrefs = nativeItems
    .map((item) => item.querySelector("a[href]")?.getAttribute("href") || "");

  if (hrefs.some((href) => href.includes("tbs=qdr:") || href.includes("tbs=qdr%3A") || href.includes("tbs=li:") || href.includes("tbs=li%3A"))) {
    return false;
  }

  if (hrefs.some((href) => href.includes("lr=") || href.includes("tbs=lr"))) {
    return true;
  }

  if (menuEl.id) {
    const toolsBtn = document.getElementById("hdtb-tls");
    const toolsMenuId = toolsBtn?.getAttribute("aria-controls");
    const toolsMenu = toolsMenuId ? document.getElementById(toolsMenuId) : null;
    if (toolsMenu?.querySelector(`[aria-controls="${CSS.escape(menuEl.id)}"]`)) {
      return true;
    }
  }

  return false;
}

function renderLanguageMenu(menuEl, languageDict) {
  const signature = JSON.stringify(languageDict || {}) + "|" + window.location.href;
  if (menuEl.dataset.gslSignature === signature) {
    return;
  }

  const nativeItems = getNativeMenuItems(menuEl);
  if (nativeItems.length === 0) {
    return;
  }

  const template =
    nativeItems.find(
      (el) => !el.querySelector('a[aria-current="page"]') && !el.querySelector(".Wf7Nsf")
    ) || nativeItems[0];

  menuEl.querySelectorAll("[data-gsl-item]").forEach((el) => el.remove());
  menuEl.dataset.gslSignature = signature;

  if (!languageDict) {
    return;
  }

  let insertAfter = nativeItems[nativeItems.length - 1];
  for (const [lang, langName] of Object.entries(languageDict)) {
    const code = language_to_code[lang];
    if (!code) {
      continue;
    }

    const clone = template.cloneNode(true);
    clone.setAttribute("data-gsl-item", lang);
    clone.removeAttribute("data-ved");
    clone.querySelectorAll(".Wf7Nsf").forEach((el) => el.classList.remove("Wf7Nsf"));

    const anchor = clone.querySelector("a");
    if (!anchor) {
      continue;
    }

    anchor.removeAttribute("aria-current");
    anchor.removeAttribute("ping");
    anchor.removeAttribute("data-ved");
    anchor.textContent = langName;
    anchor.href = buildLanguageUrl(window.location.href, code);

    insertAfter.parentNode.insertBefore(clone, insertAfter.nextSibling);
    insertAfter = clone;
  }
}

let refreshScheduled = false;
let latestSignature = null;

async function refreshLanguageMenus() {
  const menus = [...document.querySelectorAll('[jsname="xl07Ob"]')].filter(isLanguageMenu);
  if (menus.length === 0) {
    return;
  }

  let languageDict;
  try {
    languageDict = await getLanguageOn();
  } catch (err) {
    console.error("Failed to read languages from chrome.storage.sync:", err);
    return;
  }

  latestSignature = JSON.stringify(languageDict || {}) + "|" + window.location.href;
  for (const menu of menus) {
    if (menu.isConnected) {
      renderLanguageMenu(menu, languageDict);
    }
  }
}

function scheduleRefresh() {
  if (refreshScheduled) {
    return;
  }
  refreshScheduled = true;
  requestAnimationFrame(() => {
    refreshScheduled = false;
    const candidates = [...document.querySelectorAll('[jsname="xl07Ob"]')];
    const needsWork = candidates.some(
      (menu) => isLanguageMenu(menu) && menu.dataset.gslSignature !== latestSignature
    );
    if (needsWork) {
      refreshLanguageMenus();
    }
  });
}

function observeLanguageMenus() {
  const observer = new MutationObserver(scheduleRefresh);
  observer.observe(document.body, { childList: true, subtree: true });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "sync" && changes.languages) {
      latestSignature = null;
      document.querySelectorAll('[jsname="xl07Ob"]').forEach((menu) => {
        delete menu.dataset.gslSignature;
      });
      refreshLanguageMenus();
    }
  });

  refreshLanguageMenus();
}

observeLanguageMenus();
