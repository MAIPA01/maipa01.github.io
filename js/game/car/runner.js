/* =========================================================
   SECRET CAR GAME — an endless runner inside the band with the car
   render (the easter egg with "action": "car-game"). Obstacles come from the right:
     ground  – jump over them (SPACE / ↑)
     air     – drones flying right after a ground obstacle: if you are
               still in the air, slam down with ↓
     ramp    – drive over it for a big jump (the car tilts back);
               bonus stars hang along the jump → extra points
   R = restart, E = get out, ESC = quit the play mode.
   ========================================================= */
import { clamp, fill, pickWeighted, store } from '../util.js';

export function installCarRunner(G) {
  const { CAR, input, player, ui } = G;
  const ctx = ui.ctx;
  const MAX_TILT = 0.42;                      // radians (~24°)

  const cg = G.car = {
    ox: 0, oy: 0,                             // top-left corner of the body sprite (page px)
    left: 0, right: 0, top: 0, bottom: 0, road: 0,
    vy: 0, ground: true, jumps: 0, speed: 0, dist: 0, bonus: 0, scroll: 0, wheel: 0,
    obstacles: [], stars: [], texts: [], nextIn: 0, over: false, shields: 0, inv: 0,
    tilt: 0, bounce: 0, ramp: null, fx: null, L: null,
  };
  G.carScore = () => Math.floor(cg.dist / 40) + cg.bonus;
  /** hitbox of the car in page px */
  const box = () => ({ x: cg.ox + cg.L.hitbox.x, y: cg.oy + cg.L.hitbox.y, w: cg.L.hitbox.w, h: cg.L.hitbox.h });
  const groundY = () => cg.road - cg.L.contactY;   // origin y when the wheels touch the road
  const jumpPower = () => CAR.jumpVelocity * cg.fx.jumpMultiplier;
  const carSpot = () => {
    const egg = G.eggs().find((e) => e.action === 'car-game');
    return egg && document.querySelector(egg.at);
  };

  /** the game area = the band element on the page */
  G.layoutCarGame = () => {
    const r = carSpot() && G.rectOf(carSpot());
    if (!r || !cg.L) return;
    cg.left = r.x; cg.right = r.x + r.w; cg.top = r.y; cg.bottom = r.y + r.h;
    cg.road = r.y + r.h - 34;
    cg.ox = r.x + Math.max(40, r.w * 0.14);
    if (cg.ground && !cg.ramp) cg.oy = groundY();
  };

  G.startCarGame = ({ first = false } = {}) => {
    if (G.mode !== 'free' || !G.carReady()) return;
    G.mode = 'car';
    document.body.classList.add('game-car');
    G.setBubble('');
    resetCarGame();
    G.showToast(first ? G.T().carFound : G.T().carStart, first ? 7 : 4);
    G.blip(220, 0.15, 'sawtooth', 2);
  };

  function resetCarGame() {
    G.hideToast();                              // e.g. the CRASH message
    const { body, wheels } = G.carEquip();
    cg.parts = { body, wheels };
    cg.L = G.carLayout(body, wheels);
    cg.fx = G.carEffects();
    Object.assign(cg, {
      vy: 0, ground: true, jumps: 0, speed: CAR.speed, dist: 0, bonus: 0, obstacles: [], stars: [], texts: [], nextIn: 1.2,
      over: false, inv: 0, shields: cg.fx.shields, flash: 0, tilt: 0, bounce: 0, ramp: null,
    });
    G.layoutCarGame();
    cg.oy = groundY();
    G.updateHud(true);
  }

  G.exitCarGame = () => {
    if (G.mode !== 'car') return;
    G.mode = 'free';
    G.hideToast();
    document.body.classList.remove('game-car');
    G.particles = G.particles.filter((q) => !q.car);
    const b = box();
    Object.assign(player, { x: clamp(b.x, 0, G.docWidth() - player.w), y: b.y - player.h, vy: -380, ground: null, wall: null });
    G.updateHud(true);
  };

  G.carPress = (k) => {
    if (k === 'act') { G.exitCarGame(); return; }
    if (k === 'restart' || ((k === 'jump' || k === 'up') && cg.over)) { resetCarGame(); return; }
    if (k === 'wave') { G.honk(); return; }
    if (cg.over || (k !== 'jump' && k !== 'up')) return;
    if (cg.ground) {
      cg.vy = -jumpPower(); cg.ground = false; cg.ramp = null; cg.jumps = 1; cg.tilt += 0.12;
      G.blip(330, 0.1, 'square', 1.6);
    } else if (cg.jumps < 1 + cg.fx.airJumps) {
      cg.vy = -jumpPower() * 0.85; cg.jumps += 1; cg.tilt += 0.1;
      G.blip(440, 0.08, 'square', 1.5); G.burst(cg.ox + cg.L.pivot[0], cg.oy + cg.L.contactY, 6, '#aaaaaa');
    }
  };

  /* ---------- obstacles ---------- */
  function addObstacle(def, x) {
    const s = def.pixelScale || CAR.pixelScale || G.S;
    const frames = def.frames || 1;
    const pw = (def.img.width / frames) * s, ph = def.img.height * s;
    const o = { def, kind: def.kind || 'ground', x, pw, ph, s, frames, phase: Math.random() * 6 };
    // drones fly just above the roof of YOUR car on the road: harmless on the road, dangerous in the air
    o.baseY = o.kind === 'air' ? groundY() + cg.L.bounds.minY - 3 * cg.L.bs - ph : cg.road - ph;
    o.y = o.baseY;
    cg.obstacles.push(o);
    return o;
  }
  function spawnObstacles() {
    const all = G.carParts.obstacles;
    const ground = all.filter((o) => (o.kind || 'ground') === 'ground');
    const def = pickWeighted(all);
    const x = cg.right + 10;
    let extra = 0;
    if (def.kind === 'air' && ground.length) {
      // combo: jump over the ground obstacle, then slam down under the drone
      addObstacle(pickWeighted(ground), x);
      addObstacle(def, x + cg.speed * 0.45);
      extra = 0.5;
    } else {
      addObstacle(def, x);
      if (def.kind === 'ramp') extra = 0.9;     // room to land after the big jump
    }
    const gap = 0.75 + Math.random() * 0.9;
    cg.nextIn = gap * (CAR.speed / cg.speed) + 0.25 + extra;
  }

  /** bonus stars along the flight path of a ramp jump */
  function placeStars(vy0) {
    const B = G.carParts.bonus;
    if (!B) return;
    const n = B.perRamp || 5, g = CAR.gravity, air = (2 * -vy0) / g;
    const s = B.pixelScale || CAR.pixelScale || G.S;
    const fw = B.img.width / (B.frames || 1), size = fw * s;
    const cx = cg.ox + (cg.L.bounds.minX + cg.L.bounds.maxX) / 2, cy = cg.oy + cg.L.hitbox.y + cg.L.hitbox.h / 2;
    for (let i = 1; i <= n; i++) {
      const t = (air * i) / (n + 1);
      cg.stars.push({ x: cx + cg.speed * t - size / 2, y: cy + vy0 * t + 0.5 * g * t * t - size / 2, size, s, phase: i * 0.4 });
    }
  }

  /** while on a ramp the car follows its slope (rear and front wheel heights) */
  function rideRamps() {
    if (!cg.ground) return;
    const rearX = cg.ox + cg.L.wheelX[0];
    const frontX = cg.ox + cg.L.wheelX[cg.L.wheelX.length - 1];
    const lift = (o, px) => clamp((px - o.x) / o.pw, 0, 1) * o.ph;
    const ramp = cg.obstacles.find((o) => o.kind === 'ramp' && frontX >= o.x && rearX <= o.x + o.pw);
    if (!ramp) { cg.ramp = null; return; }
    if (frontX > ramp.x + ramp.pw) {         // front wheel left the ramp → launch!
      cg.ramp = null; cg.ground = false; cg.jumps = 1;
      cg.vy = -CAR.rampVelocity * Math.sqrt(cg.fx.jumpMultiplier);
      cg.tilt = Math.min(MAX_TILT, cg.tilt + 0.08);
      placeStars(cg.vy);
      G.blip(260, 0.25, 'sawtooth', 2.2);
      G.burst(frontX, cg.road - ramp.ph, 8, '#cfcfcf');
      return;
    }
    cg.ramp = ramp;
    const rear = lift(ramp, rearX), front = lift(ramp, frontX);
    cg.oy = groundY() - rear;
    cg.tilt = Math.min(MAX_TILT, Math.atan2(front - rear, cg.L.wheelbase || 1));
  }

  G.updateCarGame = (dt) => {
    cg.texts = cg.texts.filter((q) => (q.life -= dt) > 0);
    cg.texts.forEach((q) => { q.y -= 40 * dt; });
    if (cg.over) return;
    cg.speed = Math.min(CAR.maxSpeed, cg.speed + CAR.speedUp * dt);
    const step = cg.speed * dt;
    cg.dist += step; cg.wheel += step; cg.scroll = (cg.scroll + step) % 64;
    cg.inv -= dt; cg.bounce -= dt; cg.flash -= dt;

    // jumping / falling (↓ = slam down)
    if (!cg.ground) {
      const slam = input.down && cg.vy < CAR.slamSpeed;
      cg.vy = slam ? CAR.slamSpeed : cg.vy + CAR.gravity * dt;
      cg.oy += cg.vy * dt;
      // the car tilts back while going up and dips the nose when falling
      const want = cg.vy < 0 ? Math.min(MAX_TILT * 0.8, (-cg.vy / CAR.jumpVelocity) * 0.3) : -Math.min(0.2, (cg.vy / CAR.slamSpeed) * 0.25);
      cg.tilt += (want - cg.tilt) * Math.min(1, dt * 6);
      if (cg.oy >= groundY()) {
        const hard = cg.vy > 1000;
        cg.oy = groundY(); cg.vy = 0; cg.ground = true; cg.jumps = 0; cg.bounce = hard ? 0.16 : 0.1;
        G.burst(cg.ox + cg.L.pivot[0], cg.road, slam ? 10 : 4, '#9a9a9a');
        if (hard) G.blip(90, 0.12, 'square');
      }
    }

    // the world moves left
    cg.nextIn -= dt;
    if (cg.nextIn <= 0 && G.carParts.obstacles.length) spawnObstacles();
    cg.obstacles.forEach((o) => {
      o.x -= step;
      if (o.kind === 'air') o.y = o.baseY + Math.sin(G.t * 6 + o.phase) * o.s;
    });
    cg.obstacles = cg.obstacles.filter((o) => o.x + o.pw > cg.left - 20);
    cg.stars.forEach((q) => { q.x -= step; });
    cg.stars = cg.stars.filter((q) => !q.taken && q.x + q.size > cg.left - 20);

    rideRamps();
    if (cg.ground && !cg.ramp) cg.tilt += (0 - cg.tilt) * Math.min(1, dt * 14);

    // exhaust: leaves the pipe and stays behind (does not follow the car)
    if (G.frame % 2 === 0) {
      const [ex, ey] = G.carPoint(cg.L, cg.ox, cg.oy, cg.L.exhaust[0], cg.L.exhaust[1], cg.tilt);
      const life = 0.35 + Math.random() * 0.25, s = cg.L.bs;
      G.particles.push({
        car: true, x: ex - s, y: ey - s / 2, vx: -cg.speed * 0.55 - 30 - Math.random() * 50, vy: -20 - Math.random() * 40,
        g: -60, life, max: life, fade: true, s: Math.random() < 0.4 ? s * 2 : s, c: 'rgba(175,175,175,.8)',
      });
    }
    collectStars();
    collide();
  };

  function collectStars() {
    const b = box(), B = G.carParts.bonus;
    for (const q of cg.stars) {
      if (q.taken || b.x >= q.x + q.size || b.x + b.w <= q.x || b.y >= q.y + q.size || b.y + b.h <= q.y) continue;
      q.taken = true;
      const pts = B?.points || 25;
      cg.bonus += pts;
      cg.texts.push({ x: q.x + q.size / 2, y: q.y, text: fill(G.T().bonus || '+{points}', { points: pts }), life: 0.8 });
      G.burst(q.x + q.size / 2, q.y + q.size / 2, 8, '#ffd34d');
      G.blip(1175, 0.05); setTimeout(() => G.blip(1568, 0.08), 50);
    }
  }

  function collide() {
    const b = box(), pad = 6;
    for (const o of cg.obstacles) {
      if (o.kind === 'ramp') continue;
      const hit = b.x + pad < o.x + o.pw - pad && b.x + b.w - pad > o.x + pad && b.y + pad < o.y + o.ph && b.y + b.h - pad > o.y + pad;
      if (!hit || cg.inv > 0) continue;
      if (cg.shields > 0) {
        cg.shields -= 1; cg.inv = 1.2; o.x = -9999;
        shieldPop();
        continue;
      }
      crash();
      return;
    }
  }

  /* ---------- shield (tuning "effect": { "shields": n }) ---------- */
  const SHIELD = ['#bfe9ff', '#6fc3ff', '#2f8fd8'];
  /** ellipse around the whole car (page px) */
  const shieldShape = () => {
    const { minX, minY, maxX } = cg.L.bounds;
    const pad = 3 * cg.L.bs;
    const top = cg.oy + minY - pad, bottom = cg.oy + cg.L.contactY + cg.L.bs;   // the bubble sits on the road
    return { cx: cg.ox + (minX + maxX) / 2, cy: (top + bottom) / 2, rx: (maxX - minX) / 2 + pad, ry: (bottom - top) / 2 };
  };
  /** the bubble bursts into pixels, the car blinks for a moment */
  function shieldPop() {
    const sh = shieldShape(), s = cg.L.bs;
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      G.particles.push({
        car: true, x: sh.cx + Math.cos(a) * sh.rx, y: sh.cy + Math.sin(a) * sh.ry, vx: Math.cos(a) * 260 - cg.speed * 0.3, vy: Math.sin(a) * 200 - 60,
        g: 300, life: 0.6, max: 0.6, fade: true, s, c: SHIELD[i % 3],
      });
    }
    cg.flash = 0.25;
    cg.texts.push({ x: sh.cx, y: sh.cy - sh.ry - 6, text: G.T().shieldHit || 'SHIELD!', life: 1, color: '#6fc3ff' });
    G.blip(900, 0.08, 'square', 0.5); setTimeout(() => G.blip(300, 0.2, 'sawtooth', 0.5), 70);
    G.updateHud(true);
  }
  /** a pixel bubble: dotted outline with a light running around it + a faint glow inside */
  function drawShield(ox, oy) {
    const sh = shieldShape(), s = cg.L.bs;
    const cx = sh.cx - ox, cy = sh.cy - oy;
    const pulse = 1 + Math.sin(G.t * 6) * 0.03;
    const rx = sh.rx * pulse, ry = sh.ry * pulse;
    ctx.globalAlpha = 0.1 + (cg.flash > 0 ? 0.3 : 0);
    ctx.fillStyle = '#6fc3ff';
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
    const steps = Math.max(24, Math.round((Math.PI * (rx + ry)) / (s * 1.5)));
    const light = (G.t * 1.4) % 1;                       // highlight running around the bubble
    for (let i = 0; i < steps; i++) {
      const f = i / steps, a = f * Math.PI * 2;
      const d = Math.min(Math.abs(f - light), 1 - Math.abs(f - light));
      ctx.globalAlpha = d < 0.08 ? 1 : 0.55;
      ctx.fillStyle = d < 0.08 ? '#ffffff' : SHIELD[i % 2 ? 1 : 2];
      ctx.fillRect(Math.round((cx + Math.cos(a) * rx) / s) * s - s / 2, Math.round((cy + Math.sin(a) * ry) / s) * s - s / 2, s, s);
    }
    ctx.globalAlpha = 1;
    if (cg.shields > 1) {                                 // more than one shield left: a small number
      ctx.font = '10px "Press Start 2P", monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#bfe9ff';
      ctx.fillText(`x${cg.shields}`, Math.round(cx + rx), Math.round(cy - ry));
      ctx.textAlign = 'start';
    }
  }

  function crash() {
    cg.over = true;
    const score = G.carScore();
    const best = store.get('maipa-car-best', 0);
    const record = score > best;
    if (record) store.set('maipa-car-best', score);
    const b = box();
    G.burst(b.x + b.w, b.y + b.h / 2, 24, '#ffb347');
    G.blip(110, 0.35, 'sawtooth', 0.4);
    // stays until restart / getting out (hideToast in resetCarGame / exitCarGame)
    G.showToast(`${fill(G.T().carOver, { score })}${record ? `  ${G.T().newRecord}` : ''}`, Infinity);
    G.updateHud(true);
  }

  G.carCamera = (dt) => G.scrollToward((cg.top + cg.bottom) / 2, dt, 6);

  /* ---------- drawing ---------- */
  G.drawCarGame = (ox, oy) => {
    const W = innerWidth;
    const top = cg.top - oy, road = cg.road - oy;
    // road + shade for contrast
    ctx.fillStyle = 'rgba(10,10,10,.78)'; ctx.fillRect(0, road, W, cg.bottom - cg.road);
    ctx.fillStyle = '#d11717'; ctx.fillRect(0, road, W, 4);
    ctx.fillStyle = 'rgba(255,255,255,.7)';
    for (let x = -cg.scroll; x < W; x += 64) ctx.fillRect(Math.round(x), road + 14, 32, 4);
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(0, top, W, road - top);

    for (const o of cg.obstacles) {
      const fr = o.frames > 1 ? Math.floor(G.t * (o.def.fps || 8)) % o.frames : 0;
      G.drawSpriteFrame(o.def.img, fr, o.def.img.width / o.frames, o.def.img.height, Math.round(o.x - ox), Math.round(o.y - oy), false, o.s);
    }
    const B = G.carParts.bonus;
    if (B) {
      const frames = B.frames || 1, fw = B.img.width / frames;
      for (const q of cg.stars) {
        const fr = Math.floor(G.t * (B.fps || 10) + q.phase * 3) % frames;
        G.drawSpriteFrame(B.img, fr, fw, B.img.height, Math.round(q.x - ox), Math.round(q.y - oy + Math.sin(G.t * 5 + q.phase) * 3), false, q.s);
      }
    }

    const blink = cg.inv > 0 && Math.floor(G.t * 12) % 2 === 0;
    ctx.globalAlpha = blink ? 0.4 : 1;
    G.drawCar(ctx, Math.round(cg.ox - ox), Math.round(cg.oy - oy), {
      ...cg.parts, wheelPos: cg.wheel, tilt: cg.tilt, bodyDy: cg.bounce > 0 ? cg.L.bs : 0,
    });
    ctx.globalAlpha = 1;
    if (cg.shields > 0 || cg.flash > 0) drawShield(ox, oy);
    ctx.font = '12px "Press Start 2P", monospace'; ctx.textAlign = 'center';
    for (const q of cg.texts) {
      ctx.globalAlpha = Math.min(1, q.life * 2); ctx.fillStyle = q.color || '#ffd34d';
      ctx.fillText(q.text, Math.round(q.x - ox), Math.round(q.y - oy));
    }
    ctx.globalAlpha = 1; ctx.textAlign = 'start';
  };
}
