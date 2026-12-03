/* =========================================================
   FOLK DANCE — E on an easter egg with "action": "dance" (the folk card).
   Every character dances with its own frames (idle / run / jump / wave),
   so no extra pixel art is needed: an 8-beat loop loosely after the
   krakowiak —
     1–2  a hop with a heel click (hołubiec)       — "jump" frame + sparkle
     3–4  side steps, turning each beat             — "run" frames
     5–6  a spin (the sprite narrows to its edge and opens mirrored)
     7–8  hands up, bouncing                        — "wave" frames
   with ribbons in the colours of the Łowicz stripes and a short tune.
   Moving, jumping or E again stops it.
   ========================================================= */
const BEAT = 0.34;            // s per beat (~176 bpm)
const LOOPS = 2;
const RIBBONS = ['#d11717', '#ff8a00', '#ffd34d', '#2f9e44', '#1c7ed6', '#7b2fbe'];
// two notes per beat (D major, a made-up krakowiak-ish line); 0 = rest
const TUNE = [587, 740, 880, 740, 659, 784, 988, 784, 880, 740, 587, 659, 740, 659, 587, 0];

export function installDance(G) {
  const { player: p, S } = G;

  G.startDance = () => {
    p.dance = { t: 0, half: -1 };
    p.emote = 0;
  };
  G.stopDance = () => { p.dance = null; p.danceFx = null; };

  /** every frame while dancing (called from the player's animation): frame + offsets for the drawing */
  G.updateDance = (dt) => {
    const d = p.dance;
    d.t += dt;
    if (d.t >= BEAT * 8 * LOOPS) { G.stopDance(); return false; }
    const beats = d.t / BEAT, b = Math.floor(beats) % 8, f = beats % 1;
    const fx = { dx: 0, dy: 0, sx: 1, sy: 1 };
    let anim = 'idle';
    if (b < 2) {                       // hop + heel click
      anim = 'jump';
      fx.dy = -Math.sin(f * Math.PI) * 5 * S;
      if (f < 0.12) { fx.sy = 0.92; fx.sx = 1.06; }          // squash on landing / take-off
      if (f >= 0.5 && f - dt / BEAT < 0.5) sparkle();
    } else if (b < 4) {                // side steps
      anim = 'run';
      p.facing = b === 2 ? 1 : -1;
      fx.dx = Math.sin((b - 2 + f) * Math.PI) * 3 * S;
      fx.dy = -Math.abs(Math.sin(f * Math.PI)) * S;
    } else if (b < 6) {                // spin: cos of the angle = how wide the sprite looks
      fx.sx = Math.cos((b - 4 + f) * Math.PI * 2);
      if (Math.abs(fx.sx) < 0.12) fx.sx = 0.12 * Math.sign(fx.sx || 1);
      fx.dy = -S;
    } else {                           // hands up
      anim = 'wave';
      fx.dy = -Math.abs(Math.sin(f * Math.PI)) * 1.5 * S;
    }
    if (!G.look?.anims[anim]) anim = 'idle';
    if (anim !== p.anim) { p.anim = anim; p.animT = 0; } else p.animT += dt;
    p.danceFx = fx;

    // two notes and a few ribbons every beat
    const half = Math.floor(beats * 2);
    if (half !== d.half) {
      d.half = half;
      const note = TUNE[half % TUNE.length];
      if (note) G.blip(note, 0.09, 'triangle');
      if (half % 2 === 0) ribbons(b === 4 ? 6 : 3);
    }
    return true;
  };

  function ribbons(n) {
    for (let i = 0; i < n; i++) {
      const side = Math.random() < 0.5 ? -1 : 1;
      G.particles.push({
        x: p.x + p.w / 2 + side * p.w * 0.4, y: p.y + p.h * (0.3 + Math.random() * 0.4),
        vx: side * (40 + Math.random() * 70), vy: -60 - Math.random() * 80, g: 160,
        life: 0.7 + Math.random() * 0.4, max: 1.1, fade: true, s: S, c: RIBBONS[(Math.random() * RIBBONS.length) | 0],
      });
    }
  }
  function sparkle() {   // the heel click
    for (let i = 0; i < 5; i++) {
      G.particles.push({ x: p.x + p.w / 2, y: p.y + p.h - 2 * S, vx: (Math.random() - 0.5) * 120, vy: -Math.random() * 90, g: 300, life: 0.3, max: 0.3, fade: true, s: S, c: '#ffd34d' });
    }
  }
}
