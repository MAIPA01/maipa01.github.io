/* =========================================================
   Game UI on top of the page: canvas, HUD bar, toast messages,
   speech bubble above the player and the touch buttons.

   Toasts: showToast(text, seconds) — hides itself after the given time.
   seconds = Infinity keeps it until hideToast() (used for "game over").
   Every mode change hides the previous message.
   ========================================================= */
import { el, escapeHTML } from './util.js';

/* pictograms for the touch buttons (24×24: a path — Material Icons — or ready SVG markup) — the same ones replace key letters in texts on phones */
const KEY_ICONS = {
  pick: 'M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z',
  restart: 'M17.65 6.35A7.96 7.96 0 0 0 12 4a8 8 0 1 0 7.73 10h-2.08A6 6 0 1 1 12 6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z',
  challenge: 'M15 1H9v2h6V1zm-4 13h2V8h-2v6zm8.03-6.61l1.42-1.42c-.43-.51-.9-.99-1.41-1.41l-1.42 1.42A8.96 8.96 0 0 0 12 4c-4.97 0-9 4.03-9 9s4.02 9 9 9 9-4.03 9-9c0-2.12-.74-4.07-1.97-5.61zM12 20c-3.87 0-7-3.13-7-7s3.13-7 7-7 7 3.13 7 7-3.13 7-7 7z',
  garage: 'M18.92 6.01C18.72 5.42 18.16 5 17.5 5h-11c-.66 0-1.21.42-1.42 1.01L3 12v8c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h12v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-8l-2.08-5.99zM6.5 16c-.83 0-1.5-.67-1.5-1.5S5.67 13 6.5 13s1.5.67 1.5 1.5S7.33 16 6.5 16zm11 0c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zM5 11l1.5-4.5h11L19 11H5z',
  act: 'M9 11.24V7.5a2.5 2.5 0 0 1 5 0v3.74c1.21-.81 2-2.18 2-3.74a4.5 4.5 0 0 0-9 0c0 1.56.79 2.93 2 3.74zm9.84 4.63l-4.54-2.26c-.17-.07-.35-.11-.54-.11H13v-6a1.5 1.5 0 0 0-3 0v10.74l-3.43-.72c-.08-.01-.15-.03-.24-.03-.31 0-.59.13-.79.33l-.79.8 4.94 4.94c.27.27.65.44 1.06.44h6.79c.75 0 1.33-.55 1.44-1.28l.75-5.27c.01-.07.02-.14.02-.2 0-.62-.38-1.16-.91-1.38z',
  // wave: the hand tilted 45° with two motion lines, like 👋
  wave: '<g transform="translate(14 13) rotate(-45) scale(.74) translate(-12 -12)"><path d="M13 24c-3.26 0-6.19-1.99-7.4-5.02l-3.03-7.61a1 1 0 0 1 1.27-1.3l.79.26c.56.18 1.02.61 1.24 1.16L7.25 15H8V3.25a1.25 1.25 0 0 1 2.5 0V12h1V1.25a1.25 1.25 0 0 1 2.5 0V12h1V2.75a1.25 1.25 0 0 1 2.5 0V12h1V5.75a1.25 1.25 0 0 1 2.5 0V16c0 4.42-3.58 8-8 8z"/></g>'
    + '<path d="M16.8 2.6a8.5 8.5 0 0 1 4.6 6.6M15.8 5.7a5.4 5.4 0 0 1 2.9 4.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  // dance: a dancer in a skirt + a note — E on the folk card
  dance: '<circle cx="12" cy="3.4" r="2.3"/><path d="M12 7.2v4.6M12 8.6l4.8-3.4M12 8.6l-4.4 2.6M10 18.4v3.8M14 18.4l3 3.2" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/>'
    + '<path d="M12 10.8c-2 0-5.6 6.6-5.6 7.4h11.2c0-.8-3.6-7.4-5.6-7.4z"/><path d="M19.6 10.2v4.6a1.3 1.3 0 1 1-1-1.3V10l2.6-.7" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>',
  // car: an open car door (get in / get out) — E in the car game
  door: '<path d="M2.5 3h1.6v18H2.5z"/><path fill-rule="evenodd" transform="translate(5.6 2) skewY(-9) scale(.9 1)" '
    + 'd="M1 3.2h9.2a1 1 0 0 1 .8.4L17 10v8.6a1.4 1.4 0 0 1-1.4 1.4H2.4A1.4 1.4 0 0 1 1 18.6zM3 5.2V10h11.3l-3.9-4.8zM11.4 12v1.5h3.6V12z"/>',
  next: 'M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z',
  quit: 'M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z',
};
const keyIcon = (k, cls = '') => `<svg class="key-icon ${cls}" viewBox="0 0 24 24" aria-hidden="true">${KEY_ICONS[k].startsWith('<') ? KEY_ICONS[k] : `<path d="${KEY_ICONS[k]}"/>`}</svg>`;
const LETTER_KEYS = { C: 'pick', R: 'restart', T: 'challenge', G: 'garage', E: 'act', F: 'wave', N: 'next' };
/** a key letter standing on its own ("E: open", "R restart", "(C)") — never part of a word */
const KEY_RE = /(^|[^\p{L}\p{N}])(ESC|[CRTGEFNHX])(?![\p{L}\p{N}])(:?)/gu;

