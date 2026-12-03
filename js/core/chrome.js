/* =========================================================
   Page "chrome": header with navigation, theme switch (day/night),
   language switch, footer, scroll-reveal animation.
   ========================================================= */
import { icon } from './icons.js';
import { t, languages, currentLanguage, setLanguage } from './i18n.js';
import { $, $$, esc, txt, visible, newTab } from './dom.js';
import { store } from './storage.js';
import { site } from './site.js';
import { isPortfolioComplete } from './levels.js';

/* ---------- Header & footer (same markup on every page) ---------- */
export function renderChrome(page) {
  const home = page === 'home' ? '' : 'index.html';
  const header = document.createElement('header');
  header.className = 'site-nav';
  header.innerHTML = `
    <a href="${home}#home" class="logo" data-bind="brand">MAIPA</a>
    <button class="nav-toggle" type="button" aria-expanded="false" data-i18n-attr="aria-label:nav.menu" aria-label="Menu"><span></span></button>
    <nav class="nav-links" aria-label="Main">
      <a href="${home}#about" data-i18n="nav.about">About</a>
      <a href="${home}#toolbox" data-i18n="nav.toolbox">Toolbox</a>
      <a href="${home}#journey" data-i18n="nav.journey">Journey</a>
      <a href="${home}#projects" data-i18n="nav.projects">Projects</a>
      <a href="${home}#models" data-i18n="nav.models">3D</a>
      <a href="${home}#characters" data-i18n="nav.characters">Characters</a>
      <a href="${home}#beyond" data-i18n="nav.beyond">Beyond</a>
      <a href="${home}#contact" data-i18n="nav.contact">Contact</a>
      <div class="nav-tools">
        <button class="theme-toggle" type="button" data-i18n-attr="aria-label:nav.theme; title:nav.theme" aria-label="Theme">
          <span class="theme-icon theme-icon-sun">${icon('sun')}</span><span class="theme-icon theme-icon-moon">${icon('moon')}</span>
        </button>
        <div class="lang-switch" hidden>
          <button class="lang-current" type="button" aria-haspopup="true" aria-expanded="false" data-i18n-attr="aria-label:nav.language; title:nav.language"></button>
          <ul class="lang-menu" hidden></ul>
        </div>
        <button class="btn-pixel play-toggle" type="button" data-i18n-attr="title:nav.playTitle" title="Play this page (P)">
          <span class="mini-sprite" aria-hidden="true"></span><span class="play-label" data-i18n="nav.play">Play</span><span class="play-label-stop" data-i18n="nav.playStop">Leave</span><kbd class="key-hint" aria-hidden="true">P</kbd>
        </button>
      </div>
    </nav>`;
  document.body.prepend(header);
  const skip = document.createElement('a');
  skip.className = 'skip-link'; skip.href = '#main'; skip.dataset.i18n = 'nav.skip'; skip.textContent = 'Skip to content';
  document.body.prepend(skip);

  const footer = document.createElement('footer');
  footer.className = 'site-footer';
  footer.innerHTML = `
    <div class="footer-socials"></div>
    <p class="footer-note" data-i18n="footer.note"></p>
    <p class="footer-copy">&copy; <span class="year"></span> <span data-i18n="footer.madeBy">Made by</span> <span data-bind="name">Patryk Antosik</span></p>
    <p class="footer-rights"></p>`;
  document.body.append(footer);

  document.body.insertAdjacentHTML('beforeend', `
    <div class="load-error" hidden>
      Couldn't load the data files. If you opened the page straight from disk, run <code>python -m http.server</code> and open <code>http://localhost:8000</code>.<br>
      Nie udało się wczytać danych. Jeśli otworzyłeś stronę z dysku, uruchom <code>python -m http.server</code> i wejdź na <code>http://localhost:8000</code>.
    </div>`);
}

export function renderFooter(cfg) {
  const list = (cfg.socials || []).filter((s) => visible(s) && s.url);
  $('.footer-socials').innerHTML = list.map((s) =>
    `<a href="${esc(s.url)}" ${newTab(s.url)} aria-label="${txt(s.label)}" title="${txt(s.label)}">${icon(s.icon)}</a>`).join('');
  // after finishing every level of the play mode, the finale page stays reachable from the footer
  const note = $('.footer-note');
  $('.footer-finale')?.remove();
  if (isPortfolioComplete()) note.insertAdjacentHTML('afterend', `<p class="footer-finale"><a class="btn-pixel" href="finale.html">${icon('trophy')}${esc(t('finale.link'))}</a></p>`);
  // copyright (data/profile.json → copyright)
  const c = site.data?.profile?.copyright;
  if (c) {
    const year = new Date().getFullYear();
    $('.footer-copy .year').textContent = c.since && c.since < year ? `${c.since}–${year}` : year;
    $('.footer-rights').innerHTML = c.notice ? txt(c.notice) : '';
  }
}

/* =========================================================
   Theme (day / night)
   ========================================================= */
