/* =========================================================
   Car parts from data/game.json → "car" (images in assets/game/car/):
     bodies      body without wheels; can be animated ("frames", "fps")
     wheels      wheel spin animation: frames side by side, "size" px each
     obstacles   things on / above the road
     upgrades    tuning icons + "effect"
     bonus       stars above ramps
   Every part can override "pixelScale". A body can override "wheelAnchors",
   "exhaust", "hitbox" and "size". wheelAnchors are the CENTRES of the wheels
   in body pixels — a wheel of any size / scale is drawn centred on them.
   ========================================================= */
import { loadImageOrNull } from '../util.js';

export async function installCarParts(G) {
  const { CAR, S } = G;
  const load = async (list, key) => Promise.all((list || []).filter((it) => !it.hidden).map(async (it) => ({ ...it, img: await loadImageOrNull(it[key]) })));
  const [bodies, wheels, obstacles, upgrades, bonusImg] = CAR.enabled
    ? await Promise.all([load(CAR.bodies, 'sprite'), load(CAR.wheels, 'sprite'), load(CAR.obstacles, 'sprite'), load(CAR.upgrades, 'icon'), loadImageOrNull(CAR.bonus?.sprite)])
    : [[], [], [], [], null];
  G.carParts = {
    bodies: bodies.filter((b) => b.img),
    wheels: wheels.filter((w) => w.img),
    obstacles: obstacles.filter((o) => o.img),
    upgrades,
    bonus: bonusImg ? { ...CAR.bonus, img: bonusImg } : null,
  };
  /** pixel scale of a car part: its own "pixelScale" → car.pixelScale → global pixelScale */
  G.scaleOf = (part) => part?.pixelScale || CAR.pixelScale || S;
  G.carReady = () => CAR.enabled && G.carParts.bodies.length > 0;
  /** the car is yours after finding the car easter egg */
  G.hasCar = () => G.carReady() && G.eggs().some((e) => e.action === 'car-game' && G.eggFound(e.id));

  /* ---------- owning / equipping ---------- */
  /** free, unlocked by an easter egg, or bought */
  G.partOwned = (kind, it, p = G.progress()) => G.isUnlockedBy(it) && (!it.price || !!it.unlock || p.owned.includes(`${kind}:${it.id}`));
  const pick = (list, kind, id) => {
    const p = G.progress();
    return list.find((i) => i.id === id && G.partOwned(kind, i, p)) || list.find((i) => !i.price && !i.unlock) || list[0];
  };
  /** equipped body / wheels (falls back to the free ones) */
  G.carEquip = () => {
    const { equip } = G.progress();
    return { body: pick(G.carParts.bodies, 'body', equip.body), wheels: pick(G.carParts.wheels, 'wheels', equip.wheels) };
  };
  /** summed effects of the owned tuning: { jumpMultiplier, airJumps, shields } */
  G.carEffects = () => {
    const p = G.progress();
    const fx = { jumpMultiplier: 1, airJumps: 0, shields: 0 };
    G.carParts.upgrades.filter((u) => G.partOwned('upgrade', u, p)).forEach((u) => {
      const e = u.effect || {};
      if (e.jumpMultiplier) fx.jumpMultiplier *= e.jumpMultiplier;
      fx.airJumps += e.airJumps || 0;
      fx.shields += e.shields || 0;
    });
    return fx;
  };

  /* ---------- geometry ---------- */
  const opaqueBox = new Map();   // body image → bounding box of non-transparent pixels (frame 0)
  function bodyBox(img, fw, fh) {
    const key = `${img.src}|${fw}|${fh}`;
    if (opaqueBox.has(key)) return opaqueBox.get(key);
    let box = { x: 0, y: 0, w: fw, h: fh };
    try {
      const cv = document.createElement('canvas'); cv.width = fw; cv.height = fh;
      const c = cv.getContext('2d'); c.drawImage(img, 0, 0, fw, fh, 0, 0, fw, fh);
      const d = c.getImageData(0, 0, fw, fh).data;
      let x0 = fw, y0 = fh, x1 = -1, y1 = -1;
      for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) if (d[(y * fw + x) * 4 + 3] > 0) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
      if (x1 >= 0) box = { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
    } catch { /* file:// or tainted canvas → whole frame */ }
    opaqueBox.set(key, box);
    return box;
  }

  /**
   * Everything needed to place, draw and collide a body + wheels combination.
   * All values in page px, relative to the top-left corner of the body sprite ("origin").
   */
  G.carLayout = (body, wheels) => {
    const bs = G.scaleOf(body), ws = G.scaleOf(wheels);
    const frames = body?.frames || 1;
    const fw = body?.size?.w || (body?.img ? body.img.width / frames : 32);
    const fh = body?.size?.h || (body?.img ? body.img.height : 16);
    const anchors = body?.wheelAnchors || CAR.wheelAnchors || [[7, 13], [26, 13]];
    const wsize = wheels?.size || CAR.wheelSize || 8;
    const wcount = Array.isArray(wheels?.frames) ? wheels.frames.length : wheels?.frames || (wheels?.img ? Math.max(1, Math.floor(wheels.img.width / wsize)) : 1);
    const wseq = Array.isArray(wheels?.frames) ? wheels.frames : [...Array(wcount).keys()];
    const r = (wsize * ws) / 2;
    const contactY = Math.max(...anchors.map(([, ay]) => ay * bs + r));
    // bounds of the whole car (body + wheels)
    const bb = body?.img ? bodyBox(body.img, fw, fh) : { x: 0, y: 0, w: fw, h: fh };
    let minX = bb.x * bs, minY = bb.y * bs, maxX = (bb.x + bb.w) * bs, maxY = (bb.y + bb.h) * bs;
    anchors.forEach(([ax, ay]) => { minX = Math.min(minX, ax * bs - r); minY = Math.min(minY, ay * bs - r); maxX = Math.max(maxX, ax * bs + r); maxY = Math.max(maxY, ay * bs + r); });
    const hbCfg = body?.hitbox || CAR.hitbox;
    const hitbox = hbCfg
      ? { x: hbCfg.x * bs, y: hbCfg.y * bs, w: hbCfg.w * bs, h: hbCfg.h * bs }
      : { x: minX + bs, y: minY + bs, w: maxX - minX - 2 * bs, h: maxY - minY - 2 * bs };   // auto: the visible car, 1 px smaller
    return {
      bs, ws, fw, fh, frames, fps: body?.fps || 8, anchors, wsize, wseq, r, contactY,
      bounds: { minX, minY, maxX, maxY },
      hitbox,
      pivot: [anchors[0][0] * bs, contactY],                 // rear wheel on the road: the car tilts around it
      wheelbase: (anchors[anchors.length - 1][0] - anchors[0][0]) * bs,
      wheelX: anchors.map(([ax]) => ax * bs),
      exhaust: body?.exhaust || CAR.exhaust || [1, fh * 0.7],
    };
  };

  /**
   * Draws the car with its body origin at (x, y).
   * wheelPos: distance driven in px (wheel animation), tilt: radians (positive = nose up),
   * bodyDy: suspension offset of the body in px, zoom: extra scale (garage previews).
   */
  G.drawCar = (c, x, y, { body, wheels, wheelPos = 0, tilt = 0, bodyDy = 0, zoom = 1, time = G.t } = {}) => {
    const L = G.carLayout(body, wheels);
    const [px, py] = L.pivot;
    c.save();
    c.translate(x, y);
    c.scale(zoom, zoom);
    c.translate(px, py); c.rotate(-tilt); c.translate(-px, -py);
    if (body?.img) {
      const fr = L.frames > 1 ? Math.floor(time * L.fps) % L.frames : 0;
      c.drawImage(body.img, fr * L.fw, 0, L.fw, L.fh, 0, Math.round(bodyDy), L.fw * L.bs, L.fh * L.bs);
    }
    if (wheels?.img) {
      const spin = Math.floor((wheelPos / (Math.PI * L.r * 2)) * L.wseq.length) % L.wseq.length;
      const fr = L.wseq[spin] || 0;
      const d = L.wsize * L.ws;
      L.anchors.forEach(([ax, ay]) => c.drawImage(wheels.img, fr * L.wsize, 0, L.wsize, L.wsize, ax * L.bs - d / 2, ay * L.bs - d / 2, d, d));
    }
    c.restore();
  };

  /** a point given in body pixels, rotated like drawCar → page px */
  G.carPoint = (L, x, y, lx, ly, tilt) => {
    const [px, py] = L.pivot;
    const dx = lx * L.bs - px, dy = ly * L.bs - py, a = -tilt;
    return [x + px + dx * Math.cos(a) - dy * Math.sin(a), y + py + dx * Math.sin(a) + dy * Math.cos(a)];
  };

  /** small preview canvas (garage, HUD): the whole car at 1 body pixel = 1 canvas pixel */
  G.paintCarPreview = (cv, body, wheels) => {
    const L = G.carLayout(body, wheels);
    const k = 1 / L.bs;
    const { minX, minY, maxX, maxY } = L.bounds;
    cv.width = Math.max(1, Math.ceil((maxX - minX) * k));
    cv.height = Math.max(1, Math.ceil((maxY - minY) * k));
    const c = cv.getContext('2d');
    c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, cv.width, cv.height);
    G.drawCar(c, -minX * k, -minY * k, { body, wheels, zoom: k, time: 0 });
  };
}
