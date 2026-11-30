/* =========================================================
   Project page — right column (details, team with roles, what I did) + related projects.
   ========================================================= */
import { esc, txt, tr, t, icon, tagsHTML, inlineMD, projectUrl, teamUrl, CATEGORY_ICONS, teamById, projectMembers, personLink, teamLogoHTML, LINK_ICONS } from '../../core/index.js';

export function sideHTML(p, cat) {
  const rows = [
    p.year ? [t('project.year'), txt(p.year)] : null,
    cat ? [t('project.category'), txt(cat.label)] : null,
  ].filter(Boolean);
  let html = `
    <div class="pp-side-card reveal">
      <h3>${esc(t('project.details'))}</h3>
      <dl>${rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${v}</dd></div>`).join('')}</dl>
      ${(tr(p.tags) || []).length ? `<h4>${esc(t('project.tech'))}</h4>${tagsHTML(p.tags)}` : ''}
    </div>`;
  const team = p.team && teamById(p.team.id);
  const members = projectMembers(p);
  if (team || members.length) {
    html += `
    <div class="pp-side-card pp-team reveal">
      <h3>${icon('users')}${esc(t('project.team'))}</h3>
      ${team ? `<a class="pp-team-head" href="${esc(teamUrl(team.id))}">${teamLogoHTML(team, 'pp-team-logo', p.team.logo || team.logo)}<span><strong>${txt(p.team.name || team.name)}</strong><small>${esc(t('team.open'))} →</small></span></a>` : ''}
      ${members.length ? `<ul class="pp-members">${members.map(({ person, role }) => `
        <li class="${person.me ? 'me' : ''}">
          <span class="pp-member-name">${personLink(person)}${person.me ? `<span class="badge badge-featured">${esc(t('project.you'))}</span>` : ''}</span>
          ${role ? `<span class="pp-member-role">${txt(role)}</span>` : ''}
        </li>`).join('')}</ul>` : ''}
    </div>`;
  }
  const did = (p.whatIDid || p.myRole?.items || []).filter(Boolean);
  if (did.length) {
    html += `
    <div class="pp-side-card pp-role reveal">
      <h3>${esc(t('project.myRole'))}</h3>
      <ul class="pp-role-list">${did.map((it) => `<li>${inlineMD(tr(it))}</li>`).join('')}</ul>
    </div>`;
  }
  return html + checksumsHTML(p);
}

/** downloads with checksums (filled in by tools/checksums.py) — so a visitor can verify the file */
const fmtSize = (n) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
function checksumsHTML(p) {
  const files = (p.links || []).filter((l) => l && l.type === 'download' && l.url && !l.hidden && (l.sha256 || l.md5));
  if (!files.length) return '';
  const hash = (name, value) => (value ? `
        <div class="pp-hash"><span class="pp-hash-name">${name}</span><code>${esc(value)}</code>
          <button type="button" class="pp-copy" data-copy="${esc(value)}" aria-label="${esc(t('project.copy'))} ${name}" title="${esc(t('project.copy'))}">${esc(t('project.copy'))}</button></div>` : '');
  return `
    <div class="pp-side-card pp-checksums reveal">
      <h3>${icon('download')}${esc(t('project.checksums'))}</h3>
      <p class="pp-checksums-intro">${esc(t('project.checksumsIntro'))}</p>
      ${files.map((l) => `
      <div class="pp-file">
        <div class="pp-file-head">${icon(l.icon || LINK_ICONS[l.type])}<strong>${txt(tr(l.label) || t('links.download'))}</strong>
          <small>${esc(decodeURIComponent(l.url.split('/').pop()))}${l.size ? ` · ${fmtSize(l.size)}` : ''}</small></div>
        ${hash('SHA-256', l.sha256)}${hash('MD5', l.md5)}
      </div>`).join('')}
      <details class="pp-checksums-how">
        <summary>${esc(t('project.checksumsHow'))}</summary>
        <dl>
          <dt>Windows (PowerShell)</dt><dd><code>Get-FileHash .\\${esc(t('project.checksumsFile'))} -Algorithm SHA256</code></dd>
          <dt>macOS</dt><dd><code>shasum -a 256 ${esc(t('project.checksumsFile'))}</code></dd>
          <dt>Linux</dt><dd><code>sha256sum ${esc(t('project.checksumsFile'))}</code></dd>
        </dl>
        <p>${esc(t('project.checksumsMatch'))}</p>
      </details>
    </div>`;
}

export function relatedHTML(p, cfg) {
  const rel = (p.related || []).map((rid) => (cfg.projects || []).find((x) => x.id === rid && !x.hidden)).filter(Boolean);
  if (!rel.length) return '';
  return `
  <section class="container pp-related reveal">
    <h2 class="pp-block-title">${esc(t('project.related'))}</h2>
    <div class="pp-related-grid">${rel.map((r) => `
      <a class="pp-related-card" href="${esc(projectUrl(r.id))}" data-pid="${esc(r.id)}">
        ${r.icon ? `<img src="${esc(r.icon)}" alt="">` : `<span class="pp-related-ph">${icon(CATEGORY_ICONS[r.category] || 'cube')}</span>`}
        <span><strong>${txt(r.title)}</strong>${r.summary ? `<small>${txt(r.summary)}</small>` : ''}</span>
      </a>`).join('')}</div>
  </section>`;
}
