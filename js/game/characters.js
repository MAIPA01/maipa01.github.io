/* =========================================================
   Playable characters (data/game.json → "characters") and the
   character picker (C). Each character has its own sprite sheet;
   frame size, hitbox and animations can be overridden per character.
   Characters with "unlock": "<easter egg>" are black silhouettes "???"
   in the picker until that easter egg is found.
   ========================================================= */
import { cachedImage, spriteInfo, paintFrame, store, escapeHTML } from './util.js';

export function installCharacters(G) {
  const { S, PL, ui, player } = G;
  /** [{ id, name, sprite, frameWidth?, …, locked }] — from js/core/play.js */
  const characters = () => (G.opts.characters ? G.opts.characters() : []);
  const spriteFor = (c) => (c ? cachedImage(c.sprite) : Promise.resolve(null));
  G.characters = characters;
  G.look = null;           // { img, fw, fh, hb, anims } of the current character
  G.charId = store.get('maipa-char');

  G.setCharacter = async (id, { announce = false, save = true } = {}) => {
    const list = characters().filter((x) => !x.locked);
    const c = list.find((x) => x.id === id) || list.find((x) => x.id === G.cfg.defaultCharacter) || list[0];
    const img = await spriteFor(c);
    const { fw, fh, anims } = spriteInfo(c, PL);
    G.look = { img, fw, fh, anims, hb: { x: 0, y: 0, w: fw, h: fh, ...(PL.hitbox || {}), ...(c?.hitbox || {}) } };
    const oldBottom = player.y + player.h;
    player.w = G.look.hb.w * S; player.h = G.look.hb.h * S;
    player.y = oldBottom - player.h;
    if (!c) return;
    G.charId = c.id;
    if (save) store.set('maipa-char', c.id);
    document.querySelectorAll('.mini-sprite').forEach((n) => { n.style.backgroundImage = `url("${c.sprite}")`; });
    if (announce) {
      G.showToast(c.name, 2);
      G.burst(player.x + player.w / 2, player.y + player.h / 2, 12);
      G.blip(660, 0.08, 'square', 1.5);
    }
  };

  /* ---------- picker (C) ---------- */
  let pickIndex = 0, pickTimer = 0;
  G.openPicker = () => {
    const list = characters();
    if (list.length < 2) { G.showToast(list[0]?.name || '', 2); return; }
    G.menu = 'picker'; pickTimer = 0;
    pickIndex = Math.max(0, list.findIndex((c) => c.id === G.charId));
    G.releaseAll();
    const tx = G.T();
    const eggs = G.eggCount();
    ui.picker.innerHTML = `<div class="game-picker-box" role="dialog" aria-label="${escapeHTML(tx.pick)}">
      ${G.closeButton()}<h2>${escapeHTML(tx.pick)}</h2>
      <div class="game-picker-list">${list.map((c, i) => `<button type="button" class="game-picker-item${c.locked ? ' locked' : ''}" data-i="${i}" aria-pressed="${i === pickIndex}"${c.locked ? ` title="${escapeHTML(G.clueFor(c))}"` : ''}>
        <canvas width="16" height="16"></canvas>${escapeHTML(c.locked ? tx.lockedChar : c.name)}</button>`).join('')}</div>
      <p class="game-clue" hidden></p>
      <small>${G.keysHTML(G.text('pickHint'))}</small>
      ${eggs.total ? `<small class="game-picker-eggs"><i class="egg-icon"></i>${eggs.found}/${eggs.total}</small>` : ''}</div>`;
    ui.picker.hidden = false;
    ui.picker.querySelectorAll('.game-picker-item').forEach((b) => b.addEventListener('click', () => { pickIndex = +b.dataset.i; confirm(); }));
    list.forEach(spriteFor);
    showClue();
  };
  /** a locked character is selected: where to find it (like the empty garage tells where the car is) */
  const showClue = () => {
    const c = characters()[pickIndex], box = ui.picker.querySelector('.game-clue');
    if (!box) return;
    box.hidden = !c?.locked;
    box.textContent = c?.locked ? G.clueFor(c) : '';
  };
  G.closePicker = () => { if (G.menu === 'picker') G.menu = null; ui.picker.hidden = true; ui.picker.innerHTML = ''; };
  const confirm = () => {
    const c = characters()[pickIndex];
    if (c?.locked) { G.errorSound(); showClue(); ui.picker.querySelector('.game-clue')?.animate([{ transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'none' }], { duration: 180, iterations: 2 }); ui.picker.querySelectorAll('.game-picker-item').forEach((b, i) => b.setAttribute('aria-pressed', String(i === pickIndex))); return; }
    G.closePicker();
    if (c) G.setCharacter(c.id, { announce: true });
  };

  G.pickerKey = (k) => {
    const n = characters().length;
    if (k === 'left' || k === 'up') pickIndex = (pickIndex - 1 + n) % n;
    if (k === 'right' || k === 'down') pickIndex = (pickIndex + 1) % n;
    if (k === 'act' || k === 'jump') { confirm(); return; }
    if (k === 'pick' || k === 'quit') { G.closePicker(); return; }
    ui.picker.querySelectorAll('.game-picker-item').forEach((b, i) => b.setAttribute('aria-pressed', String(i === pickIndex)));
    showClue();
  };

  /** animates the small previews: idle, the selected one waves; locked = black silhouette */
  G.drawPicker = (dt) => {
    pickTimer += dt;
    const list = characters();
    ui.picker.querySelectorAll('canvas').forEach((cv, i) => {
      const c = list[i];
      spriteFor(c).then((img) => {
        if (!img) return;
        const { fw, fh, anims } = spriteInfo(c, PL);
        const anim = (i === pickIndex && !c.locked && anims.wave) || anims.idle;
        paintFrame(cv, img, anim.frames[Math.floor(pickTimer * (anim.fps || 2)) % anim.frames.length], fw, fh, c.locked);
      });
    });
  };
}