export function installUI(G) {
  const ui = G.ui = {};
  ui.canvas = el('canvas', 'game-canvas');
  ui.canvas.setAttribute('aria-hidden', 'true');
  ui.ctx = ui.canvas.getContext('2d');
  ui.hud = el('div', 'game-hud');
  ui.toast = el('div', 'game-toast hide');
  ui.bubble = el('div', 'game-bubble');
  ui.touch = el('div', 'game-touch', `
    <div class="pad pad-left"><button class="small" data-k="pick" aria-label="Character">${keyIcon('pick')}</button><button class="small" data-k="restart" aria-label="Restart">${keyIcon('restart')}</button>
      <button class="small" data-k="challenge" aria-label="Challenge">${keyIcon('challenge')}</button><button class="small" data-k="garage" aria-label="Garage">${keyIcon('garage')}</button>
      <button data-k="left" aria-label="Left">◀</button><button data-k="right" aria-label="Right">▶</button></div>
    <div class="pad pad-right"><button class="small" data-k="act" aria-label="Use">${keyIcon('act')}</button><button class="small" data-k="wave" aria-label="Wave">${keyIcon('wave')}</button><button class="small" data-k="next" aria-label="Next level">${keyIcon('next')}</button>
      <button data-k="down" aria-label="Down">▼</button><button data-k="up" aria-label="Up">▲</button><button class="jump" data-k="jump" aria-label="Jump">A</button></div>
    <button data-k="quit" class="quit" aria-label="Quit">${keyIcon('quit')}</button><button data-k="help" class="help" aria-label="Help">?</button>`);
  ui.picker = el('div', 'game-picker');
  ui.garage = el('div', 'game-garage');
  ui.isTouch = matchMedia('(pointer: coarse)').matches;
  if (ui.isTouch) { ui.touch.classList.add('enabled'); document.documentElement.classList.add('game-touchui'); }
  ui.playNodes = [ui.canvas, ui.hud, ui.toast, ui.bubble, ui.touch];
  [...ui.playNodes, ui.picker, ui.garage].forEach((n) => { n.hidden = true; document.body.appendChild(n); });
  // menus close with their ✕ button or a tap on the dark background (phones have no ESC)
  // (the background reacts to pointerdown: the click of the tap that opened the menu must not close it)
  [ui.picker, ui.garage].forEach((menu) => {
    menu.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) G.press('quit'); });
    menu.addEventListener('pointerdown', (e) => { if (e.target === menu) G.press('quit'); });
  });
  /** text → safe HTML; on touch screens key letters become the pictograms of the buttons (E → hand / car door, H → ?, X / ESC → ✕ icon) */
  G.keysHTML = (text, eIcon = G.mode === 'car' ? 'door' : 'act') => {
    const safe = escapeHTML(text ?? '');
    if (!ui.isTouch) return safe;
    return safe.replace(KEY_RE, (m, pre, key) => {   // the ":" after the key goes too
      if (key === 'H') return `${pre}?`;
      if (key === 'X' || key === 'ESC') return pre + keyIcon('quit');
      // "E: open" → [hand] open; getting in / out of the car → [car door]
      return pre + keyIcon(key === 'E' ? eIcon : LETTER_KEYS[key]);
    });
  };
  /** the ✕ button of the character picker / garage */
  G.closeButton = () => `<button type="button" class="game-menu-close" data-close aria-label="${G.T().close || 'Close'}">✕</button>`;

  let toastLeft = 0;
  G.showToast = (msg, secs = 3) => {
    if (!msg) return;
    helpOpen = false;
    ui.toast.innerHTML = G.keysHTML(msg);
    ui.toast.classList.remove('hide');
    toastLeft = secs;
  };
  G.hideToast = () => { ui.toast.classList.add('hide'); toastLeft = 0; helpOpen = false; };


  /** H: the controls for the current mode (the same text as when the game starts) — H again hides it */
  let helpOpen = false;
  G.toggleHelp = () => {
    if (helpOpen && !ui.toast.classList.contains('hide')) { G.hideToast(); return; }
    const tx = G.T();
    const text = G.text(G.mode === 'car' ? 'carStart' : G.mode === 'challenge' ? 'challengeStart' : 'start');
    G.showToast(text, 12);
    helpOpen = true;
  };
  /** called every frame by the main loop (also while menus are open) */
  G.tickToast = (dt) => { if (toastLeft > 0 && toastLeft !== Infinity && (toastLeft -= dt) <= 0) G.hideToast(); };

  let bubbleText = null;
  G.setBubble = (text, eIcon = 'act', near = false) => {
    ui.bubble.hidden = !text;
    if (text && text !== bubbleText) ui.bubble.innerHTML = G.keysHTML(text, eIcon);
    ui.bubble.classList.toggle('near', near);   // a hint, not an action (dashed, yellow)
    bubbleText = text;
  };
  /** the E button shows what E does right here: hand (use), car door (get in / out), dancer (dance) */
  let actIcon = 'act';
  G.setActIcon = (kind = 'act') => {
    if (kind === actIcon || !ui.isTouch) return;
    actIcon = kind;
    const b = ui.touch.querySelector('[data-k="act"]');
    if (b) b.innerHTML = keyIcon(kind);
  };
  G.positionBubble = (x, y) => {
    if (ui.bubble.hidden) return;
    ui.bubble.style.left = `${Math.round(x)}px`;
    ui.bubble.style.top = `${Math.round(y)}px`;
  };

  G.resizeCanvas = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    // the drawing buffer = the real size of the canvas on screen (1 canvas px = 1 page px, otherwise everything is offset)
    const w = ui.canvas.clientWidth || innerWidth, h = ui.canvas.clientHeight || innerHeight;
    ui.canvas.width = Math.round(w * dpr); ui.canvas.height = Math.round(h * dpr);
    ui.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ui.ctx.imageSmoothingEnabled = false;
  };

  G.burst = (x, y, n, color) => {
    for (let i = 0; i < n; i++) {
      G.particles.push({ x, y, vx: (Math.random() - 0.5) * 320, vy: -Math.random() * 320 - 60, life: 0.35 + Math.random() * 0.35, s: G.S + (Math.random() < 0.3 ? G.S : 0), c: color });
    }
  };
  G.updateParticles = (dt) => {
    G.particles = G.particles.filter((q) => (q.life -= dt) > 0);
    G.particles.forEach((q) => { q.vy += (q.g ?? 900) * dt; q.x += q.vx * dt; q.y += q.vy * dt; });
  };
}