const THEME_KEY = 'maipa-theme';
function systemTheme() { return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; }
export function currentTheme() { return document.documentElement.dataset.theme || 'light'; }
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="color-scheme"]')?.setAttribute('content', theme === 'dark' ? 'dark' : 'light');
  updateThemeButton();
  document.dispatchEvent(new CustomEvent('portfolio:theme', { detail: theme }));
}
export function initTheme() {
  applyTheme(store.get(THEME_KEY) || systemTheme());
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (!store.get(THEME_KEY)) applyTheme(systemTheme()); });
  $('.theme-toggle').addEventListener('click', () => {
    const next = currentTheme() === 'dark' ? 'light' : 'dark';
    store.set(THEME_KEY, next);
    applyTheme(next);
  });
}
export function updateThemeButton() {
  const b = $('.theme-toggle');
  if (!b) return;
  const dark = currentTheme() === 'dark';
  b.setAttribute('aria-pressed', String(dark));
  b.title = dark ? t('theme.day', 'Day mode') : t('theme.night', 'Night mode');
}

/* =========================================================
   Navigation + language switch
   ========================================================= */
export function initNav() {
  const nav = $('.site-nav');
  const onScroll = () => nav.classList.toggle('scrolled', scrollY > 40 || site.page !== 'home');
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  const toggle = $('.nav-toggle');
  const setOpen = (open) => {
    document.body.classList.toggle('nav-open', open);
    toggle.setAttribute('aria-expanded', String(open));
  };
  toggle.addEventListener('click', () => setOpen(!document.body.classList.contains('nav-open')));
  $$('.nav-links a').forEach((a) => a.addEventListener('click', () => setOpen(false)));
  addEventListener('keydown', (e) => { if (e.key === 'Escape') setOpen(false); });

  // the links in one row → tighter (nav-dense) → burger (nav-compact), whichever fits first
  // (any width, any language, any number of links)
  const root = document.documentElement, logo = $('.logo', nav), bar = $('.nav-links', nav);
  const overflows = () => nav.scrollWidth > nav.clientWidth + 1 || logo.getBoundingClientRect().right + 24 > bar.getBoundingClientRect().left;
  const fit = () => {
    root.classList.remove('nav-compact', 'nav-dense'); root.classList.add('nav-measure');
    let level = '';
    if (overflows()) { root.classList.add('nav-dense'); level = overflows() ? 'nav-compact' : 'nav-dense'; }
    const was = root.classList.contains('nav-compact');
    root.classList.remove('nav-measure', 'nav-dense');
    if (level) root.classList.add(level);
    if (was !== (level === 'nav-compact')) {   // switching: no fade (the row of links would flash while fading out)
      root.classList.add('nav-switching');
      requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('nav-switching')));
    }
    if (level !== 'nav-compact') setOpen(false);
  };
  fit();
  addEventListener('resize', fit);
  document.fonts?.ready.then(fit);
  const ro = new ResizeObserver(() => requestAnimationFrame(fit));   // texts change with the language
  $$('.nav-links > a, .nav-tools, .logo').forEach((n) => ro.observe(n));

  if (site.page !== 'home') return;
  // highlight the section you are in: the last one whose top has passed the middle of the screen.
  // The sections come from the nav links themselves, so a new link needs no second list here.
  const links = $$('.nav-links a[href^="#"]').map((a) => [a, document.getElementById(a.hash.slice(1))]).filter(([, s]) => s);
  let queued = false;
  const update = () => {
    queued = false;
    const shown = links.filter(([a, s]) => !s.hidden && !a.hidden);
    const atBottom = scrollY > 0 && innerHeight + scrollY >= document.documentElement.scrollHeight - 2;  // short last section
    const current = atBottom ? shown.at(-1) : shown.filter(([, s]) => s.getBoundingClientRect().top <= innerHeight * 0.5).at(-1);
    links.forEach(([a]) => a.classList.toggle('active', a === current?.[0]));
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  new ResizeObserver(queue).observe(document.body);  // sections appear / grow after the data is rendered
}

export function initLanguageSwitch() {
  const langs = languages();
  const wrap = $('.lang-switch');
  if (langs.length < 2) { wrap.hidden = true; return; }
  wrap.hidden = false;
  const btn = $('.lang-current', wrap);
  const menu = $('.lang-menu', wrap);
  menu.innerHTML = langs.map((l) =>
    `<li><button type="button" data-lang="${esc(l.code)}" lang="${esc(l.code)}"><span class="lang-code">${esc(l.short || l.code.toUpperCase())}</span>${esc(l.label)}</button></li>`).join('');
  const close = () => { menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); };
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = menu.hidden;
    menu.hidden = !open; btn.setAttribute('aria-expanded', String(open));
  });
  menu.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-lang]');
    if (!b) return;
    close();
    document.body.classList.remove('nav-open');
    await setLanguage(b.dataset.lang);
  });
  document.addEventListener('click', (e) => { if (!wrap.contains(e.target)) close(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
}
export function updateLanguageSwitch() {
  const cur = languages().find((l) => l.code === currentLanguage());
  const btn = $('.lang-current');
  if (cur && btn) btn.textContent = cur.short || cur.code.toUpperCase();
  $$('.lang-menu [data-lang]').forEach((b) => b.setAttribute('aria-current', String(b.dataset.lang === currentLanguage())));
}

export function initReveal() {
  const els = $$('.reveal:not(.visible)');
  if (!('IntersectionObserver' in window)) { els.forEach((e) => e.classList.add('visible')); return; }
  site.revealIO ??= new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('visible'); site.revealIO.unobserve(e.target); }
  }), { rootMargin: '0px 0px -8% 0px' });
  els.forEach((e) => site.revealIO.observe(e));
}

