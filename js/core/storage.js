/* =========================================================
   localStorage / sessionStorage with JSON and without crashing
   when the browser blocks storage (private mode, iframes…).
   ========================================================= */
const wrap = (area) => ({
  get(k, d = null) { try { const v = window[area].getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { window[area].setItem(k, JSON.stringify(v)); } catch { /* storage blocked */ } },
  remove(k) { try { window[area].removeItem(k); } catch { /* storage blocked */ } },
});
export const store = wrap('localStorage');
export const session = wrap('sessionStorage');
