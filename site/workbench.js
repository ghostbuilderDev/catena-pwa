/* Vues du parcours d'exercice, données métier partagées avec le serveur dans field.js. */
'use strict';
const F = PEC.field;
const fieldNote =
  '<div class="ex-note">EXERCICE · Aucun ordre réel. Saisie et photo à distance des manipulations.</div>';
const refs =
  '<p class="refs">Pages PDF · G = Guide du caténairiste (2021) · M = Mode opératoire (2023). Les consignes locales et notices restent à vérifier.</p>';
const emptyOpt = { '': 'À préciser' };
const qselect = (id, title, choices, value) => select(id, title, { ...emptyOpt, ...choices }, value);
const quote = (id, label, v, max = 120) => input(id, label, v || '', max);
const proofLabel = (k) => F.references[k] || 'Exercice';
const headingStep = (mini, title, desc) =>
  `<div class="run-title"><small>${esc(mini)}</small><b>${esc(title)}</b><span>${esc(desc)}</span></div>`;
function runBar() {
  const s = session;
  if (!mode) {
    const missing = F.issues(draft);
    return `<div class="run-strip">${ico('plan')}${headingStep('Préparation', draft.points.length + ' fiches métier', missing.length ? missing.length + ' point(s) à revoir' : 'Scénario à relire avant diffusion')}${btn('board', 'Préparer', 'arrow', 'run-btn')}</div>`;
  }
  if (s.protocol !== 6)
    return '<div class="ex-note">Ancienne simulation en consultation. Exporter le journal et interrompre avant de figer un nouveau plan.</div>';
  const pos = Object.keys(PEC.phases).indexOf(s.phase) + 1;
  const relevant = s.plan.points.filter((q) => who === 'chef' || q.agent === who);
  const done = relevant.filter((q) => PEC.record(s, q)?.reviewed).length;
  const active = ['pose', 'retrait'].includes(s.phase);
  const stat = s.alert
    ? 'Suspendu · ' + s.alert.text
    : key && !online
      ? 'État incertain · lecture seule'
      : active
        ? done +
          ' / ' +
          relevant.length +
          ' relu(s)' +
          (Number.isFinite(PEC.rank(s)) ? ' · G' + PEC.rank(s) : '')
        : s.read.length + ' / ' + PEC.agents(s).length + ' lectures du plan';
  return `<div class="run-strip">${ico('team')}${headingStep((key ? 'Serveur' : 'Local') + ' · ' + project.actors[who] + ' · ' + pos + '/9', PEC.phases[s.phase], stat)}${btn('board', who === 'chef' ? 'Pilotage' : 'Mes tâches', 'arrow', 'run-btn')}</div>`;
}
function studyForm() {
  const p = draft,
    d = p.study || {},
    dc = p.regime === '1 500 V continu';
  const txt = (k, t, n) => quote(k, t, d[k], n);
  const yn = (k, t) => qselect(k, t, F.yesNo, d[k]);
  const people = F.names(p);
  const grades = Object.fromEntries([1, 2, 3].map((n) => [F.band(p) + n, F.band(p) + n]));
  modal(
    'Étude du scénario',
    fieldNote +
      `<p>${esc(p.regime || 'Régime manquant')} · Modifier le régime dans Dossier et équipe.</p>
 <h3>Pièces et intervenants fictifs</h3>${txt('blue', 'Consigne bleue et indice du schéma')}${txt('staking', 'Piquetage et carnet associé')}${txt('local', 'Consigne locale et mode opératoire')}${txt('notice', 'Avis de travaux de référence')}${txt('access', 'Référence des accès et protections circulation')}${txt('authority', 'Interlocuteur exploitant · étape 1')}
 <h3>Travaux · étape 2</h3><p>Titres fictifs déclarés. PEC ne vérifie ni identité, ni habilitation, ni validité.</p>
 ${people.map((k) => qselect('grade_' + k, esc(p.actors[k]) + (k === 'chef' ? ' · chargé de travaux' : ' · opérateur'), k === 'chef' ? { [F.band(p) + '3']: F.band(p) + '3' } : grades, d.credentials?.[k])).join('')}
 <h3>Zone et arrivées</h3>${txt('arrivals', 'Arrivées possibles séparées par « ; »', 400)}
 <p>Reprendre chaque libellé à l’identique sur une fiche d’encadrement. Inclure les alimentations possibles, dont les postes et feeders concernés. La topologie reste à contrôler sur pièces.</p>
 ${yn('night', 'Nuit ou tunnel')}${yn('third', 'Consignation pour tiers')}${yn('overlap', 'Zones en chevauchement')}${yn('successive', 'Chantiers successifs')}${yn('induction', 'Voisinage HT ou alternatif / induction identifiée')}
 <h3>Cas à examiner</h3>${yn('neutral', 'Neutres concernés')}${yn('cut', 'Ouverture de circuit ou raccordement avec shunt par CV')}${yn('equipment', 'Engin, plateforme ou nacelle')}${yn('other', 'Autres particularités à étudier')}
 ${txt('gap', 'Plus grand écart étudié entre CLR (m)')}<p>En alternatif ou en présence d’induction, l’exercice exclut la valeur limite de 1 000 m et au-delà. G 20, 22, 60 · M 13.</p>
 ${dc ? yn('near', 'Sous-station à moins de 1 000 m') + qselect('groups', 'Groupes de traction exploités', { 1: '1', 2: '2', 3: '3' }, d.groups) : ''}${refs}`,
    'Enregistrer',
    (f) => {
      const credentials = {};
      for (const k of people) {
        credentials[k] = f['grade_' + k];
        delete f['grade_' + k];
      }
      f.gap = f.gap.trim().replace(',', '.');
      change(() => (p.study = { ...f, credentials }));
      board();
    },
  );
}
function editJob(q) {
  const j = q.job || {},
    p = draft,
    cv = F.isCV(q),
    dc = p.regime === '1 500 V continu';
  const txt = (k, t, n) => quote(k, t, j[k], n);
  const choices = (k, t, o) => qselect(k, t, o, j[k]);
  const ids = { limit: F.roles.limit, inter: F.roles.inter, local: F.roles.local };
  if (q.type === 'support') delete ids.inter;
  modal(
    'Fiche du repère ' + q.number,
    fieldNote +
      `<p>${esc(F.types[q.type])} · ${esc(q.location)} · ${esc(p.actors[q.agent] || 'À affecter')} · G${q.pose}</p>
 ${q.type !== 'encadrement' && !cv ? choices('role', 'Fonction dans le plan', ids) : ''}
 ${txt('route', 'Référence du mode spécifique à ce montage')}${txt('gear', 'Identifiant du kit et de sa notice')}
 ${txt('targets', 'Éléments à vérifier par VAT · séparateur « ; »', 400)}
 <p>Décrire chaque élément distinct. Arrivées recensées · ${esc(p.study?.arrivals || 'étude à compléter')}.</p>
 ${
   cv
     ? choices('cv', 'Variante de CV', F.cvTypes) +
       txt('length', 'Longueur en mètres · CV à deux perches') +
       txt('first', '1er côté selon étude · masse si conducteur–masse') +
       txt('second', '2e côté selon étude')
     : choices('circuit', 'Circuit de voie et retour', F.circuits) +
       txt('crct', 'File(s) du retour et repère de terrain') +
       '<p>Monorail et alimentation monophasée sont deux notions distinctes. File isolée exclue. En cas de doute, laisser la fiche incomplète.</p>' +
       (dc && q.type !== 'feeder'
         ? choices('contact', 'Type et prise', {
             porteur: 'Normale ou renforcée · porteur auxiliaire',
             fil: 'Autre cas prévu · fil de contact',
           })
         : '') +
       (!dc && q.type !== 'self' ? choices('self', 'Self prescrite par le gestionnaire', F.yesNo) : '')
 }
 ${refs}`,
    'Enregistrer',
    (f) => {
      if (cv) f.role = 'cv';
      if (q.type === 'encadrement') f.role = 'limit';
      if (q.type === 'self') f.self = 'yes';
      else if (cv || dc) f.self = 'no';
      if (f.length) f.length = f.length.replace(',', '.');
      change(() => (q.job = f));
      board();
    },
  );
}
function summaryRow(q, s = null, problems = []) {
  const bad = !s && problems.some((x) => x.id === q.id);
  let detail = 'G' + q.pose + ' / G' + q.retrait + ' · ' + (project.actors[q.agent] || 'À affecter');
  let badge = bad ? 'À compléter' : 'Aperçu';
  if (s) {
    const r = PEC.record(s, q),
      total = F.steps(project, q, s.phase).length;
    badge = r?.reviewed
      ? 'Relu'
      : r
        ? 'À relire'
        : total
          ? PEC.eligible(s, q)
            ? PEC.traces(s, q).length + ' / ' + total
            : 'En attente'
          : 'Fiche';
    detail = 'G' + q[seqSort()] + ' · ' + (project.actors[q.agent] || '');
  }
  return `<section class="task-row"><span>${iconFor(q.type)}</span><div><b>${esc(q.number)} · ${esc(F.title(q))}</b><small>${esc(q.location)} · ${esc(detail)}</small></div>
 ${btn('sheet-' + q.id, badge, '', bad ? 'waiting' : '')}
 ${!s ? btn('job-' + q.id, 'Configurer', 'edit', 'flat') : btn('dpPoint-' + q.id, 'Plan', 'plan', 'flat')}</section>`;
}
function board() {
  if (!mode) {
    const problems = F.issues(draft),
      points = [...draft.points].sort((a, b) => a.pose - b.pose);
    modal(
      'Préparation du plan',
      fieldNote +
        `<div class="run-grid">${btn('details', 'Dossier', 'edit')}${btn('study', 'Étude et titres', 'log')}${btn('order', 'Rangs', 'team')}</div>
  ${problems.length ? '<details open class="review-warn"><summary>' + problems.length + ' point(s) à revoir</summary>' + problems.map((x) => '<p>' + esc(x.msg) + '</p>').join('') + '</details>' : '<p>Les champs de la simulation sont renseignés. Le plan reste à examiner sur pièces.</p>'}
  <h3>Fiches par ordre de pose</h3>${points.map((q) => summaryRow(q, null, problems)).join('')}
  ${btn('publish', session && session.phase !== 'closed' ? 'Voir l’exercice' : 'Figer le plan', 'arrow', 'wide primary', problems.length > 0 && (!session || session.phase === 'closed'))}
  ${btn('sources', 'Références et limites', 'log', 'flat wide')}`,
    );
  } else {
    const s = session,
      team = who === 'chef',
      closed = s.phase === 'closed';
    const mine = project.points
      .filter((q) => team || q.agent === who)
      .sort((a, b) => a[seqSort()] - b[seqSort()]);
    const name = team ? 'Pilotage' : 'Mes tâches';
    const block = s.alert || !PEC.agents(s).every((k) => s.read.includes(k));
    modal(
      name + ' · R' + s.rev,
      fieldNote +
        `<p>${profile(who)} · ${esc(project.regime)} · ${esc(project.channel)}</p>
  <div class="run-phase">${Object.entries(PEC.phases)
    .map(
      ([k, v], i) =>
        `<span class="${k === s.phase ? 'now' : s.proofs[k] ? 'done' : ''}">${i + 1} · ${v}</span>`,
    )
    .join('')}</div>
  ${s.alert ? '<p class="alert">Suspendu · ' + esc(s.alert.text) + '</p>' : ''}
  ${!closed && !team && !s.read.includes(who) ? btn('read', 'Lire ma révision', 'check', 'wide primary', !!s.alert) : ''}
  ${!closed && team && s.alert ? btn('resolve', 'Consigner la réponse', '', 'wide') : ''}
  ${!closed && !block ? phaseButtons(s, team) : ''}
  ${!closed && PEC.batches(s).length ? btn('dispatchBook', 'Voir les dépêches', 'chat', 'wide') : ''}
  <h3>${team ? 'Équipe' : 'Mes repères'} · ${mine.length}</h3>
  ${mine.map((q) => summaryRow(q, s)).join('')}
  ${btn('history', 'Revoir les contrôles', 'log', 'wide')}${btn('sources', 'Références et limites', 'log', 'flat wide')}`,
    );
  }
  dialog.scrollTop = 0;
}
function phaseButtons(s, chief) {
  const missing = PEC.more(s);
  let html = missing.length
    ? '<p>Retours attendus · ' + missing.map((k) => esc(project.actors[k])).join(', ') + '</p>'
    : '';
  if (missing.includes(who))
    html += btn(
      'participate',
      s.phase === 'meeting' ? 'Confirmer le briefing' : 'Confirmer le rassemblement',
      'check',
      'primary wide',
    );
  if (chief && s.phase === 'work')
    html += btn('post', 'Revue de poste (' + s.posts.length + ')', 'plus', 'primary wide');
  if (chief && s.phase !== 'closed' && !s.alert && !PEC.pending(s).length)
    html += btn(
      'next',
      'Revue · ' + proofLabel(s.phase),
      'arrow',
      'wide',
      missing.length > 0 || (s.phase === 'work' && !s.posts.length),
    );
  return html;
}
function openRecord(kind) {
  const s = session,
    rev = s.version,
    phase = s.phase;
  const isPost = kind === 'post',
    gate = kind === 'next';
  const t = gate
    ? proofLabel(phase)
    : isPost
      ? 'Revue de poste'
      : phase === 'meeting'
        ? 'Retour du briefing'
        : 'Retour du rassemblement';
  const check = (name, label) =>
    `<label class="tick audit"><input required type="checkbox" name="${name}"><span>${esc(label)}</span></label>`;
  const items = gate ? F.gates(s) : [];
  const prev = s.proofs.brief;
  const instructions = isPost
    ? 'Équipotentialité maintenue, liaisons et voisinages revus sur le poste, y compris après déplacement.'
    : phase === 'meeting'
      ? 'Briefing du scénario reçu. Mes limites, les risques et les conditions de rassemblement sont compris.'
      : 'Rassemblement fictif effectué, fin et interdiction d’accès communiquées.';
  modal(
    t,
    fieldNote +
      `<p>R${s.rev} · ${esc(project.ref)} · ${esc(project.limits)} · ${esc(project.channel)}</p>
 ${gate && phase === 'attest' ? '<p>Demande A · ' + esc(prev.ref) + ' · ' + esc(prev.answers.slot) + ' · ' + esc(project.study.authority) + '</p>' : ''}
 ${gate ? items.map((g) => (g.input ? quote(g.id, g.label, '') : check(g.id, g.label + ' (' + g.ref + ')'))).join('') : check('confirm', instructions)}
 ${quote('text', gate ? 'Référence fictive · ' + t : isPost ? 'Poste ou déplacement et observation' : 'Retour personnel fictif', '')}
 ${refs}${btn('alert', 'Doute ou écart', 'warn', 'danger wide')}`,
    'Consigner',
    async (f) => {
      if (rev !== session?.version) throw Error('État modifié. Rouvrir la revue.');
      await act({
        kind,
        text: f.text,
        checked: f.confirm === 'on',
        answers: Object.fromEntries(items.map((g) => [g.id, g.input ? f[g.id] : f[g.id] === 'on'])),
      });
    },
  );
  dialog.scrollTop = 0;
}
function sheet(q, previewPhase) {
  if (!q) return;
  const s = mode ? session : null,
    version = s?.version;
  const phase = previewPhase || (['pose', 'retrait'].includes(s?.phase) ? s.phase : 'pose');
  const errors = F.issues(project).filter((x) => x.id === q.id);
  if (!q.job || !project.study || errors.length)
    return modal(
      'Fiche à préparer',
      '<p>' +
        esc(errors[0]?.msg || 'Compléter l’étude et la fiche.') +
        '</p>' +
        btn('study', 'Étude du scénario', '', 'wide') +
        btn('job-' + q.id, 'Configurer ce repère', 'edit', 'primary wide'),
    );
  if (s && selected !== q.id) focusPoint(q);
  const list = F.steps(project, q, phase),
    done = s?.traces?.[phase + '-' + q.id] || [],
    t = list[done.length],
    r = s && PEC.record(s, q, phase);
  const active =
    s &&
    s.phase === phase &&
    who === q.agent &&
    !s.alert &&
    PEC.agents(s).every((k) => s.read.includes(k)) &&
    PEC.eligible(s, q) &&
    !r;
  const title = (phase === 'pose' ? 'Pose' : 'Dépose') + ' · ' + q.number;
  const caption = `<div class="run-strip">${iconFor(q.type)}${headingStep(project.regime + ' · G' + q[phase], F.title(q), pointPlace(q))}</div>`;
  const detail = (step) =>
    `<b>${esc(step.label)}</b><p>${esc(step.detail)}</p><small>${esc(step.ref)}</small>`;
  const simple = list
    .map(
      (step, i) =>
        `<li class="${done[i] ? 'checked' : ''}">${detail(step)}${done[i] ? '<small>Relevé · ' + stampText(done[i].time) + ' · ' + esc(done[i].value) + '</small>' : ''}</li>`,
    )
    .join('');
  let body =
    fieldNote +
    caption +
    `<p>${esc(project.actors[q.agent])} · ${esc(project.ref)} · ${esc(q.job.route)}</p>`;
  if (s?.proofs?.attest)
    body +=
      '<p>Notification B · ' +
      esc(s.proofs.attest.ref) +
      ' · Échéance fictive ' +
      esc(s.proofs.attest.answers.due) +
      '</p>';
  if (active) {
    body += `<progress value="${done.length}" max="${list.length}"></progress><div class="step-focus"><small>${t ? 'POINT ' + (done.length + 1) + ' SUR ' + list.length : 'FICHE RENSEIGNÉE'}</small>${t ? detail(t) : '<b>Compte rendu attendu</b><p>Ajouter une photo fictive hors de toute manipulation. La relecture du chargé de travaux reste nécessaire.</p>'}${t?.input ? quote('detail', 'Référence fictive de l’appareil', '') : ''}</div>`;
    if (!t) body += btn('declare', 'Photo et compte rendu', 'edit', 'primary wide');
    body += btn('stopSheet', 'Doute · suspendre l’exercice', 'warn', 'danger wide');
    if (phase === 'pose' && done.some((x) => x.id === 'pre0') && /^(pre|vat|after)\d+$/.test(done.at(-1)?.id))
      body += btn('repeatVAT', 'Recommencer les VAT du repère', '', 'wide');
  } else {
    body += `<div class="pair">${btn('poseSheet-' + q.id, 'Pose', '', 'wide ' + (phase === 'pose' ? 'chosen' : ''))}${btn('backSheet-' + q.id, 'Dépose', '', 'wide ' + (phase === 'retrait' ? 'chosen' : ''))}</div>`;
    if (s && !r)
      body +=
        '<p>Consultation · ' +
        (s.alert
          ? 'exercice suspendu'
          : who !== q.agent
            ? 'profil de lecture'
            : 'vérifier la phase, les lectures et la dépêche du groupe') +
        '</p>';
    if (s && s.phase === phase) body += btn('dispatchBook', 'Dépêches', 'chat', 'wide');
    if (r)
      body += `<p>${esc(r.text)} · ${stampText(r.time)}</p><img src="${esc(r.photo)}" class="photo" alt="Justificatif fictif">${r.reviewed ? '<p>Relu · ' + esc(r.review) + '</p>' : who === 'chef' && s.phase === phase && !s.alert && PEC.agents(s).every((k) => s.read.includes(k)) ? btn('review', 'Consigner la relecture', 'check', 'primary wide') + btn('reject', 'Refuser et suspendre', '', 'danger wide') : ''}`;
  }
  body += `<details class="dp-entry" ${!active ? 'open' : ''}><summary>Fiche complète · ${done.length} / ${list.length}</summary><ol class="step-list">${simple}</ol></details>${refs}`;
  if (!mode) body += btn('job-' + q.id, 'Configurer ce repère', 'edit', 'wide');
  modal(title, body, active && t ? 'Confirmer ce point' : '', async (f) => {
    if (session?.version !== version) {
      sheet(getPoint());
      throw Error('État modifié. Vérifier la fiche avant de confirmer.');
    }
    await act({ kind: 'trace', id: q.id, code: t.id, checked: true, text: f.detail || '' });
    sheet(getPoint());
  });
  dialog.scrollTop = 0;
  if (active)
    dialog.querySelector('[data-act=stopSheet]').onclick = async (e) => {
      e.stopPropagation();
      e.currentTarget.disabled = true;
      try {
        if (version !== session?.version) {
          sheet(getPoint());
          throw Error('État modifié. Revoir la fiche et signaler tout écart.');
        }
        await act({
          kind: 'alert',
          id: q.id,
          text: 'Doute ou résultat non conforme · ' + (t?.label || 'Compte rendu'),
        });
        dialog.close();
        toast('Exercice suspendu · aucun appel d’urgence effectué.');
      } catch (error) {
        if (dialog.open) dialog.querySelector('[data-act=stopSheet]')?.removeAttribute('disabled');
        toast(error.message);
      }
    };
}
function reviewLog() {
  const s = session;
  return (
    Object.entries(s.proofs || {})
      .map(
        ([k, r]) =>
          `<article><b>${esc(proofLabel(k))} · ${esc(r.ref)}</b><small>${stampText(r.time)}</small>${F.gates({
            ...s,
            phase: k,
          })
            .map((g) => '<p>' + esc(g.label) + (g.input ? ' · ' + esc(r.answers[g.id]) : '') + '</p>')
            .join('')}</article>`,
      )
      .join('') +
    s.log
      .filter((e) =>
        ['participate', 'post', 'trace', 'repeatVAT', 'reject', 'alert', 'resolve'].includes(e.kind),
      )
      .map(
        (e) =>
          `<article><small>#${e.seq} · ${stampText(e.time)} · ${esc(project.actors[e.by])}</small><b>${esc(PEC.phases[e.phase])} · ${esc(labels[e.kind])} ${esc(e.number)}</b>${esc(e.text)}</article>`,
      )
      .join('')
  );
}
function printChecks(s) {
  if (!s?.protocol) return '';
  return '<h2>EXERCICE · Historique des contrôles déclarés · R' + s.rev + '</h2>' + reviewLog();
}
function referencesPanel() {
  modal(
    'Références et limites',
    fieldNote +
      refs +
      '<h3>Préparation et responsabilités</h3><p>G 6–23, M 2–9 · Le chargé de travaux désigné coordonne la deuxième étape. La demande A, la notification B de l’exploitant et l’avis C sont des références fictives. Les dépêches d’équipe sont séparées de ces documents.</p>' +
      '<h3>Fiches par repère</h3><p>G 24–43 et 58–67, M 10–17 · Les contrôles dépendent du régime, du circuit, du matériel, des arrivées et du plan. Enchaînement réel sans saisie intercalée. Aucune validation physique par une case, une photo ou un horodatage.</p>' +
      '<h3>Cas particuliers et clôture</h3><p>G 44–57, 68–75 et M 18–21 · Les montages particuliers, distances, tiers, zones successives, feeders, neutres et déplacements demandent une étude dédiée. PEC ne calcule ni les risques, ni la couverture électrique, ni le respect des horaires.</p>' +
      '<p>La simulation exclut le travail sous tension. Validation des procédures, titres et moyens de communication par les responsables compétents hors PEC. Aucun ordre de mise sous tension.</p>',
  );
}
