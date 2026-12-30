/* Dil desteği. Sayfa Türkçe üretilir; başka dil seçiliyse ekrandaki metinler sözlükten çevrilir.
   Sözlük: /i18n/<dil>.json (kaynağı data/ceviriler, üreten backend/build_i18n.py). Kullanıcı yorumları çevrilmez. */
(function () {
  "use strict";

  const VERSION = "37";
  const STORAGE_KEY = "kokunu_bul_lang";
  /** Dil adları listede ziyaretçinin kendi dilinde yazar: Türkçe sayfada "Almanca", İngilizce sayfada "German". */
  const LANGUAGES = { tr: "Türkçe", en: "İngilizce", de: "Almanca", ar: "Arapça", ru: "Rusça" };
  const LOCALES = { tr: "tr-TR", en: "en-GB", de: "de-DE", ar: "ar-u-nu-latn", ru: "ru-RU" };
  const ATTRIBUTES = ["placeholder", "aria-label", "title", "alt", "aria-valuetext"];
  const SUFFIX = " | Kokunu Bul";
  const PERSONAL = /^(Merhaba|Hoş geldin|Hesabım), /; // İçindeki kişi adı çevrilmez
  const MAX_WAIT_MS = 4000;
  const root = document.documentElement;

  function chooseLanguage() {
    const asked = new URLSearchParams(window.location.search).get("lang");
    let saved = null;
    try {
      if (asked in LANGUAGES) window.localStorage.setItem(STORAGE_KEY, asked);
      saved = window.localStorage.getItem(STORAGE_KEY);
    } catch (_err) {
      // Gizli modda kayıt tutulamayabilir
    }
    if (asked in LANGUAGES) return asked;
    if (saved in LANGUAGES) return saved;
    const browser = String(navigator.language || "tr").slice(0, 2).toLowerCase();
    return browser in LANGUAGES ? browser : "tr";
  }

  const lang = chooseLanguage();
  const api = { lang, locale: LOCALES[lang], t: (text) => text, toTurkish: (text) => text };
  window.kokunuI18n = api;
  root.lang = lang;
  root.dir = lang === "ar" ? "rtl" : "ltr";

  function addPicker() {
    const header = document.querySelector(".hm-header-inner");
    if (!header || header.querySelector(".hm-lang")) return;
    const select = document.createElement("select");
    select.className = "hm-lang";
    select.setAttribute("translate", "no");
    select.setAttribute("aria-label", lang === "tr" ? "Dil" : `${api.t("Dil")} / Language`);
    Object.entries(LANGUAGES).forEach(([code, name]) => {
      select.append(new Option(api.t(name), code, code === lang, code === lang));
    });
    select.addEventListener("change", () => {
      const url = new URL(window.location.href);
      url.searchParams.delete("lang");
      try {
        window.localStorage.setItem(STORAGE_KEY, select.value);
      } catch (_err) {
        url.searchParams.set("lang", select.value);
      }
      if (url.href === window.location.href) window.location.reload();
      else window.location.replace(url.href);
    });
    header.insertBefore(select, header.querySelector(".hm-account"));
  }

  function whenReady(callback) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", callback);
    else callback();
  }

  if (lang === "tr") {
    whenReady(addPicker);
    return;
  }

  const fold = (text) => text.replace(/[İIı]/g, "i").toLowerCase().replace(/\u0307/g, "");
  const squash = (text) => text.replace(/\s+/g, " ").trim();
  let exact = new Map();
  let folded = new Map();
  let patterns = [];
  let noteNames = new Map();
  const cache = new Map();

  function load(data) {
    exact = new Map(Object.entries(data.texts));
    folded = new Map();
    exact.forEach((value, key) => {
      if (!folded.has(fold(key))) folded.set(fold(key), value);
    });
    patterns = data.patterns.map(([source, target]) => {
      const order = [];
      const body = source
        .split(/(\{\d\})/)
        .map((part) => {
          if (/^\{\d\}$/.test(part)) {
            order.push(Number(part[1]));
            return "(.+?)";
          }
          return part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        })
        .join("");
      return { regex: new RegExp(`^${body}$`), order, target, keep: PERSONAL.test(source) };
    });
    noteNames = new Map(Object.entries(data.notes).map(([name, turkish]) => [fold(name), turkish]));
  }

  /** Büyük/küçük harfi farklı yazılmış sözcüğü bulur ve baş harfi kaynağa uydurur. */
  function lookup(text) {
    if (exact.has(text)) return exact.get(text);
    const found = folded.get(fold(text));
    if (!found) return null;
    const lowered = text[0] !== text[0].toLocaleUpperCase("tr");
    if (lowered) return lang === "de" ? found : found[0].toLowerCase() + found.slice(1);
    return found[0].toUpperCase() + found.slice(1);
  }

  function fromPattern(text) {
    for (const { regex, order, target, keep } of patterns) {
      const match = regex.exec(text);
      if (match) {
        const values = {};
        order.forEach((slot, index) => { values[slot] = (keep ? null : translate(match[index + 1])) ?? match[index + 1]; });
        return target.replace(/\{(\d)\}/g, (_all, slot) => values[slot]);
      }
    }
    return null;
  }

  /** "Gül, Sedir" ve "gül ve odunsu" gibi listeleri parça parça çevirir. */
  function fromList(text) {
    const comma = lang === "ar" ? "، " : ", ";
    if (text.includes(", ")) {
      const parts = text.split(", ").map((part) => [part, lookup(part) ?? fromPattern(part)]);
      if (parts.some(([, value]) => value)) return parts.map(([part, value]) => value ?? part).join(comma);
    }
    const pair = text.split(" ve ");
    if (pair.length === 2) {
      const [first, second] = pair.map(lookup);
      const and = { en: " and ", de: " und ", ar: " و", ru: " и " }[lang];
      if (first && second) return first + and + second;
    }
    return null;
  }

  function fromSentences(text) {
    const parts = text.split(/(?<=[.!?]) (?=\S)/);
    if (parts.length < 2) return null;
    const done = parts.map((part) => [part, lookup(part) ?? fromPattern(part)]);
    return done.some(([, value]) => value) ? done.map(([part, value]) => value ?? part).join(" ") : null;
  }

  /** Karşılığı yoksa null döner; metin olduğu gibi kalır. */
  function translate(raw) {
    const text = squash(raw);
    if (/^%\d+$/.test(text)) return `${text.slice(1)}%`;
    if (!text || !/\p{L}/u.test(text)) return null;
    if (cache.has(text)) return cache.get(text);
    let result = null;
    if (text.endsWith(SUFFIX)) {
      const head = translate(text.slice(0, -SUFFIX.length));
      result = head && head + SUFFIX;
    } else if (text.endsWith(":") && !exact.has(text)) {
      const head = translate(text.slice(0, -1));
      result = head && `${head}:`;
    } else {
      const sentences = /[.!?] \S/.test(text);
      result = lookup(text) ?? (sentences ? fromSentences(text) : null) ?? fromPattern(text) ?? fromList(text);
    }
    if (cache.size > 4000) cache.clear();
    cache.set(text, result);
    return result;
  }

  api.t = (text) => translate(String(text)) ?? String(text);
  /** Aramada: kendi dilinde yazılan nota adını katalogdaki Türkçe adına çevirir. */
  api.toTurkish = (text) => noteNames.get(fold(squash(String(text)))) ?? text;

  const written = new WeakMap();
  const isSkipped = (element) => !element || Boolean(element.closest('[translate="no"], script, style, textarea, noscript'));

  function translateText(node) {
    const current = node.data;
    if (written.get(node) === current || isSkipped(node.parentElement)) return;
    const result = translate(current);
    if (result === null) return;
    const next = current.match(/^\s*/)[0] + result + current.match(/\s*$/)[0];
    written.set(node, next);
    if (next !== current) node.data = next;
  }

  function translateAttributes(element) {
    if (isSkipped(element)) return;
    ATTRIBUTES.forEach((name) => {
      const value = element.getAttribute(name);
      if (!value) return;
      const seen = written.get(element) || {};
      if (seen[name] === value) return;
      const result = translate(value);
      if (result === null) return;
      written.set(element, { ...seen, [name]: result });
      if (result !== value) element.setAttribute(name, result);
    });
  }

  function translateTree(node) {
    if (node.nodeType === Node.TEXT_NODE) {
      translateText(node);
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    translateAttributes(node);
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    while (walker.nextNode()) {
      const item = walker.currentNode;
      if (item.nodeType === Node.TEXT_NODE) translateText(item);
      else translateAttributes(item);
    }
  }

  function addLegalNotice() {
    if (!/^\/(gizlilik|kosullar)\.html$/.test(window.location.pathname)) return;
    const title = document.querySelector("main h1");
    if (!title) return;
    const notice = document.createElement("p");
    notice.textContent = "Bu yasal metin yalnızca Türkçe olarak yayımlanır.";
    title.after(notice);
    document.querySelector(".lg-text")?.setAttribute("dir", "ltr");
  }

  function start() {
    addLegalNotice();
    translateTree(root);
    new MutationObserver((records) => {
      records.forEach((record) => {
        if (record.type === "characterData") translateText(record.target);
        else if (record.type === "attributes") translateAttributes(record.target);
        else record.addedNodes.forEach(translateTree);
      });
    }).observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRIBUTES });
  }

  // Sözlük gelene kadar sayfa gizlenir ki önce Türkçe metin görünüp sonra değişmesin
  root.classList.add("is-translating");
  const reveal = () => root.classList.remove("is-translating");
  window.setTimeout(reveal, MAX_WAIT_MS);
  fetch(`/i18n/${lang}.json?v=${VERSION}`)
    .then((res) => {
      if (!res.ok) throw new Error(String(res.status));
      return res.json();
    })
    .then((data) => {
      load(data);
      whenReady(() => {
        addPicker();
        start();
        reveal();
        window.dispatchEvent(new CustomEvent("kokunu:language"));
      });
    })
    .catch(() => {
      // Sözlük alınamazsa sayfa Türkçe kalır
      root.lang = "tr";
      root.dir = "ltr";
      api.locale = LOCALES.tr;
      whenReady(addPicker);
      reveal();
    });
})();
