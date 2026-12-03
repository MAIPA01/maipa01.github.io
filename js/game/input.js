/* =========================================================
   Keyboard + touch buttons → actions.
   press(action) is the single entry point; menus (picker, garage)
   and the car game get the keys first when they are open.
   ========================================================= */
const KEY = {
  ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', ArrowUp: 'up', w: 'up', ArrowDown: 'down', s: 'down',
  ' ': 'jump', z: 'jump', k: 'jump', e: 'act', Enter: 'act', f: 'wave', c: 'pick',
  r: 'restart', t: 'challenge', g: 'garage', n: 'next', h: 'help', Escape: 'quit',
};
/** letters work with Caps Lock / Shift too */
const keyOf = (e) => KEY[e.key.length === 1 ? e.key.toLowerCase() : e.key];

export function installInput(G) {
  const { input, player, ui } = G;

  G.press = (k) => {
    // menus first: ESC closes the menu instead of quitting the game
    if (G.menu === 'picker') { G.pickerKey(k); return; }
    if (G.menu === 'garage') { G.garageKey(k); return; }
    if (G.menu === 'won') { G.wonKey(k); return; }
    if (k === 'quit') { G.stop(); return; }
    if (k === 'help') { G.toggleHelp(); return; }
    if (k in input) { input[k] = true; if (k !== 'down') G.markRun(); }
    if (G.mode === 'car') { G.carPress(k); return; }

    switch (k) {
      case 'up': if (!player.wall) G.jumpBuffer = 0.12; break;    // ↑ jumps too, on a wall it climbs
      case 'jump': G.jumpBuffer = 0.12; G.markRun(); break;
      case 'down': G.dropDown(); break;
      case 'act': G.interact(); break;
      case 'wave': player.emote = 1.6; G.blip(880, 0.05); break;
      case 'pick': G.openPicker(); break;
      case 'restart':
        if (G.challengeWon()) { G.finishWonChallenge(); G.spawn({ top: true }); G.showToast(G.T().toTop, 1.5); }
        else if (G.mode === 'challenge') G.startChallenge(true);
        else { G.spawn({ top: true }); G.showToast(G.T().toTop, 1.5); }
        break;
      case 'next': G.nextLevel(); break;
      case 'challenge':   // T: start — during a challenge: stop it and stay in the free mode (like E in the car)
        if (G.mode === 'challenge' && !G.challengeWon()) G.giveUpChallenge();
        else { G.finishWonChallenge(); G.startChallenge(); }
        break;
      case 'garage': G.openGarage(); break;
      default:
    }
  };
  G.release = (k) => { if (k in input) input[k] = false; };

  addEventListener('keydown', (e) => {
    if (!G.active || document.querySelector('dialog[open]')) return;
    if (e.target.closest?.('input, textarea, select, [contenteditable]')) return;
    const k = keyOf(e);
    if (!k) return;
    e.preventDefault();
    if (!e.repeat) G.press(k);
  });
  addEventListener('keyup', (e) => { const k = keyOf(e); if (G.active && k) G.release(k); });
  addEventListener('wheel', (e) => { if (G.active) e.preventDefault(); }, { passive: false });
  addEventListener('blur', G.releaseAll);
  addEventListener('resize', () => { if (G.active) { G.resizeCanvas(); G.scanPlatforms(); } });
  // phones: the address bar shows / hides → the visible area changes size (not always with a resize event)
  new ResizeObserver(() => { if (G.active) G.resizeCanvas(); }).observe(G.ui.canvas);
  document.addEventListener('portfolio:layout', () => { if (G.active) requestAnimationFrame(() => { G.scanPlatforms(); G.applyLocks(); }); });

  ui.touch.querySelectorAll('button').forEach((b) => {
    const k = b.dataset.k;
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.classList.add('down'); G.press(k); });
    const up = () => { b.classList.remove('down'); G.release(k); };
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up);
  });
}
