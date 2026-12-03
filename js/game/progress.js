/* =========================================================
   Progress saved in localStorage ("maipa-progress"):
     done:   { "<levelKey>": true }   completed challenges
     wallet: coins to spend in the garage
     owned:  ["body:midnight", "wheels:sport", "upgrade:shield", …]
     equip:  { body: "classic", wheels: "standard" }

   Levels: home page = hub, then every project page in the order of the
   cards. A level is unlocked when the previous one is done. Locks only
   exist while the play mode is on — normal visitors can browse everything.
   In the play mode a locked project is hidden (cards, 3D tiles, related
   cards); a "locked" card says which challenge opens the next one, and a
   project that just got unlocked pops in when it comes into view.
   ========================================================= */
import { store, fill } from './util.js';
import { PROGRESS_KEY, readProgress, isPortfolioComplete } from '../core/levels.js';

export function installProgress(G) {
  G.progress = readProgress;
  G.saveProgress = (p) => store.set(PROGRESS_KEY, p);
  G.isPortfolioComplete = () => isPortfolioComplete();

  G.levels = () => (G.opts.levels ? G.opts.levels() : [{ key: 'home', coins: 0 }]);
  G.levelIndex = (key) => G.levels().findIndex((l) => l.key === key);
  G.isLevel = (key = G.pageKey) => G.levelIndex(key) >= 0;
  G.isUnlocked = (key) => {
    const i = G.levelIndex(key);
    return i <= 0 || !!G.progress().done[G.levels()[i - 1].key];
  };
  G.previousLevel = (key) => G.levels()[G.levelIndex(key) - 1];
  G.totalCoins = () => G.levels().reduce((a, l) => a + (l.coins || 0), 0);

  /* ---------- locks on cards / links ---------- */
  G.projectKeyFromHref = (href) => {
    try {
      const u = new URL(href, location.href);
      if (!/project\.html$/.test(u.pathname)) return null;
      const id = u.searchParams.get('id');
      return id ? `project:${id}` : null;
    } catch { return null; }
  };
  const wasHidden = new WeakSet();   // cards hidden earlier in this visit → pop in once unlocked
  const appear = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add('game-appear');
    appear.unobserve(e.target);
    G.blip(784, 0.08, 'square', 2);
  }), { threshold: 0.4 });
  G.clearLocks = () => {
    document.querySelectorAll('.game-locked, .game-done').forEach((n) => n.classList.remove('game-locked', 'game-done'));
    document.querySelectorAll('.game-lock-card, .game-lock-note').forEach((n) => n.remove());
    document.querySelectorAll('.filter-chip[data-all]').forEach((b) => {   // the filters count everything again
      b.hidden = false; b.querySelector('.count').textContent = b.dataset.all; delete b.dataset.all;
    });
  };
  /** play mode: the filters count only the projects you can see; empty ones disappear */
  const recountFilters = () => {
    const cards = [...document.querySelectorAll('.projects-grid .project-card')].filter((c) => !c.classList.contains('game-locked'));
    let activeGone = false;
    document.querySelectorAll('.filter-chip').forEach((b) => {
      const f = b.dataset.filter, count = b.querySelector('.count');
      if (!count) return;
      const n = cards.filter((c) => f === '*' || c.dataset.category === f || (f === '@playstore' && c.dataset.play === '1')).length;
      b.dataset.all ??= count.textContent;
      count.textContent = n;
      b.hidden = !n && f !== '*';
      if (b.hidden && b.getAttribute('aria-pressed') === 'true') activeGone = true;
    });
    if (activeGone) document.querySelector('.filter-chip[data-filter="*"]')?.click();
  };
  G.applyLocks = () => {
    G.clearLocks();
    if (!G.active) return;
    const tx = G.T();
    const { done } = G.progress();
    const groups = new Map();   // grid → its first locked level (for the "locked" card)
    document.querySelectorAll('.project-card[data-id], .model-tile[data-id], .pp-related-card[data-pid]').forEach((n) => {
      const key = `project:${n.dataset.id || n.dataset.pid}`;
      if (!G.isLevel(key)) return;
      const locked = !G.isUnlocked(key);
      n.classList.toggle('game-locked', locked);
      n.classList.toggle('game-done', !!done[key]);
      if (locked && n.matches('.pp-related-card')) {   // related projects stay, with a note what unlocks them
        n.insertAdjacentHTML('beforeend', `<span class="game-lock-note">${G.keysHTML(fill(tx.relatedLocked, { level: G.previousLevel(key)?.title || '' }))}</span>`);
      } else if (locked) {
        wasHidden.add(n);
        const grid = n.parentElement;
        if (!groups.has(grid) || G.levelIndex(key) < G.levelIndex(groups.get(grid))) groups.set(grid, key);
      } else if (wasHidden.has(n)) {
        wasHidden.delete(n);
        appear.observe(n);
      }
    });
    // one "locked" card per grid: which challenge unlocks the next project
    groups.forEach((key, grid) => {
      const prev = G.previousLevel(key);
      const here = prev?.key === G.pageKey;
      const card = document.createElement('div');
      card.className = 'game-lock-card';
      card.innerHTML = `<strong>${G.keysHTML(tx.sectionLocked)}</strong><span>${G.keysHTML(here ? tx.unlockHere : fill(tx.unlockAt, { level: prev?.title || '' }))}</span>`;
      grid.appendChild(card);
    });
    recountFilters();
  };

  /** true (and a message) when leaving the page is not allowed right now */
  G.navigationBlocked = (key) => {
    const tx = G.T();
    if (G.mode === 'challenge') { G.showToast(tx.challengeBlock, 3); G.errorSound(); return true; }
    if (key && G.isLevel(key) && !G.isUnlocked(key)) {
      G.showToast(fill(tx.locked, { level: G.previousLevel(key)?.title || '' }), 3.5); G.errorSound();
      return true;
    }
    return false;
  };

  // mouse clicks on links follow the same rules as E while the play mode is on
  document.addEventListener('click', (e) => {
    if (!G.active) return;
    const a = e.target.closest('a[href]');
    if (!a || a.target === '_blank' || a.hasAttribute('download') || a.dataset.video) return;
    const u = new URL(a.href, location.href);
    if (u.origin !== location.origin || (u.pathname === location.pathname && u.search === location.search)) return;
    if (G.navigationBlocked(G.projectKeyFromHref(a.href))) { e.preventDefault(); e.stopPropagation(); }
  }, true);
}
