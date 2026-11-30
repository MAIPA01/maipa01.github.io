/* =========================================================
   EASTER EGGS — data/game.json → "easterEggs".
   Each egg is a place on a page (CSS selector "at"): stand on it / touch it
   and press E. The first time it is "found" (saved in localStorage
   "maipa-secrets") and everything with "unlock": "<egg id>" becomes
   available: characters (C) and car parts in the garage (free).
   action "car-game" also starts the secret car game (every time).
   ========================================================= */
import { fill } from './util.js';
import { isEggFound, markEggFound } from '../core/levels.js';

export function installEggs(G) {
  const { player } = G;
  G.eggs = () => (G.cfg.easterEggs || []).filter((e) => e && !e.hidden && e.at);
  G.eggFound = (id) => isEggFound(id);
  G.eggCount = () => {
    const list = G.eggs();
    return { found: list.filter((e) => isEggFound(e.id)).length, total: list.length };
  };
  G.eggById = (id) => G.eggs().find((e) => e.id === id);
  /** for characters / car parts: locked until their easter egg is found */
  G.isUnlockedBy = (item) => !item?.unlock || isEggFound(item.unlock);

  /** the egg the player is standing on / touching right now */
  G.eggHere = () => {
    if (G.mode !== 'free') return null;
    const p = player;
    for (const egg of G.eggs()) {
      if (egg.action === 'car-game' && !G.carReady()) continue;
      for (const node of document.querySelectorAll(egg.at)) {
        const r = G.rectOf(node);
        if (!r) continue;
        const standing = p.ground && (p.ground === node || node.contains?.(p.ground));
        const touching = p.x + p.w > r.x && p.x < r.x + r.w && p.y + p.h > r.y && p.y < r.y + r.h;
        if (standing || touching) return { egg, el: node };
      }
    }
    return null;
  };

  /** E on an egg */
  G.useEgg = (egg) => {
    const tx = G.T();
    const first = markEggFound(egg.id);
    if (first) {
      const c = G.eggCount();
      const name = G.tr(egg.name) || egg.id;
      if (egg.action !== 'car-game') G.showToast([fill(tx.eggFound, { count: c.found, total: c.total, name }), G.tr(egg.message)].filter(Boolean).join('  '), 7);
      for (let i = 0; i < 5; i++) setTimeout(() => { G.burst(player.x + player.w / 2, player.y, 14, ['#ffd34d', '#d11717', '#ffffff', '#2f9e44'][i % 4]); G.blip(660 + i * 120, 0.08); }, i * 120);
      player.emote = 2.5;
      G.onEggFound?.(egg);
      G.updateHud(true);
    }
    if (egg.action === 'car-game') { G.startCarGame({ first }); return; }
    if (!first) {
      const c = G.eggCount();
      player.emote = 1.6; G.blip(880, 0.05);
      G.showToast(fill(tx.eggAgain, { count: c.found, total: c.total }), 2.5);
    }
  };
}
