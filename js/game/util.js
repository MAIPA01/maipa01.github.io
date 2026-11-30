/* =========================================================
   Small helpers used by every game module.
   ========================================================= */
export const loadImage = (src) => new Promise((resolve, reject) => {
  if (!src) return reject(new Error('no src'));
  const img = new Image();
  img.onload = () => resolve(img);
  img.onerror = reject;
  img.src = src;
});
export const loadImageOrNull = (src) => loadImage(src).catch(() => null);
const imageCache = new Map();
/** the same image is loaded only once (null when it can't be loaded) */
export const cachedImage = (src) => {
  if (!imageCache.has(src)) imageCache.set(src, loadImageOrNull(src));
  return imageCache.get(src);
};
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** do two rectangles {x, y, w, h} overlap? (pad shrinks both a little) */
export const overlaps = (a, b, pad = 0) => a.x + pad < b.x + b.w - pad && a.x + a.w - pad > b.x + pad && a.y + pad < b.y + b.h - pad && a.y + a.h - pad > b.y + pad;
/** "Hello {name}" + { name: 'X' } → "Hello X" */
export const fill = (s, vars) => Object.entries(vars).reduce((acc, [k, v]) => acc.split(`{${k}}`).join(v), String(s));
export { esc as escapeHTML, fmtTime } from '../core/dom.js';
/** localStorage / sessionStorage with JSON (shared with the rest of the site) */
export { store, session } from '../core/storage.js';
export function el(tag, cls, html = '') { const n = document.createElement(tag); n.className = cls; n.innerHTML = html; return n; }
/** frame size + animations of a character: "player" defaults (data/game.json) + the character's own values */
export const spriteInfo = (c, player = {}) => ({
  fw: c?.frameWidth || player.frameWidth || 16,
  fh: c?.frameHeight || player.frameHeight || 16,
  anims: { ...(player.animations || { idle: { frames: [0], fps: 1 } }), ...(c?.animations || {}) },
});
/** fills everything drawn so far with black — locked characters / no car yet */
export function blackout(g, w, h) {
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'source-over';
}
/** draws frame `fr` of a sprite sheet into a canvas of one frame (pickers, finale) */
export function paintFrame(cv, img, fr, fw, fh, silhouette = false) {
  if (cv.width !== fw || cv.height !== fh) { cv.width = fw; cv.height = fh; }
  const g = cv.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.clearRect(0, 0, fw, fh);
  const cols = Math.max(1, Math.floor(img.width / fw));
  g.drawImage(img, (fr % cols) * fw, Math.floor(fr / cols) * fh, fw, fh, 0, 0, fw, fh);
  if (silhouette) blackout(g, fw, fh);
}
/** weighted random pick: items with a "chance" field */
export function pickWeighted(items) {
  const total = items.reduce((a, i) => a + (i.chance ?? 1), 0);
  let r = Math.random() * total;
  for (const i of items) { r -= i.chance ?? 1; if (r <= 0) return i; }
  return items[items.length - 1];
}

