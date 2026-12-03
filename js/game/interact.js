/* =========================================================
   E = interact with the element you stand on.
   What happens is configured in data/game.json → "interact":
   CSS selector → action (open-project, open-team, back, click,
   select-character). Easter eggs (eggs.js) come after that.
   A small bubble above the player shows what E will do.
   ========================================================= */
import { fill, session } from './util.js';

export function installInteract(G) {
  const { player } = G;

  /** the playable character for a card in the "Characters" section */
  const characterForCard = (cardId) => G.characters().find((c) => (c.card === cardId || c.id === cardId) && !c.locked);

  G.interactTarget = () => {
    const g = player.ground;
    if (g && g.closest) {
      for (const [sel, action] of G.interactMap) {
        const target = g.closest(sel);
        if (!target) continue;
        if (action === 'select-character' && !characterForCard(target.dataset.char)) continue;
        return { el: target, action };
      }
    }
    const egg = G.eggHere();
    if (egg) return { action: 'egg', egg: egg.egg, el: egg.el };
    return null;
  };

  const bubbleText = (it) => {
    const tx = G.T();
    switch (it.action) {
      case 'open-project': {
        const key = `project:${it.el.dataset.id}`;
        return G.isLevel(key) && !G.isUnlocked(key) ? tx.lockedShort : tx.openProject;
      }
      case 'open-team': return tx.openProject;
      case 'back': return tx.back;
      case 'select-character': return fill(tx.pickHere, { name: characterForCard(it.el.dataset.char)?.name || '' });
      case 'egg': return G.eggFound(it.egg.id) ? G.tr(it.egg.hint) || tx.open : tx.eggCheck;   // not found yet: just "E: check"
      default: return tx.open;
    }
  };

  /** every frame: highlight + bubble for the current target */
  G.updateInteractHint = () => {
    const it = G.interactTarget();
    document.querySelectorAll('.game-hover').forEach((n) => { if (!it || n !== it.el) n.classList.remove('game-hover'); });
    const label = it ? bubbleText(it) : '';
    if (it && label && it.action !== 'egg') it.el?.classList.add('game-hover');
    // E = car door at the car, dancer at the folk card, hand elsewhere — on the bubble and on the touch button
    const found = it?.action === 'egg' && G.eggFound(it.egg.id);
    const eIcon = (found && { 'car-game': 'door', dance: 'dance' }[it.egg.action]) || 'act';   // a secret stays secret until found
    // nothing to do here, but an egg not found yet is close: "you can hear an engine nearby…"
    const near = !label && G.eggNear();
    if (near) { G.setBubble(G.tr(near.nearby), 'act', true); G.setActIcon('act'); return; }
    G.setBubble(label, eIcon);
    G.setActIcon(eIcon);
  };

  G.interact = () => {
    const it = G.interactTarget();
    if (!it) return;
    G.blip(660, 0.06);
    switch (it.action) {
      case 'egg': G.useEgg(it.egg); return;
      case 'open-project':
      case 'open-team': {
        const a = it.el.querySelector('a.card-link') || it.el.closest('a');
        const href = a?.href;
        if (!href || G.navigationBlocked(G.projectKeyFromHref(href))) return;
        // come back above the same card later
        if (it.el.dataset.id) session.set('maipa-spawn', { page: G.pageKey, sel: `[data-id="${CSS.escape(it.el.dataset.id)}"]` });
        location.href = href;
        return;
      }
      case 'back': {
        if (G.navigationBlocked(null)) return;
        const id = G.pageKey.startsWith('project:') ? G.pageKey.slice(8) : '';
        if (id) session.set('maipa-spawn', { page: 'home', sel: `[data-id="${CSS.escape(id)}"]` });
        it.el.click();
        return;
      }
      case 'select-character': G.setCharacter(characterForCard(it.el.dataset.char)?.id, { announce: true }); return;
      default: it.el.click();
    }
  };
}
