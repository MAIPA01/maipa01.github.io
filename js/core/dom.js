/* =========================================================
   Small DOM / string helpers used everywhere.
   ========================================================= */
import { tr } from './i18n.js';

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const txt = (v) => esc(tr(v) ?? '');
/** true on localhost — drafts ("draft": true in JSON) are shown only there */
export const isLocalPreview = () => ['localhost', '127.0.0.1', '[::1]', ''].includes(location.hostname) || location.hostname.endsWith('.local');
/** "hidden": true hides an item; "draft": true shows it only on localhost */
export const visible = (item) => !!item && !item.hidden && (!item.draft || isLocalPreview());
/** extra class + label for draft items (only ever visible locally) */
export const draftCls = (item) => (item?.draft ? ' is-draft' : '');
export const isExternal = (url) => /^(https?:)?\/\//.test(url) || /^mailto:/.test(url);
/** attributes for an outside link: new tab (but not for e-mail) */
export const newTab = (url) => (url.startsWith('mailto:') ? '' : 'target="_blank" rel="noopener"');
/** seconds → "m:ss.cc" */
export const fmtTime = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(2).padStart(5, '0')}`;
export const projectUrl = (id) => `project.html?id=${encodeURIComponent(id)}`;
export const teamUrl = (id) => `team.html?id=${encodeURIComponent(id)}`;
