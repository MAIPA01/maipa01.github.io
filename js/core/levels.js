/* =========================================================
   Project page layouts + game levels (hub → project pages) + progress helpers.
   ========================================================= */
import { t, tr } from './i18n.js';
import { visible, projectUrl } from './dom.js';
import { store } from './storage.js';
import { site } from './site.js';
import { parseVideo } from './media.js';
import { homeProjectOrder } from './content.js';

/* =========================================================
   Game levels: hub (home) → every project page, in home-page order.
   Coins per level are computed from the data with the same rules as the play mode
   (data/game.json → coinsOn): HUD totals, maipa.completeAll().
   ========================================================= */
export const PROJECT_LAYOUTS = {
  game:    ['play', 'videos', 'gallery', 'about', 'sections', 'model'],
  model:   ['model', 'gallery', 'about', 'sections', 'videos'],
  library: ['about', 'sections', 'videos', 'gallery', 'play'],
  engine:  ['about', 'videos', 'sections', 'gallery', 'play'],
  app:     ['about', 'videos', 'gallery', 'sections', 'play'],
  default: ['play', 'model', 'about', 'videos', 'gallery', 'sections'],
};
export function projectVideos(p) {
  const seen = new Set(), list = [];
  const add = (url, title, cover) => {
    const v = parseVideo(url);
    if (!v || seen.has(v.site + v.id)) return;
    seen.add(v.site + v.id);
    list.push({ ...v, title: title || t('video.trailer'), cover: cover || '' });
  };
  (p.videos || []).filter(visible).forEach((v) => add(v.url, tr(v.title), v.cover));
  (p.links || []).filter(visible).forEach((l) => add(l.url, tr(l.label), l.cover));
  return list;
}
/** gallery entries that have something to show */
export const galleryItems = (p) => (p.gallery || []).filter((g) => visible(g) && (g.src || (g.variants || []).length));
export function projectBlocks(p) {
  const layout = p.layout || PROJECT_LAYOUTS[p.category] || PROJECT_LAYOUTS.default;
  const has = {
    about: !!(p.description || p.summary),
    sections: (p.sections || []).filter(visible).length,
    play: !!p.webBuild?.url,
    videos: projectVideos(p).length > 0,
    gallery: galleryItems(p).length > 0,
    model: !!(p.model && ((p.model.variants || []).length || p.model.src)),
  };
  return layout.flatMap((b) => (b === 'sections' ? Array(has.sections).fill('sections') : has[b] ? [b] : []));
}
export function levelList(data = site.data) {
  const { grid, models } = homeProjectOrder(data);
  const chars = (data.characters?.characters || []).filter((c) => visible(c) && (c.images || []).length).length;
  const skills = (data.profile.skills || []).filter(visible).length;
  const timeline = ['education', 'work'].reduce((a, k) => a + (data.timeline?.[k] || []).filter(visible).length, 0);
  const hobbies = (data.profile.hobbies || []).filter(visible).length;
  // no coins on the project cards / 3D tiles: in the play mode they stay hidden until their level opens
  const levels = [{ key: 'home', title: t('game.homeLevel'), url: 'index.html', coins: chars + skills + timeline + hobbies }];
  [...grid, ...models].forEach((p) => {
    levels.push({ key: `project:${p.id}`, id: p.id, title: tr(p.title), url: projectUrl(p.id), coins: projectBlocks(p).length + galleryItems(p).length });
  });
  return levels;
}

/* ---------- Progress of the play mode (localStorage "maipa-progress") ---------- */
export const PROGRESS_KEY = 'maipa-progress';
export const readProgress = () => ({ done: {}, wallet: 0, owned: [], equip: {}, ...(store.get(PROGRESS_KEY, {}) || {}) });

/** true when the challenge of every level (hub + all project pages) is done. */
export function isPortfolioComplete(data = site.data) {
  if (!data) return false;
  const done = readProgress().done;
  const levels = levelList(data);
  return levels.length > 0 && levels.every((l) => done[l.key]);
}

/* ---------- Easter eggs (data/game.json → easterEggs, found ones in localStorage "maipa-secrets") ---------- */
export const SECRETS_KEY = 'maipa-secrets';
export const eggList = (data = site.data) => (data?.game?.easterEggs || []).filter((e) => visible(e) && (e.at || e.buy));  // no place / purchase yet = not counted
export const foundEggs = () => store.get(SECRETS_KEY, {}) || {};
export const isEggFound = (id) => !!foundEggs()[id];
/** marks an easter egg as found; returns true the first time */
export function markEggFound(id) {
  const s = foundEggs();
  if (s[id]) return false;
  s[id] = true;
  store.set(SECRETS_KEY, s);
  document.dispatchEvent(new CustomEvent('portfolio:egg', { detail: id }));
  return true;
}
/** { found, total } — only eggs that still exist in game.json count */
export function eggCount(data = site.data) {
  const list = eggList(data), found = foundEggs();
  return { found: list.filter((e) => found[e.id]).length, total: list.length };
}

/**
 * Helpers for testing in the browser console (F12):
 *   maipa.completeAll()   – mark every level as done (+ the coins) → finale page unlocked
 *   maipa.resetProgress() – forget levels, coins and purchases
 *   maipa.findAllEggs()   – mark every easter egg as found
 *   maipa.resetAll()      – progress + easter eggs + records: like a first visit
 */
export function installDevTools() {
  window.maipa = {
    completeAll() {
      const p = readProgress();
      levelList().forEach((l) => { if (!p.done[l.key]) { p.done[l.key] = true; p.wallet += l.coins || 0; } });
      store.set(PROGRESS_KEY, p);
      return 'All levels completed — open finale.html';
    },
    resetProgress() { store.remove(PROGRESS_KEY); return 'Progress cleared'; },
    findAllEggs() { eggList().forEach((e) => markEggFound(e.id)); return `Easter eggs: ${eggCount().found}/${eggCount().total}`; },
    resetAll() {
      Object.keys(localStorage).filter((k) => k.startsWith('maipa-') && !['maipa-theme', 'maipa-lang'].includes(k)).forEach((k) => localStorage.removeItem(k));
      return 'Everything cleared (theme and language kept)';
    },
    progress: readProgress,
    eggs: () => ({ ...eggCount(), found: foundEggs() }),
  };
}
