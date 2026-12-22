/* =========================================================
   GARAGE (G) — spend the coins from completed challenges on
   car bodies, wheels and tuning (data/game.json → car).
   - closed until you find the car (easter egg with "action": "car-game")
   - prices are fixed in JSON ("price"); 0 = free from the start
   - parts with "unlock": "<easter egg>" are secret ("???") until that
     egg is found — then they are yours for free
   ========================================================= */
import { escapeHTML, fill, blackout } from '../util.js';

export function installGarage(G) {
  const { ui } = G;
  let index = 0;

  G.shopItems = () => {
    const { bodies, wheels, upgrades } = G.carParts;
    return [
      ...bodies.map((b) => ({ id: `body:${b.id}`, kind: 'body', part: b })),
      ...wheels.map((w) => ({ id: `wheels:${w.id}`, kind: 'wheels', part: w })),
      ...upgrades.map((u) => ({ id: `upgrade:${u.id}`, kind: 'upgrade', part: u })),
    ].map((it) => ({ ...it, price: it.part.unlock ? 0 : it.part.price || 0, secret: !G.isUnlockedBy(it.part) }));
  };

  G.openGarage = () => {
    if (G.mode !== 'free') { G.showToast(G.T().garageBusy, 2.5); return; }
    if (!G.carReady()) return;
    G.menu = 'garage';
    G.releaseAll();
    index = 0;
    ui.garage.innerHTML = '';
    if (G.hasCar()) render(); else renderNoCar();
    ui.garage.hidden = false;
  };
  G.closeGarage = () => { if (G.menu === 'garage') G.menu = null; ui.garage.hidden = true; ui.garage.innerHTML = ''; };

  /** no car yet: an empty garage with a black silhouette */
  function renderNoCar() {
    const tx = G.T();
    ui.garage.innerHTML = `<div class="game-garage-box" role="dialog" aria-label="${escapeHTML(tx.garage)}">
      ${G.closeButton()}<h2>${escapeHTML(tx.garage)}</h2>
      <div class="game-garage-empty"><canvas class="silhouette"></canvas><p>${escapeHTML(tx.garageNoCar)}</p></div>
      <small class="hint">${G.ui.isTouch ? '✕' : 'G / ESC'}</small></div>`;
    const cv = ui.garage.querySelector('canvas');
    const { body, wheels } = G.carEquip();
    G.paintCarPreview(cv, body, wheels);
    blackout(cv.getContext('2d'), cv.width, cv.height);
  }

  const isEquipped = (it, eq) => (it.kind === 'body' && eq.body?.id === it.part.id) || (it.kind === 'wheels' && eq.wheels?.id === it.part.id);

  function render() {
    const tx = G.T(), p = G.progress(), items = G.shopItems(), eq = G.carEquip();
    const scrollTop = ui.garage.querySelector('.game-garage-box')?.scrollTop || 0;   // keep the view after buying / equipping
    const total = items.filter((i) => !i.part.unlock).reduce((a, i) => a + i.price, 0);
    const row = (it, i) => {
      const own = !it.secret && G.partOwned(it.kind, it.part, p);
      const equipped = isEquipped(it, eq);
      const label = it.secret ? tx.lockedItem : equipped ? tx.equipped : own ? (it.kind === 'upgrade' ? tx.owned : tx.equip) : `${it.price}`;
      const preview = it.kind === 'upgrade'
        ? `<img class="up-icon" src="${escapeHTML(it.part.icon)}" alt="" width="16" height="16">`
        : `<canvas data-kind="${it.kind}" data-id="${escapeHTML(it.part.id)}"></canvas>`;
      const name = it.secret ? tx.lockedChar : G.tr(it.part.name) || it.part.id;
      return `<button type="button" class="game-garage-item${own ? ' owned' : ''}${equipped ? ' equipped' : ''}${it.secret ? ' secret' : ''}${!own && !it.secret && p.wallet < it.price ? ' cant' : ''}" data-i="${i}" aria-pressed="${i === index}">
        ${preview}
        <span>${escapeHTML(name)}${it.secret ? `<small>${escapeHTML(G.clueFor(it.part))}</small>` : it.part.description ? `<small>${escapeHTML(G.tr(it.part.description))}</small>` : ''}</span>
        <span class="price">${escapeHTML(label)}</span></button>`;
    };
    const section = (kind, title) => {
      const html = items.map((it, i) => (it.kind === kind ? row(it, i) : '')).join('');
      return html ? `<h3>${escapeHTML(title)}</h3><div class="game-garage-list">${html}</div>` : '';
    };
    ui.garage.innerHTML = `<div class="game-garage-box" role="dialog" aria-label="${escapeHTML(tx.garage)}">
      ${G.closeButton()}<h2>${escapeHTML(tx.garage)}</h2>
      <div class="wallet"><i></i>${escapeHTML(fill(tx.wallet, { coins: p.wallet, total }))}</div>
      ${section('body', tx.garageBodies)}${section('wheels', tx.garageWheels)}${section('upgrade', tx.garageUpgrades)}
      <small class="hint">${G.keysHTML(G.text('garageHint'))}</small></div>`;

    // previews: a body with your wheels / your body with these wheels
    ui.garage.querySelectorAll('canvas[data-kind]').forEach((cv) => {
      const body = cv.dataset.kind === 'body' ? G.carParts.bodies.find((b) => b.id === cv.dataset.id) : eq.body;
      const wheels = cv.dataset.kind === 'wheels' ? G.carParts.wheels.find((w) => w.id === cv.dataset.id) : eq.wheels;
      G.paintCarPreview(cv, body, wheels);
    });
    ui.garage.querySelectorAll('.game-garage-item').forEach((b) => b.addEventListener('click', () => { index = +b.dataset.i; buyOrEquip(); }));
    ui.garage.querySelector('.game-garage-box').scrollTop = scrollTop;
  }

  function buyOrEquip() {
    const tx = G.T(), p = G.progress(), it = G.shopItems()[index];
    if (!it) return;
    if (it.secret) { G.errorSound(); G.showToast(`${tx.lockedChar} — ${G.clueFor(it.part)}`, 3.5); return; }
    if (!G.partOwned(it.kind, it.part, p)) {
      if (p.wallet < it.price) { G.errorSound(); G.showToast(fill(tx.notEnough, { coins: it.price - p.wallet }), 2.5); return; }
      p.wallet -= it.price; p.owned.push(it.id);
      G.coinSound();
    }
    if (it.kind === 'body') p.equip.body = it.part.id;
    if (it.kind === 'wheels') p.equip.wheels = it.part.id;
    G.saveProgress(p);
    render();
    G.updateHud(true);
    G.checkBuyEggs();   // e.g. the pink car brings Zuzia Bubu
  }

  G.garageKey = (k) => {
    if (k === 'garage' || k === 'quit') { G.closeGarage(); return; }
    if (!G.hasCar()) return;
    const n = G.shopItems().length;
    if (k === 'up' || k === 'left') index = (index - 1 + n) % n;
    if (k === 'down' || k === 'right') index = (index + 1) % n;
    if (k === 'act' || k === 'jump') { buyOrEquip(); return; }
    ui.garage.querySelectorAll('.game-garage-item').forEach((b, i) => b.setAttribute('aria-pressed', String(i === index)));
    ui.garage.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest' });
  };
}
