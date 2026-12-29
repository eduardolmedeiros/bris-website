/* Language choice, as on the Gattu and viewo websites: ?lang= first, then the system languages, then English. */
const supportedLanguages = ['en','pt-BR','es','fr','de','nl'];
const english = new Map([...document.querySelectorAll('[data-i18n]')].map(el => [el.dataset.i18n, el.innerHTML]));
const englishAlt = new Map([...document.querySelectorAll('[data-i18n-alt]')].map(el => [el.dataset.i18nAlt, el.alt]));
const languagePicker = document.querySelector('#language-picker');
let language = 'en';

function normalizeLanguage(value) {
  if (!value) return null;
  const base = value.toLowerCase().split('-')[0];
  const code = base === 'pt' ? 'pt-BR' : base;
  return supportedLanguages.includes(code) ? code : null;
}

function preferredLanguage() {
  const requested = new URLSearchParams(location.search).get('lang');
  if (requested !== null) return normalizeLanguage(requested) || 'en';
  for (const candidate of navigator.languages || [navigator.language]) {
    const code = normalizeLanguage(candidate);
    if (code) return code;
  }
  return 'en';
}

const t = key => translations[language]?.[key] ?? translations.en[key] ?? english.get(key) ?? '';

function setLanguage(next) {
  language = normalizeLanguage(next) || 'en';
  const dictionary = translations[language];
  document.documentElement.lang = language;
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.dataset.i18n;
    el.innerHTML = dictionary[key] ?? english.get(key) ?? translations.en[key] ?? '';
  });
  document.querySelectorAll('[data-i18n-alt]').forEach(el => { el.alt = dictionary[el.dataset.i18nAlt] ?? englishAlt.get(el.dataset.i18nAlt); });
  document.querySelectorAll('[data-i18n-aria]').forEach(el => { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
  languagePicker.value = language;
  languagePicker.disabled = false;
  document.querySelectorAll('a[href]').forEach(link => {
    const url = new URL(link.href);
    // Leave links to a part of this page alone, so they scroll instead of reloading.
    if (url.origin === location.origin && !(url.hash && url.pathname === location.pathname)) {
      url.searchParams.set('lang', language);
      link.href = url.href;
    }
  });
  const page = document.body.dataset.page || 'home';
  document.title = page === 'home' ? t('pageTitle') : `${t(page + 'PageTitle')} · bris`;
  const description = t(page + 'Description');
  document.querySelector('meta[name="description"]')?.setAttribute('content', description);
  document.querySelector('meta[property="og:title"]')?.setAttribute('content', document.title);
  document.querySelector('meta[property="og:description"]')?.setAttribute('content', description);
  updateSound();
  updateThemeLabel();
}

languagePicker.addEventListener('change', () => {
  const url = new URL(location.href);
  url.searchParams.set('lang', languagePicker.value);
  history.replaceState(null, '', url);
  setLanguage(languagePicker.value);
});
window.addEventListener('popstate', () => setLanguage(preferredLanguage()));

/* The wind */
const sound = document.querySelector('audio');
const soundButtons = [...document.querySelectorAll('button.sound')];
let soundFailed = false;
function updateSound() {
  if (!sound) return;
  soundButtons.forEach(button => {
    button.setAttribute('aria-pressed', String(!sound.paused));
    button.querySelector('span').textContent = soundFailed ? t('tryAgain') : sound.paused ? t('hear') : t('pause');
  });
}
if (sound) {
  soundButtons.forEach(button => {
    button.hidden = false;
    button.addEventListener('click', async () => {
      if (!sound.paused) return sound.pause();
      try { soundFailed = false; await sound.play(); }
      catch { soundFailed = true; updateSound(); }
    });
  });
  sound.addEventListener('playing', updateSound);
  sound.addEventListener('pause', updateSound);
}


/* The theme button. The choice is kept in this browser only; without one, the system setting is followed. */
const themeButton = document.querySelector('.theme-toggle');
const systemDark = matchMedia('(prefers-color-scheme: dark)');
function savedTheme() { try { return localStorage.getItem('bris-theme'); } catch { return null; } }
function updateThemeLabel() {
  document.querySelector('.theme-toggle')?.setAttribute('aria-label', t(document.documentElement.dataset.theme === 'dark' ? 'themeToLight' : 'themeToDark'));
}
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  updateThemeLabel();
}
if (themeButton) {
  themeButton.hidden = false;
  themeButton.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('bris-theme', next); } catch {}
    applyTheme(next);
  });
  systemDark.addEventListener('change', event => { if (!savedTheme()) applyTheme(event.matches ? 'dark' : 'light'); });
  applyTheme(document.documentElement.dataset.theme || (systemDark.matches ? 'dark' : 'light'));
}

setLanguage(preferredLanguage());
