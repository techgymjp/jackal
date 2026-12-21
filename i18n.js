'use strict';
// 表示言語。文言は lang/<言語>.js にあり、window.I18N_DICT に登録される
// 端末の言語に合う言語を自動で選ぶ(合うものがなければ英語)。タイトル画面で切り替えも可能
window.I18N = (() => {
  const dict = window.I18N_DICT || {};
  // 切り替えメニューに出す順番と表示名
  const LANGS = [
    ['ja', '日本語'], ['en', 'English'], ['es', 'Español'], ['pt', 'Português'],
    ['de', 'Deutsch'], ['fr', 'Français'], ['it', 'Italiano'], ['ko', '한국어'],
    ['zh-TW', '繁體中文'], ['id', 'Bahasa Indonesia'], ['ru', 'Русский'], ['vi', 'Tiếng Việt'],
    ['tr', 'Türkçe'], ['th', 'ไทย'], ['ar', 'العربية'],
  ].filter(([c]) => dict[c]);
  const RTL = ['ar'];

  // 端末の言語(例: pt-BR, zh-Hant-TW, in-ID)をこのゲームの言語に合わせる
  function match(tag) {
    const t = String(tag || '').toLowerCase();
    const base = t.split(/[-_]/)[0];
    if (base === 'zh') return 'zh-TW';
    if (base === 'in') return dict.id ? 'id' : null;
    if (base === 'nb' || base === 'no') return null;
    return dict[base] ? base : null;
  }

  const STORE_KEY = 'jackal.lang';
  let saved = null;
  try { saved = localStorage.getItem(STORE_KEY); } catch (e) { /* 保存不可 */ }
  const prefs = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language];
  let lang = dict[saved] ? saved : (prefs.map(match).find(Boolean) || 'en');
  const listeners = [];

  // t('hud.play', { n: 3, t: 20 }) → '第 3 プレー / 20'
  function t(key, vars) {
    let s = dict[lang][key];
    if (s === undefined) s = dict.en[key];
    if (s === undefined) s = dict.ja[key];
    if (s === undefined) return key;
    return vars ? s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? vars[k] : m)) : s;
  }

  // data-i18n(文字)/ data-i18n-href(リンク先)の付いた要素を書き換える
  function apply() {
    const root = document.documentElement;
    root.lang = lang;
    root.dir = RTL.includes(lang) ? 'rtl' : 'ltr';
    document.title = t('doc.title');
    document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
    document.querySelectorAll('[data-i18n-href]').forEach((el) => { el.href = t(el.dataset.i18nHref); });
    const pick = document.getElementById('langPick');
    if (pick) {
      if (!pick.options.length) {
        for (const [c, name] of LANGS) pick.add(new Option(name, c));
      }
      pick.value = lang;
    }
  }

  function setLang(l) {
    if (!dict[l] || l === lang) return;
    lang = l;
    try { localStorage.setItem(STORE_KEY, l); } catch (e) { /* 保存不可 */ }
    apply();
    listeners.forEach((f) => f(l));
  }

  return {
    t, apply, setLang,
    get lang() { return lang; },
    get rtl() { return RTL.includes(lang); },
    onChange(f) { listeners.push(f); },
  };
})();
