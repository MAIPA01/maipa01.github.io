/* =========================================================
   CHALLENGE (T): coins appear above cards/blocks, the timer starts
   on the first move. Collect all = level completed: best time,
   coins for the garage and the next level unlocked. When the last
   level is done the finale page (finale.html) is unlocked.
   A popup sums it up: time (+ record), coins, the unlocked level,
   "Next level" (N / E) and ✕ (ESC).
   ========================================================= */
import { fill, fmtTime, overlaps, store, escapeHTML } from './util.js';

export function installChallenge(G) {
  const { run, player, S } = G;

  /** starts the timer on the first movement */
  G.markRun = () => { if (G.mode === 'challenge' && !run.start && !run.done) run.start = performance.now(); };

  const endChallenge = () => {
    G.mode = 'free'; G.coins = [];
    document.body.classList.remove('game-challenge');
    G.applyLocks(); G.updateHud(true);
  };
  /** true while the "GG" celebration is running (challenge done, coins still on screen) */
  G.challengeWon = () => G.mode === 'challenge' && run.done;
  /** T during a challenge: give it up, stay where you are in the free mode */
  G.giveUpChallenge = () => {
    endChallenge();
    G.showToast(G.text('challengeGivenUp'), 3);
    G.blip(330, 0.12, 'square', 2);
  };
  /** R after winning: no restart — end the challenge and go to the top */
  G.finishWonChallenge = () => { if (G.challengeWon()) endChallenge(); };

  /* ---------- the "level complete" popup ---------- */
  const won = document.createElement('div');
  won.className = 'game-won'; won.hidden = true;
  document.body.appendChild(won);
  let wonInfo = null;
  won.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) G.closeWon();
    else if (e.target.closest('[data-go]')) goOn();
  });
  won.addEventListener('pointerdown', (e) => { if (e.target === won) G.closeWon(); });

  G.openWon = (info) => {
    const tx = G.T();
    wonInfo = info;
    G.menu = 'won'; G.releaseAll();
    const level = G.levels()[G.levelIndex(G.pageKey)];
    const go = info.next ? `${escapeHTML(tx.wonNext)} ›` : info.finished ? `${escapeHTML(tx.wonFinale)} ›` : '';
    won.innerHTML = `<div class="game-won-box" role="dialog" aria-label="${escapeHTML(tx.wonTitle)}">
      ${G.closeButton()}
      <h2>${escapeHTML(tx.wonTitle)}</h2>
      <p class="game-won-level">${escapeHTML(level?.title || '')}</p>
      <p class="game-won-time">${escapeHTML(fill(tx.wonTime, { time: fmtTime(info.time) }))}${info.record ? ` <b>${escapeHTML(tx.newRecord)}</b>` : ''}</p>
      ${!info.record && info.best ? `<p class="game-won-best">${escapeHTML(fill(tx.wonBest, { time: fmtTime(info.best) }))}</p>` : ''}
      ${info.reward ? `<p class="game-won-reward"><i class="coin-icon"></i>${escapeHTML(fill(tx.reward, { coins: info.reward }))}</p>` : ''}
      ${info.next && info.firstTime ? `<p class="game-won-unlocked">${escapeHTML(tx.wonUnlocked)}<strong>${escapeHTML(info.next.title)}</strong></p>` : ''}
      ${info.finished && !info.next ? `<p class="game-won-unlocked"><strong>${escapeHTML(tx.wonAllDone)}</strong></p>` : ''}
      <div class="game-won-actions">${go ? `<button type="button" class="btn-pixel" data-go>${go}</button>` : ''}</div>
      <small>${G.keysHTML(go ? tx.wonKeys : tx.wonKeysClose)}</small>
    </div>`;
    won.hidden = false;
    won.querySelector('[data-go]')?.focus({ preventScroll: true });
  };
  G.closeWon = () => { if (G.menu === 'won') G.menu = null; won.hidden = true; won.innerHTML = ''; };
  const goOn = () => {
    const info = wonInfo;
    G.closeWon();
    if (info?.next) G.nextLevel();
    else if (info?.finished) location.href = 'finale.html';
  };
  /** keys while the popup is open: N / E = next level, ESC = close */
  G.wonKey = (k) => {
    if (k === 'quit') G.closeWon();
    else if (k === 'next' || k === 'act') goOn();
  };

  /** N: go straight to the next level (in free mode — the challenge there starts only with T) */
  G.nextLevel = () => {
    const tx = G.T();
    if (G.mode === 'car' || (G.mode === 'challenge' && !run.done)) return;
    if (!G.isLevel()) return;
    if (!G.progress().done[G.pageKey]) { G.showToast(tx.nextLocked, 2.5); G.errorSound(); return; }
    const next = G.levels()[G.levelIndex(G.pageKey) + 1];
    const url = next ? next.url : G.isPortfolioComplete() ? 'finale.html' : null;
    if (!url) { G.showToast(tx.nextNone, 2.5); return; }
    G.blip(660, 0.08, 'square', 2);
    location.href = url;
  };

  G.startChallenge = (restart = false) => {
    const tx = G.T();
    if (G.mode === 'car') return;
    if (!G.isLevel()) { G.showToast(tx.noChallenge, 3); return; }
    if (!G.isUnlocked(G.pageKey)) { G.showToast(fill(tx.locked, { level: G.previousLevel(G.pageKey)?.title || '' }), 3.5); return; }
    G.mode = 'challenge';
    document.body.classList.add('game-challenge');
    document.dispatchEvent(new Event('game:challenge'));   // pages show hidden content (filters, …)
    requestAnimationFrame(() => {
      G.buildCoins(); G.scanPlatforms();
      run.start = null; run.time = 0; run.done = false;
      G.spawn({ top: true });
      G.updateHud(true);
      G.showToast(restart ? tx.challengeRestart : tx.challengeStart, 4);
      G.blip(520, 0.1, 'square', 2);
    });
  };

  /** the page was re-rendered (e.g. language change) — coins point to old elements */
  G.abortChallenge = () => {
    if (G.mode !== 'challenge') return;
    endChallenge();
    G.showToast(G.T().challengeAborted, 2.5);
  };

  G.updateChallenge = () => {
    const cw = G.coinW() * S, ch = G.coinH() * S;
    for (const c of G.coins) {
      if (c.taken || !c.alive) continue;
      const cy = c.y + Math.sin(G.t * 3 + c.phase) * 4;
      if (overlaps(player, { x: c.x, y: cy, w: cw, h: ch })) {
        c.taken = true; G.markRun();
        G.coinSound();
        G.burst(c.x + cw / 2, cy + ch / 2, 10);
        G.updateHud(true);
      }
    }
    if (run.start && !run.done) run.time = (performance.now() - run.start) / 1000;
    const total = G.coins.filter((c) => c.alive || c.taken).length;
    const got = G.coins.filter((c) => c.taken).length;
    if (total && got === total && !run.done) complete();
  };

  function complete() {
    const tx = G.T();
    run.done = true;
    const bestKey = `maipa-best:${G.pageKey}`;
    const best = store.get(bestKey);
    const record = !best || run.time < best;
    if (record) store.set(bestKey, run.time);

    const p = G.progress();
    let reward = 0;
    if (!p.done[G.pageKey]) {
      reward = G.levels()[G.levelIndex(G.pageKey)]?.coins || 0;
      p.wallet += reward;
      p.done[G.pageKey] = true;
      G.saveProgress(p);
    }
    const next = G.levels()[G.levelIndex(G.pageKey) + 1];
    const finished = reward > 0 && G.isPortfolioComplete();
    const info = { time: run.time, record, best: record ? run.time : best, reward, next, finished: G.isPortfolioComplete(), firstTime: reward > 0 };
    G.hideToast();
    setTimeout(() => { if (G.active) G.openWon(info); }, 1200);   // first a moment of fireworks

    player.emote = 3;
    for (let i = 0; i < 6; i++) {
      setTimeout(() => { G.burst(scrollX + Math.random() * innerWidth, scrollY + innerHeight * 0.3, 18); G.blip(523 * (1 + i / 6), 0.1); }, i * 140);
    }
    setTimeout(() => { if (G.mode === 'challenge' && run.done) endChallenge(); }, 3500);
    if (finished) G.blip(880, 0.3, 'square', 2);
    G.applyLocks();
    G.updateHud(true);
  }
}
