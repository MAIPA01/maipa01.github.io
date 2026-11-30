/* =========================================================
   Every playable character waving (data/game.json → characters,
   animation "wave" from "player"). Locked ones are black silhouettes.
   ========================================================= */
import { cachedImage, spriteInfo, paintFrame } from '../../game/util.js';

/** animates every <canvas data-char-index> inside root; returns stop() */
export function startWaving(root, characters, player = {}) {
  let raf = 0;
  const start = performance.now();
  const canvases = [...root.querySelectorAll('canvas[data-char-index]')];
  const draw = async (now) => {
    const time = (now - start) / 1000;
    await Promise.all(canvases.map(async (cv, n) => {
      const c = characters[+cv.dataset.charIndex];
      const img = c && await cachedImage(c.sprite);
      if (!img) return;
      const { fw, fh, anims } = spriteInfo(c, player);
      const wave = anims.wave || anims.idle;
      // everyone waves, slightly out of sync
      paintFrame(cv, img, wave.frames[Math.floor((time + n * 0.17) * (wave.fps || 4)) % wave.frames.length], fw, fh, c.locked);
    }));
    raf = requestAnimationFrame(draw);
  };
  raf = requestAnimationFrame(draw);
  return () => cancelAnimationFrame(raf);
}
