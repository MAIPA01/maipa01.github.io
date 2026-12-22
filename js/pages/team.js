/* =========================================================
   MAIPA portfolio — team page: team.html?id=<id from data/teams.json>
   Logo, description, members (with their roles across the team's projects) and projects.
   ========================================================= */
import {
  bootPage, $, esc, txt, tr, t, tf, icon, markdown, loadMarkdownFiles, heroHTML, notFoundHTML,
  teamById, projectsOfTeam, personById, personLink, teamLogoHTML, projectCardHTML,
} from '../core/index.js';

const id = new URLSearchParams(location.search).get('id');
bootPage({ page: 'team', render });

function render() {
  const team = teamById(id);
  const main = $('#main');
  if (!team) { main.innerHTML = notFoundHTML(t('team.notFound'), t('team.notFoundText')); return; }
  loadMarkdownFiles([team.description]).then((loaded) => { if (loaded) render(); });
  const name = tr(team.name);
  document.title = tf('meta.projectTitle', { title: name });
  const projects = projectsOfTeam(team.id);

  // members: team list first, then anyone who appears only in a project
  const ids = [...(team.members || [])];
  projects.forEach((p) => (p.team.members || []).forEach((m) => { if (!ids.includes(m.person)) ids.push(m.person); }));
  const members = ids.map((pid) => {
    const person = personById(pid) || { id: pid, name: pid };
    const roles = projects.map((p) => {
      const m = (p.team.members || []).find((x) => x.person === pid);
      return m && m.role ? { project: p, role: m.role } : null;
    }).filter(Boolean);
    return { person, roles };
  });

  // previous names / logos: from "history", with the projects released under them (same name or logo in the project's "team")
  const history = (team.history || []).map((h) => {
    const under = projects.filter((p) => (p.team.name && tr(p.team.name) === tr(h.name)) || (h.logo && p.team.logo === h.logo));
    const years = under.map((p) => +p.year).filter(Boolean);
    const from = h.from || (years.length ? String(Math.min(...years)) : '');
    const to = h.to || (years.length ? String(Math.max(...years)) : '');
    return { ...h, under, when: from && to && from !== to ? `${from} – ${to}` : from || to };
  });

  main.innerHTML = `${heroHTML({
    cls: ' tp-hero', banner: team.banner, back: ['index.html#projects', t('project.back')], media: teamLogoHTML(team, 'pp-icon tp-logo'),
    badges: `<span class="badge">${icon('users')}${esc(t('team.label'))}</span>
      <span class="badge badge-ghost">${esc(tf('team.counts', { members: members.length, projects: projects.length }))}</span>`,
    title: name, summary: team.summary, links: team.links,
  })}
    <div class="container tp-layout">
      ${team.description ? `<section class="pp-block reveal"><h2 class="pp-block-title">${esc(t('team.about'))}</h2><div class="md">${markdown(tr(team.description))}</div></section>` : ''}
      <section class="pp-block reveal">
        <h2 class="pp-block-title">${esc(t('team.members'))}</h2>
        <div class="tp-members">${members.map(({ person, roles }) => `
          <article class="tp-member${person.me ? ' me' : ''}">
            <div class="tp-member-head">
              ${person.avatar ? `<img class="tp-avatar" src="${esc(person.avatar)}" alt="">` : `<span class="tp-avatar tp-avatar-ph">${esc(String(tr(person.name)).split(/\s+/).map((w) => w[0]).join('').slice(0, 2))}</span>`}
              <div><h3>${personLink(person)}${person.me ? ` <span class="badge badge-featured">${esc(t('project.you'))}</span>` : ''}</h3>
                ${person.title ? `<p class="tp-member-title">${txt(person.title)}</p>` : ''}</div>
            </div>
            ${roles.length ? `<ul class="tp-roles">${roles.map((r) => `<li><a href="project.html?id=${esc(r.project.id)}">${txt(r.project.title)}</a><span>${txt(r.role)}</span></li>`).join('')}</ul>` : ''}
          </article>`).join('')}</div>
      </section>
      ${history.length ? `<section class="pp-block reveal">
        <h2 class="pp-block-title">${esc(t('team.history'))}</h2>
        <div class="tp-history">${history.map((h) => `
          <article class="tp-history-item">
            ${teamLogoHTML({ ...team, name: h.name }, 'tp-history-logo', h.logo)}
            <div>
              <h3>${txt(h.name)}</h3>
              ${h.when ? `<p class="tp-history-when">${esc(h.when)}</p>` : ''}
              ${h.note ? `<p class="tp-history-note">${txt(h.note)}</p>` : ''}
              ${h.under.length ? `<p class="tp-history-projects">${esc(t('team.historyProjects'))} ${h.under.map((p) => `<a href="project.html?id=${esc(p.id)}">${txt(p.title)}</a>`).join(', ')}</p>` : ''}
            </div>
          </article>`).join('')}
          <article class="tp-history-item now">
            ${teamLogoHTML(team, 'tp-history-logo')}
            <div><h3>${esc(name)}</h3><p class="tp-history-when">${esc(t('team.historyNow'))}</p></div>
          </article>
        </div>
      </section>` : ''}
      <section class="tp-projects reveal">
        <h2 class="pp-block-title">${esc(t('team.projects'))}</h2>
        <div class="projects-grid">${projects.map((p) => projectCardHTML(p, { reveal: false })).join('')}</div>
      </section>
    </div>`;
}
