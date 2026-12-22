/* =========================================================
   EASTER EGGS — data/game.json → "easterEggs".
   Each egg is a place on a page (CSS selector "at"): stand on it / touch it
   and press E. "page" (+ "pageId") limits it to one page: "project" + "the-wizards"
   = only on project.html?id=the-wizards; without "page" it works wherever "at" exists. The first time it is "found" (saved in localStorage
   "maipa-secrets") and everything with "unlock": "<egg id>" becomes
   available: characters (C) and car parts in the garage (free).
   action "car-game" also starts the secret car game (every time),
   action "dance" makes the character dance (dance.js; E again stops it).
   Instead of "at" an egg can have "buy": "<car part id>" — it is found by
   buying that part in the garage (e.g. the pink car → Zuzia Bubu).
   ========================================================= */
import { fill, overlaps } from './util.js';
import { isEggFound, markEggFound } from '../core/levels.js';

export function installEggs(G) {
  const { player } = G;
  G.eggs = () => (G.cfg.easterEggs || []).filter((e) => e && !e.hidden && (e.at || e.buy));   // all of them (counter, car)
  const [pageType, pageId] = String(G.pageKey).split(':');
  const onThisPage = (e) => e.at && (!e.page || (e.page === pageType && (!e.pageId || e.pageId === pageId)));
  G.pageEggs = () => G.eggs().filter(onThisPage);   // the ones placed on this page
  G.eggFound = (id) => isEggFound(id);
  G.eggCount = () => {
    const list = G.eggs();
    return { found: list.filter((e) => isEggFound(e.id)).length, total: list.length };
  };
  /** for characters / car parts: locked until their easter egg is found */
  G.isUnlockedBy = (item) => !item?.unlock || isEggFound(item.unlock);
  /** where to look for a locked character / car part: its egg's "clue" (or the general hint) */
  G.clueFor = (item) => G.tr((G.cfg.easterEggs || []).find((e) => e.id === item?.unlock)?.clue) || G.T().lockedCharHint;

  /** the egg the player is standing on / touching right now */
  G.eggHere = () => {
    if (G.mode !== 'free') return null;
    const p = player;
    for (const egg of G.pageEggs()) {
      if (egg.action === 'car-game' && !G.carReady()) continue;
      for (const node of document.querySelectorAll(egg.at)) {
        const r = G.rectOf(node);
        if (!r) continue;
        const standing = p.ground && (p.ground === node || node.contains?.(p.ground));
        if (standing || overlaps(p, r)) return { egg, el: node };
      }
    }
    return null;
  };

  /** an egg not found yet within `radius` px of the player — for the "you can hear … nearby" hint */
  G.eggNear = (radius = 320) => {
    if (G.mode !== 'free') return null;
    const cx = player.x + player.w / 2, cy = player.y + player.h / 2;
    let best = null, bestD = radius;
    for (const egg of G.pageEggs()) {
      if (G.eggFound(egg.id) || !egg.nearby || (egg.action === 'car-game' && !G.carReady())) continue;
      for (const node of document.querySelectorAll(egg.at)) {
        const r = G.rectOf(node);
        if (!r) continue;
        const d = Math.hypot(Math.max(r.x - cx, 0, cx - r.x - r.w), Math.max(r.y - cy, 0, cy - r.y - r.h));
        if (d < bestD) { bestD = d; best = egg; }
      }
    }
    return best;
  };

  /** eggs found by buying a car part ("buy"): after a purchase and when the game starts (bought before the egg existed) */
  G.checkBuyEggs = () => {
    const { owned } = G.progress();
    for (const egg of G.eggs()) {
      if (egg.buy && !G.eggFound(egg.id) && owned.some((id) => id.split(':')[1] === egg.buy)) celebrate(egg, markEggFound(egg.id));
    }
  };

  function celebrate(egg, first) {
    if (!first) return;
    const tx = G.T(), c = G.eggCount();
    const name = G.tr(egg.name) || egg.id;
    if (egg.action !== 'car-game') G.showToast([fill(tx.eggFound, { count: c.found, total: c.total, name }), G.tr(egg.message)].filter(Boolean).join('  '), 7);
    for (let i = 0; i < 5; i++) setTimeout(() => { G.burst(player.x + player.w / 2, player.y, 14, ['#ffd34d', '#d11717', '#ffffff', '#2f9e44'][i % 4]); G.blip(660 + i * 120, 0.08); }, i * 120);
    player.emote = 2.5;
    G.onEggFound?.(egg);
    G.updateHud(true);
  }

  /** E on an egg */
  G.useEgg = (egg) => {
    const tx = G.T();
    const first = markEggFound(egg.id);
    celebrate(egg, first);
    if (egg.action === 'car-game') { G.startCarGame({ first }); return; }
    if (egg.action === 'dance') { if (player.dance && !first) G.stopDance(); else G.startDance(); return; }
    if (!first) {
      const c = G.eggCount();
      player.emote = 1.6; G.blip(880, 0.05);
      G.showToast(fill(tx.eggAgain, { count: c.found, total: c.total }), 2.5);
    }
  };
}
