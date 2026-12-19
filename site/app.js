'use strict';
const paths = {
  plan: 'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16',
  team: 'M15 20v-2a5 5 0 00-5-5H7a5 5 0 00-5 5v2M12 7a3.5 3.5 0 11-7 0 3.5 3.5 0 117 0M16 4a3 3 0 010 6m2 4q4 1 4 6',
  log: 'M6 3h14v18H6a3 3 0 010-6h14M3 18V6a3 3 0 013-3m3 5h7m-7 3h4',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  fit: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  undo: 'M9 4L3 10l6 6M3 10h11q7 0 7 9',
  redo: 'M15 4l6 6-6 6m6-6H10q-7 0-7 9',
  out: 'M4 15v6h16v-6M12 3v13m-5-5 5 5 5-5',
  in: 'M4 15v6h16v-6M12 16V3M7 8l5-5 5 5',
  arrow: 'M3 12h17m-7-7 7 7-7 7',
  close: 'M5 5l14 14M19 5 5 19',
  edit: 'M4 16 16 4l4 4L8 20H4zM14 6l4 4',
  trash: 'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
  menu: 'M3 6h18M3 12h18M3 18h18',
  line: 'M4 20 20 4M3 17h4v4H3zM17 3h4v4h-4z',
  text: 'M4 7V4h16v3m-8-3v16m-4 0h8',
  pc: 'M3 4h18v13H3zM8 21h8m-4 0v-4',
  net: 'M4 12h16M12 4v16M20 12a8 8 0 11-16 0 8 8 0 1116 0',
  warn: 'M12 3 2 21h20zM12 10v4m0 3v.2',
  chat: 'M3 4h18v13H9l-6 4zM8 9h8m-8 4h4',
  image: 'M3 4h18v16H3zM3 17l7-7 6 6 3-3 2 2M16 8h.1',
  check: 'M4 12l5 5L20 6',
  layers: 'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  copy: 'M8 8h13v13H8zM16 5V3H3v13h2',
};
const ico = (k) =>
  k
    ? `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[k]}"/></svg>`
    : '';
const btn = (a, t, i = '', cls = '', disabled = false, title = t) =>
  `<button type="button" class="${cls}" data-act="${esc(a)}" ${disabled ? 'disabled' : ''} title="${esc(title)}" aria-label="${esc(title)}">${ico(i)}${esc(t)}</button>`;
const icon = (a, t, i, disabled = false) => btn(a, '', i, 'square', disabled, t);
const input = (k, t, v, max = 120, type = 'text') =>
  `<label>${t}<input name="${k}" type="${type}" value="${esc(v)}" maxlength="${max}" ${type === 'number' ? 'min="1" max="999"' : ''}></label>`;
const opts = (items, v) =>
  Object.entries(items)
    .map(([k, t]) => `<option value="${esc(k)}" ${v === k ? 'selected' : ''}>${esc(t)}</option>`)
    .join('');
const select = (k, t, items, v) => `<label>${t}<select name="${k}">${opts(items, v)}</select></label>`;
const dialog = $('modal'),
  statusText = $('sync');
let mode = 0,
  who = 'chef',
  key = '',
  session = null,
  localSession = null,
  online = false,
  busy = false,
  lastSeen = 0,
  stamp = 0,
  db = null,
  serial = 0,
  saveQueue = Promise.resolve(),
  conflict = false;
let draft,
  project,
  selected = null,
  zoom = 1,
  addType = null,
  undo = [],
  redo = [],
  filter = 'all',
  contrast = false;
const agentsOf = (p) => Object.fromEntries(Object.entries(p.actors).filter(([a]) => a !== 'chef'));
const getPoint = () => project.points.find((x) => x.id === selected);
const basePlan = () => ({
  title: 'Faisceau Nord',
  line: 'Ligne école · V1 / V2',
  limits: 'S01 à S07',
  ref: 'EX-01 / indice A',
  regime: '25 kV alternatif',
  channel: 'Canal école 1',
  actors: { chef: 'Responsable', a: 'Agent A', b: 'Agent B' },
  source: 'Schéma école',
  bg: 'demo',
  ratio: 5 / 3,
  marks: [],
  points: ['support', 'feeder', 'volante', 'rail', 'self', 'encadrement'].map((type, i) => {
    const x = [14, 26, 50, 62, 74, 86][i],
      y = [40, 62, 40, 62, 40, 62][i];
    const q = {
      id: 'p-' + i,
      type,
      number: String(i + 1),
      location: 'V' + ((i % 2) + 1) + ' · S0' + [1, 2, 4, 5, 6, 7][i],
      note: '',
      size: 1,
      x,
      y,
      lx: i === 2 ? 34 : x + 4,
      ly: y + (i % 2 ? 16 : -12),
      agent: i % 2 ? 'b' : 'a',
      pose: 1 + Math.floor(i / 2),
      retrait: 3 - Math.floor(i / 2),
    };
    if (type === 'volante') curve(q);
    return q;
  }),
});
function demo() {
  const p = basePlan();
  Object.assign(p, F.sample(p));
  p.actors.chef = 'CTC école';
  p.points[0].job.role = 'local';
  p.points[2].pose = 4;
  p.points[5].pose = 1;
  p.points[5].agent = 'a';
  p.points[0].pose = 3;
  p.study.arrivals = 'Amont école;Aval école';
  p.points[1].job.targets = 'Amont école';
  p.points[5].job.targets = 'Aval école';
  p.points[0].job.targets = 'Support école et élément associé';
  for (const q of p.points) q.retrait = F.rankBack(p, q);
  return p;
}
function toast(t) {
  if (dialog.open) {
    let box = dialog.querySelector('.alert.error');
    if (!box) {
      box = document.createElement('p');
      box.className = 'alert error';
      box.role = 'alert';
      dialog.querySelector('form').appendChild(box);
    }
    box.textContent = t;
    box.scrollIntoView({ block: 'nearest' });
    return;
  }
  $('toast').hidden = false;
  $('toast').textContent = t;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => ($('toast').hidden = true), 4400);
}
function modal(title, body, ok = '', fn = null) {
  dialog.innerHTML = `<form><div class="row"><h2>${esc(title)}</h2>${icon('close', 'Fermer', 'close')}</div>${body}${ok ? `<footer>${btn('close', 'Annuler')}<button class="primary" type="submit">${esc(ok)}</button></footer>` : ''}</form>`;
  dialog.querySelector('form').onsubmit = async (e) => {
    e.preventDefault();
    const f = e.currentTarget,
      submit = f.querySelector('[type=submit]');
    if (!submit || submit.disabled) return;
    submit.disabled = true;
    try {
      await fn(Object.fromEntries(new FormData(f)));
      if (dialog.contains(f)) dialog.close();
    } catch (err) {
      toast(err.message);
    } finally {
      submit.disabled = false;
    }
  };
  if (!dialog.open) dialog.showModal();
}
function dbOpen() {
  return new Promise((ok, no) => {
    const r = indexedDB.open('pec-studio-04', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('data');
    r.onsuccess = () => ok(r.result);
    r.onerror = no;
  });
}
function store(k, value, expected) {
  return new Promise((ok, no) => {
    const tx = db.transaction('data', value ? 'readwrite' : 'readonly'),
      os = tx.objectStore('data'),
      r = os.get(k);
    let old;
    r.onsuccess = () => {
      old = r.result;
      if (value) {
        if ((old?.version || 0) !== expected) {
          tx.abort();
          return;
        }
        os.put(value, k);
      }
    };
    tx.oncomplete = () => ok(old);
    tx.onabort = () => no(Error('Conflit ou stockage plein. Exporter le brouillon avant de recharger.'));
  });
}
function persist() {
  const plan = structuredClone(draft);
  statusText.textContent = 'Sauvegarde…';
  saveQueue = saveQueue
    .then(async () => {
      if (!db || conflict) throw Error('Mémoire temporaire · exporter le plan');
      await store('draft', { version: serial + 1, plan }, serial);
      serial++;
      statusText.textContent = 'Brouillon enregistré';
    })
    .catch((e) => {
      conflict = true;
      statusText.textContent = 'Non enregistré';
      banner();
      toast(e.message);
    });
}
function change(fn) {
  if (mode !== 0) return;
  const old = structuredClone(draft);
  try {
    fn();
    PEC.check(draft, false);
    undo.push(old);
    if (undo.length > 40) undo.shift();
    redo = [];
    persist();
  } catch (e) {
    draft = project = old;
    toast(e.message);
  }
  resetTool();
  render();
}
function resetTool() {
  start = null;
  addType = null;
}
function swap(old, next) {
  if (old.length) {
    next.push(draft);
    draft = project = old.pop();
    selected = null;
    resetTool();
    render();
    persist();
  }
}
function replace(p) {
  PEC.check(p, false);
  change(() => {
    draft = project = p;
    selected = null;
    zoom = 1;
    contrast = false;
  });
}
function page(n) {
  if (!session && n !== 0) {
    if (key && who !== 'chef') return toast('Aucun exercice affecté.');
    return publish();
  }
  if (n === 0 && key && who !== 'chef') return toast('Conception réservée au responsable.');
  mode = n;
  project = mode === 0 ? draft : session.plan;
  filter = 'all';
  selected = project.points.find((q) => q.agent === who)?.id || project.points[0]?.id;
  zoom = 1;
  contrast = false;
  resetTool();
  render();
}
const titles = ['Conception', 'Coordination', 'Journal'];
function banner() {
  const a = $('state');
  a.hidden = true;
  if (key && !online) {
    a.hidden = false;
    a.textContent = 'Connexion perdue · état incertain · aucun envoi hors ligne';
  } else if (session?.alert && session.phase !== 'closed') {
    a.hidden = false;
    a.textContent =
      'Exercice suspendu · ' + (1 + (session.queue?.length || 0)) + ' écart(s) · ' + session.alert.text;
  } else if (conflict) {
    a.hidden = false;
    a.textContent = 'Brouillon non enregistré · exporter le fichier JSON';
  }
}
function render() {
  banner();
  $('tabs').innerHTML = titles
    .map((t, i) => btn('tab' + i, t, ['plan', 'team', 'log'][i], mode === i ? 'current' : ''))
    .join('');
  $('connection').innerHTML = ico(key ? 'net' : 'pc') + (key ? (online ? 'Serveur' : 'Déconnecté') : 'Local');
  $('menu').innerHTML = ico('menu');
  $('run').innerHTML = runBar();
  $('heading').innerHTML =
    `<div><div class="title"><h1>${esc(project.title)}</h1><span class="tag">${mode === 0 ? 'Brouillon' : 'Rév. ' + session.rev}</span>${mode === 0 ? icon('details', 'Modifier le dossier', 'edit') : ''}</div><div class="meta">${[project.line, project.limits, project.regime, project.ref].filter(Boolean).map(esc).join(' &nbsp; / &nbsp; ')}</div></div><div class="actions">${mode === 0 ? btn('new', 'Nouveau', 'plus') + btn('export', 'Exporter', 'out') + btn('publish', session && session.phase !== 'closed' ? 'Voir l’exercice' : 'Figer le plan', 'arrow', 'primary') : btn('dispatchBook', 'Dépêches', 'log', 'primary') + btn('report', 'Exporter', 'out') + btn('alert', 'Signaler un écart', 'warn', 'danger', session.phase === 'closed')}</div>`;
  document.body.className = ['editor', 'coord', 'journal'][mode];
  $('left').innerHTML = mode === 0 ? palette() : teamPanel();
  $('tools').innerHTML =
    `<div class="tools">${mode === 0 ? icon('undo', 'Annuler', 'undo', !undo.length) + icon('redo', 'Rétablir', 'redo', !redo.length) + '<i></i>' + icon('contrast', 'Contraste du fond', 'image') : btn('messages', 'Échanges', 'chat', 'flat')}<span class="papername">${esc(project.source)}</span></div><div class="tools">${icon('zoom-', 'Réduire', 'minus')}<b id="percent"></b>${icon('zoom+', 'Agrandir', 'plus')}${icon('fit', 'Ajuster', 'fit')}${icon('full', 'Agrandir la zone du plan', 'layers')}</div>`;
  $('background').style.filter = contrast ? 'contrast(1.35)' : '';
  panel();
  sequence();
  draw();
  hint();
}
function palette() {
  return `<div class="row"><h2>Symboles</h2><span class="count">6</span></div><div class="palette">${LEGEND.map((l, i) => `<button data-act="add-${l.id}" title="${l.label}" class="${addType === l.id ? 'chosen' : ''}">${iconFor(l.id)}${short[i]}</button>`).join('')}</div>
 <h3>Dessin</h3><div class="pair">${btn('add-line', 'Trait', 'line', addType === 'line' ? 'chosen' : '')}${btn('add-text', 'Texte', 'text', addType === 'text' ? 'chosen' : '')}</div>
 ${project.marks.length ? btn('marks', 'Tracés (' + project.marks.length + ')', 'edit', 'wide') : ''}
 <h3>Fond de plan</h3>${btn('import', 'Image ou PDF', 'in', 'wide')}${btn('open', 'Ouvrir un plan', 'plan', 'wide')}
 <div class="footnote">Choisir un symbole, puis toucher sa position sur le schéma.</div>`;
}
function hint() {
  $('hint').innerHTML = addType
    ? `<b>${start ? 'Placer la seconde extrémité' : 'Toucher le plan pour ajouter le ' + (addType === 'line' ? 'trait' : addType === 'text' ? 'texte' : 'symbole')}</b>${btn('cancel', 'Annuler', 'close', 'flat')}`
    : mode === 0
      ? `<span>${contrast ? 'Contraste renforcé · affichage seul' : 'Glisser le symbole ou son numéro jaune séparément.'}</span><b>${project.points.length} repère${project.points.length === 1 ? '' : 's'}</b>`
      : `<span>${esc(project.channel)} · ${esc(project.actors[who])}</span><b>${PEC.phases[session.phase]}</b>`;
}
const seqSort = () =>
  mode !== 0 && ['retrait', 'end', 'closed'].includes(session.phase) ? 'retrait' : 'pose';
function sequence() {
  const k = seqSort(),
    qs = [...project.points].sort((a, b) => a[k] - b[k]);
  let last = 0;
  $('strip').innerHTML =
    `<div class="row"><h2>Ordre de ${k}</h2>${mode === 0 ? btn('dispatchBook', 'Dépêches', 'log', 'flat') + btn('order', 'Organiser', 'edit', 'flat') : btn('mine', filter === 'all' ? 'Mes repères' : 'Tous les repères', '', 'flat', who === 'chef')}</div><div class="steps">${
      qs
        .filter((q) => filter === 'all' || q.agent === who)
        .map((q) => {
          const group = last !== q[k] ? `<span>G${q[k]}</span>` : '';
          last = q[k];
          return (
            group +
            `<button data-act="point-${q.id}" class="${(q.id === selected ? 'chosen ' : '') + (mode === 1 && PEC.record(session, q, k) && !PEC.record(session, q, k).reviewed ? 'waiting' : '')}" title="${esc(q.location)}">${iconFor(q.type)}<b>${esc(q.number)}</b>${mode !== 0 && PEC.record(session, q, k)?.reviewed ? ico('check') : ''}</button>`
          );
        })
        .join('') || 'Aucun repère'
    }</div>`;
}
function panel() {
  const q = getPoint(),
    el = $('inspector');
  if (mode === 2) {
    el.innerHTML = journal();
    return;
  }
  if (mode === 1) {
    el.innerHTML = agentPanel(q);
    return;
  }
  el.innerHTML =
    `<div class="row"><h2>Propriétés</h2>${q ? icon('delete', 'Supprimer le repère', 'trash') : ''}</div>` +
    (!q
      ? `<p>Sélectionner un repère sur le plan pour modifier ses propriétés.</p>${btn('details', 'Dossier et équipe', 'team', 'wide')}`
      : `
 <div class="focus">${iconFor(q.type)}<div><strong>Repère ${esc(q.number)}</strong><small>${esc(LEGEND.find((l) => l.id === q.type).label)}</small></div></div>
 ${select('type', 'Connexion', Object.fromEntries(LEGEND.map((s, i) => [s.id, short[i]])), q.type)}
 <div class="pair">${input('number', 'Numéro', q.number, 12)}<label>Taille<div class="size">${icon('small', 'Diminuer', 'minus')}${Math.round(q.size * 100)}%${icon('big', 'Augmenter', 'plus')}</div></label></div>
 ${btn('job-' + q.id, 'Fiche métier', 'edit', 'wide') + btn('sheet-' + q.id, 'Aperçu des contrôles', 'log', 'flat wide')}
 ${input('location', 'Localisation', q.location, 80)}
 <details class="dp-entry" ${q.track || q.support || q.pk || q.signal ? 'open' : ''}><summary>Voie, support, PK et signalisation</summary>
 ${input('track', 'Voie', q.track, 60)}${input('support', 'N° de support', q.support, 60)}${input('pk', 'PK', q.pk, 60)}${input('signal', 'Drapeau et lampe bleue', q.signal, 60)}</details>
 <div class="pair">${input('pose', 'Rang de pose', q.pose, 3, 'number')}${input('retrait', 'Rang de retrait', q.retrait, 3, 'number')}</div>
 ${select('agent', 'Agent affecté', { '': 'À affecter', ...agentsOf(project) }, q.agent)}
 ${input('note', 'Observation', q.note, 180)}
 ${btn('details', 'Modifier l’équipe', 'team', 'flat')}${q.type === 'volante' ? '<p>Ajuster l’arc par ses deux extrémités.</p>' : ''}`);
}
$('inspector').onchange = (e) => {
  if (mode === 0 && getPoint()) {
    const q = getPoint(),
      k = e.target.name;
    if (!k) return;
    change(() => {
      q[k] = ['pose', 'retrait'].includes(k) ? Number(e.target.value) : e.target.value.trim();
      if (k === 'type') delete q.job;
      if (k === 'type' && q.type === 'volante') curve(q);
    });
  }
};
function details() {
  const p = draft;
  modal(
    'Dossier et équipe',
    input('title', 'Nom du dossier', p.title) +
      input('line', 'Ligne et voies', p.line) +
      input('limits', 'Limites du secteur', p.limits) +
      input('ref', 'Document de référence et indice', p.ref) +
      select(
        'regime',
        'Régime déclaré',
        {
          '': 'À préciser',
          '25 kV alternatif': '25 kV alternatif',
          '1 500 V continu': '1 500 V continu',
          '2 × 25 kV alternatif': '2 × 25 kV alternatif',
          'Autre / mixte': 'Autre / mixte',
        },
        p.regime,
      ) +
      input('channel', 'Canal de communication de l’exercice', p.channel) +
      '<h3>Profils fictifs</h3><div class="pair">' +
      PEC.team
        .map((a) =>
          input(
            'user' + a,
            a === 'chef' ? 'Chargé de travaux' : 'Profil ' + a.toUpperCase(),
            p.actors[a] || '',
            48,
          ),
        )
        .join('') +
      '</div><p>Un changement de régime réinitialise l’étude et les fiches du brouillon. Laisser les profils inutilisés vides. Les clés serveur restent associées aux lettres des profils.</p>',
    'Enregistrer',
    (f) => {
      const p = structuredClone(draft);
      p.actors = {};
      for (const [k, v] of Object.entries(f)) {
        if (k.startsWith('user')) {
          if (v.trim()) p.actors[k.slice(4)] = v.trim();
        } else p[k] = v.trim();
      }
      if (p.regime !== draft.regime) {
        delete p.study;
        for (const q of p.points) delete q.job;
      }
      if (p.study)
        for (const k of PEC.team) if (p.actors[k] !== draft.actors[k]) delete p.study.credentials?.[k];
      PEC.check(p, false);
      replace(p);
    },
  );
}
function order() {
  modal(
    'Rangs et affectations',
    '<p>Définir les deux ordres à partir du scénario d’exercice. Un rang commun désigne un groupe. Le numéro jaune reste indépendant. La dépose suit les rangs inverses.</p>' +
      btn('reverseRanks', 'Inverser les rangs de pose saisis', 'arrow', 'wide') +
      draft.points
        .map(
          (q, i) =>
            `<section class="block"><b>Repère ${esc(q.number)} · ${esc(q.location)}</b><div class="pair">${input('p' + i, 'Pose', q.pose, 3, 'number')}${input('r' + i, 'Retrait', q.retrait, 3, 'number')}</div>${select('a' + i, 'Agent', { '': 'À affecter', ...agentsOf(draft) }, q.agent)}</section>`,
        )
        .join(''),
    'Enregistrer',
    (f) => {
      const p = structuredClone(draft);
      p.points.forEach((q, i) =>
        Object.assign(q, { pose: +f['p' + i], retrait: +f['r' + i], agent: f['a' + i] }),
      );
      PEC.check(p, false);
      replace(p);
    },
  );
}
const labels = {
  trace: 'Contrôle déclaré',
  repeatVAT: 'Reprise VAT',
  participate: 'Retour individuel',
  post: 'Revue de poste',
  sendDispatch: 'Émission de dépêche',
  receiveDispatch: 'Retour de dépêche',
  closeDispatch: 'Vérification du retour',
  dispute: 'Désaccord sur dépêche',
  publish: 'Plan figé',
  read: 'Plan lu',
  next: 'Changement de phase',
  alert: 'Écart signalé',
  resolve: 'Écart traité · relecture demandée',
  message: 'Message',
  ack: 'Reformulation',
  confirm: 'Retour confirmé',
  declare: 'Déclaration',
  review: 'Relecture',
  reject: 'Déclaration refusée',
  cancel: 'Exercice interrompu',
};
const reference = F.references;
const pointPlace = (q) =>
  [
    q.location,
    q.track && 'Voie ' + q.track,
    q.support && 'Support ' + q.support,
    q.pk && 'PK ' + q.pk,
    q.signal && 'Drapeau / lampe bleue · ' + q.signal,
  ]
    .filter(Boolean)
    .join(' · ');
const pointType = (q) => LEGEND.find((l) => l.id === q.type).label;
const roleName = (k) =>
  session?.protocol === 6
    ? k === 'chef'
      ? 'Chargé de travaux caténaires'
      : 'Opérateur affecté'
    : k === 'chef'
      ? 'Chargé de consignation'
      : 'Responsable de perchage';
const profile = (k) => esc(project.actors[k]) + ' · ' + roleName(k);
const headNotice = '<div class="ex-note">EXERCICE · Aucune autorisation réelle</div>';
const numberField = (k, label, v = '') =>
  `<label>${label}<input required inputmode="numeric" name="${k}" pattern="[1-9][0-9]{0,5}" maxlength="6" value="${esc(v)}"></label>`;
const dispatchTitle = (d) => PEC.dispatchTypes[d.code].label + ' · G' + d.rank;
const dispatchStatus = (d) =>
  d.void ? 'Annulée pour écart' : d.closed ? 'Retour vérifié' : d.receipt ? 'À vérifier' : 'Retour attendu';
const dispatchWho = (b) => (b.d && !b.d.receipt ? b.to : b.from);
function dispatchInfo(b, links = false) {
  const points = b.points || project.points.filter((q) => b.ids.includes(q.id));
  return (
    `<b>${dispatchTitle(b)}</b><p>${profile(b.from)}<br>→ ${profile(b.to)}</p>` +
    points
      .map(
        (q) =>
          `<div class="dp-point">${links ? btn('dpPoint-' + q.id, q.number, '', '') : '<strong>' + esc(q.number) + '</strong>'}<span>${esc(pointType(q))}<small>${esc(pointPlace(q))}</small></span></div>`,
      )
      .join('')
  );
}
function dispatchTrace(d) {
  return `<div class="dp-trace"><b>N° donné ${d.given} · ${esc(project.actors[d.from])}</b><small>${stampText(d.time)}${d.arf ? ' · ARF ' + esc(d.arf) : ''}</small>${esc(d.text)}
 ${d.receipt ? `<b>N° reçu ${d.receipt.received} · ${esc(project.actors[d.to])}</b><small>${stampText(d.receipt.time)} · Reformulation</small>${esc(d.receipt.text)}` : ''}
 ${d.closed ? '<small>Retour vérifié · ' + stampText(d.closed.time) + '</small>' : ''}
 ${d.void ? '<p class="alert">Écart · ' + esc(project.actors[d.void.by]) + ' · ' + stampText(d.void.time) + ' · ' + esc(d.void.text) + '</p>' : ''}</div>`;
}
function dispatchBook() {
  const s = mode ? session : null;
  let body = headNotice;
  if (s && s.protocol !== 6)
    return modal(
      'Dépêches',
      headNotice +
        '<p>Ancienne révision. Exporter son registre par le menu Exporter.</p>' +
        btn('logexport', 'Journal et dépêches', 'out', 'wide'),
    );
  if (s && !s.dispatches)
    return modal(
      'Dépêches',
      body +
        '<p>Ancienne révision sans registre. Pour utiliser les dépêches, exporter le journal puis figer un nouvel exercice après clôture.</p>',
    );
  if (s) {
    const locked = s.alert || PEC.agents(s).some((k) => !s.read.includes(k));
    const batches = PEC.batches(s);
    body += `<p>R${s.rev} · ${PEC.phases[s.phase]} · Profil ${profile(who)}</p>`;
    if (s.phase === 'closed') body += '<p>Exercice clos · consultation seule</p>';
    else if (locked)
      body += s.alert
        ? '<p>Exercice suspendu pour écart.</p>'
        : '<p>Lecture du plan attendue de chaque agent.</p>';
    else if (!batches.length) body += '<p>Aucune dépêche attendue dans cette phase.</p>';
    else
      body += batches
        .map((b) => {
          const d = b.d,
            person = dispatchWho(b);
          const action = !d ? 'Rédiger' : !d.receipt ? 'Reformuler' : 'Vérifier le retour';
          const base = '-' + s.version + '-' + b.agent;
          return `<section class="dp-card">${dispatchInfo(b, true)}
     ${
       b.waiting
         ? '<p>Déclarations et relectures en attente. Toucher un numéro pour voir sa fiche.</p>'
         : (d ? dispatchTrace(d) : '') +
           (who === person
             ? btn('dispatch' + base, action, 'edit', 'primary wide')
             : key
               ? '<p>En attente de ' + esc(project.actors[person]) + '</p>'
               : btn(
                   'dpSwitch-' + s.version + '-' + person,
                   'Simuler ' + project.actors[person],
                   'team',
                   'wide',
                 )) +
           (d && [b.from, b.to].includes(who)
             ? btn('dpVoid' + base, 'Signaler un désaccord', '', 'flat wide')
             : '')
     }
     </section>`;
        })
        .join('');
    body += '<h3>Registre · ' + s.dispatches.length + ' dépêche(s)</h3>';
  } else {
    body +=
      '<p>Après avoir figé le plan, ouvrir <b>Coordination → Dépêches</b>. Pour cet exercice, chaque groupe est réparti par profil affecté. Les rôles sont simulés.</p>';
  }
  body += Object.entries(PEC.dispatchTypes)
    .map(([code, t]) => {
      const list = s?.dispatches.filter((d) => d.code === code).reverse() || [];
      const direction =
        code[0] === 'A' ? 'Chargé de travaux → Opérateur affecté' : 'Opérateur affecté → Chargé de travaux';
      return `<details class="dp-entry" ${!s ? 'open' : ''}><summary>${t.label} ${s ? '(' + list.length + ')' : ''}</summary><small>${direction}</small><small>Série suggérée · ${t.start} à ${t.start + 19}</small>
   ${list.map((d) => `<article><small>#${d.seq} · ${dispatchStatus(d)}</small>${dispatchInfo(d, true)}${dispatchTrace(d)}</article>`).join('')}</details>`;
    })
    .join('');
  body +=
    '<p>Numérotation modifiable pour la simulation. Les messages libres et les dépêches sont séparés. Aucun envoi vers un canal de sécurité.</p>';
  if (s) body += btn('logexport', 'Exporter le registre et le journal', 'out', 'wide');
  else
    body += btn(
      'publish',
      session && session.phase !== 'closed' ? 'Voir l’exercice' : 'Figer le plan',
      'arrow',
      'primary wide',
    );
  modal('Dépêches', body);
  dialog.scrollTop = 0;
}
function dispatchForm(action) {
  const [op, v, agent] = action.split('-'),
    s = session;
  if (+v !== s.version) return dispatchBook();
  if (op === 'dpSwitch' && !key) {
    who = agent;
    page(mode);
    return dispatchBook();
  }
  const b = PEC.batches(s).find((t) => t.agent === agent);
  if (!b) return dispatchBook();
  const { code, rank, d } = b;
  const kind =
    op === 'dpVoid' ? 'dispute' : !d ? 'sendDispatch' : !d.receipt ? 'receiveDispatch' : 'closeDispatch';
  const textField = (label) =>
    `<label>${label}<textarea name="text" required maxlength="500"></textarea></label>`;
  const title = labels[kind];
  let form =
    headNotice +
    '<p>Révision ' +
    s.rev +
    ' · ' +
    esc(project.ref) +
    '</p>' +
    dispatchInfo(b) +
    (d ? dispatchTrace(d) : '');
  if (kind === 'sendDispatch') {
    const v = PEC.suggest(s, code);
    form +=
      numberField('given', 'N° donné · modifiable', v) +
      (v ? '' : '<p>Série épuisée. Saisir un numéro fictif encore disponible.</p>') +
      (['AP', 'CD'].includes(code) ? input('arf', 'Référence ARF fictive · facultative', '', 60) : '') +
      textField('Texte fictif de la dépêche');
  } else if (kind === 'receiveDispatch') {
    form +=
      numberField('echo', 'Ressaisir le n° donné') +
      numberField('received', 'N° reçu · attribué par le destinataire') +
      textField('Reformulation fictive');
  } else if (kind === 'dispute') {
    form +=
      '<p>Cette dépêche restera au registre comme annulée. La simulation sera suspendue.</p>' +
      textField('Motif du désaccord');
  } else
    form +=
      numberField('echo', 'Ressaisir le n° reçu') +
      '<label class="tick"><input type="checkbox" name="checked" required>J’ai comparé le texte et la reformulation de cet exercice.</label>';
  modal(title, form, kind === 'dispute' ? 'Suspendre' : 'Enregistrer', async (f) => {
    if (s.version !== session?.version) {
      dialog.close();
      throw Error('État modifié. Rouvrir les dépêches.');
    }
    await act({ ...f, kind, agent, code, rank, seq: d?.seq, checked: f.checked === 'on' });
  });
  dialog.scrollTop = 0;
}
function dispatchTable(s) {
  if (!s?.dispatches?.length) return '';
  return (
    '<table><thead><tr><th colspan="6">EXERCICE · Registre de dépêches fictives · R' +
    s.rev +
    ' · Aucune autorisation réelle</th></tr><tr><th>Échange</th><th>Repères</th><th>De → vers</th><th>Donné / texte</th><th>Reçu / reformulation</th><th>État</th></tr></thead><tbody>' +
    s.dispatches
      .map(
        (d) =>
          '<tr>' +
          [
            dispatchTitle(d) + (d.arf ? ' · ARF ' + d.arf : ''),
            s.plan.points
              .filter((q) => d.ids.includes(q.id))
              .map((q) => q.number + ' · ' + pointType(q))
              .join(' / '),
            s.plan.actors[d.from] + ' → ' + s.plan.actors[d.to],
            d.given + ' · ' + stampText(d.time) + ' · ' + d.text,
            d.receipt ? d.receipt.received + ' · ' + stampText(d.receipt.time) + ' · ' + d.receipt.text : '—',
            dispatchStatus(d) +
              (d.closed
                ? ' · ' + stampText(d.closed.time)
                : d.void
                  ? ' · ' + stampText(d.void.time) + ' · ' + d.void.text
                  : ''),
          ]
            .map((t) => '<td>' + esc(t) + '</td>')
            .join('') +
          '</tr>',
      )
      .join('') +
    '</tbody></table>'
  );
}

function teamPanel() {
  const s = session,
    chief = who === 'chef',
    closed = s.phase === 'closed',
    people = PEC.agents(s),
    left = people.filter((a) => !s.read.includes(a)),
    open = s.log.filter((e) => e.kind === 'message' && !s.log.some((a) => a.confirmed === e.seq));
  const disabled =
    s.protocol !== 6 ||
    PEC.more(s).length ||
    (s.phase === 'work' && !s.posts?.length) ||
    !!s.alert ||
    !!left.length ||
    !!PEC.pending(s).length ||
    !!open.length;
  return `<h2>Équipe</h2>${key ? `<p>Profil serveur · ${esc(project.actors[who])}</p>` : select('who', 'Simuler le profil', Object.fromEntries(['chef', ...people].map((a) => [a, project.actors[a]])), who)}
 <h3>Révision ${s.rev} · ${PEC.phases[s.phase]}</h3>
 ${s.alert ? `<div class="alert">Suspendu · ${esc(s.alert.text)}</div>${chief && !closed ? btn('resolve', 'Consigner la réponse', '', 'wide') : ''}` : ''}
 ${people.map((a) => `<div class="member"><span>${esc(project.actors[a])}</span><b>${s.read.includes(a) ? 'Lu' : 'À lire'}</b></div>`).join('')}
 ${!closed && !chief && !s.read.includes(who) ? btn('read', 'Confirmer la lecture', 'check', 'primary wide', !!s.alert) : ''}
 ${
   !closed && !s.alert && !left.length && s.protocol === 6
     ? (chief && s.phase === 'work'
         ? btn('post', 'Revue de poste (' + s.posts.length + ')', 'plus', 'wide')
         : '') +
       (PEC.more(s).includes(who)
         ? btn(
             'participate',
             s.phase === 'meeting' ? 'Confirmer le briefing' : 'Confirmer le rassemblement',
             'check',
             'primary wide',
           )
         : '') +
       (PEC.more(s).length
         ? '<p>Retours attendus · ' +
           PEC.more(s)
             .map((k) => esc(project.actors[k]))
             .join(', ') +
           '</p>'
         : '')
     : ''
 }
 ${!closed && chief ? btn('next', 'Phase suivante', 'arrow', 'primary wide', disabled) + `<p>${s.alert ? 'Écart en attente' : left.length ? left.length + ' lecture(s) manquante(s)' : PEC.pending(s).length ? PEC.pending(s).length + ' fiche(s) en attente' : open.length ? 'Échange à confirmer' : esc(reference[s.phase])}</p>` : ''}
 ${
   s.dispatches && PEC.batches(s).length && !left.length && !s.alert
     ? '<p class="dp-status">G' +
       PEC.rank(s) +
       ' · ' +
       PEC.batches(s)
         .map((b) =>
           b.waiting
             ? 'Fiches de ' + esc(project.actors[b.agent])
             : PEC.dispatchTypes[b.code].label + ' · ' + esc(project.actors[dispatchWho(b)]),
         )
         .join('<br>') +
       '</p>'
     : ''
 }
 ${btn('overview', 'Suivi des repères', 'plan', 'wide')}
 ${btn('messages', 'Échanges (' + open.length + ')', 'chat', 'wide')}
 ${!closed && chief ? btn('cancelSession', 'Interrompre l’exercice', '', 'flat') : ''}
 <p>Un retour dans PEC ne remplace jamais une communication de sécurité. En cas de doute, utiliser le canal officiel prévu.</p>`;
}
function agentPanel(q) {
  const s = session;
  if (!q) return '<h2>Fiche du repère</h2><p>Choisir un numéro sur le schéma.</p>';
  const r = PEC.record(s, q),
    chief = who === 'chef',
    active =
      s.protocol === 6 && PEC.eligible(s, q) && !s.alert && PEC.agents(s).every((a) => s.read.includes(a));
  let html = `<h2>Repère ${esc(q.number)}</h2><div class="focus">${iconFor(q.type)}<div><strong>${esc(pointPlace(q))}</strong><small>${esc(LEGEND.find((l) => l.id === q.type).label)}</small></div></div>
 <p>Agent · <b>${esc(project.actors[q.agent])}</b></p><p>Pose G${q.pose} &nbsp; / &nbsp; Retrait G${q.retrait}</p><p>${esc(q.note)}</p>`;
  if (s.protocol === 6) {
    const count = F.steps(project, q, s.phase).length,
      done = PEC.traces(s, q).length;
    html += btn(
      'sheet-' + q.id,
      (active && !chief && who === q.agent && !r ? 'Ma fiche' : 'Voir la fiche') +
        (count ? ' · ' + done + '/' + count : ''),
      'log',
      'primary wide',
    );
    if (count) html += '<progress value="' + done + '" max="' + count + '"></progress>';
  }
  if (Number.isFinite(PEC.rank(s))) html += `<h3>Groupe suivi · G${PEC.rank(s)}</h3>`;
  if (s.dispatches && ['pose', 'retrait'].includes(s.phase)) {
    const d = PEC.ticket(s, q, true) || PEC.ticket(s, q);
    html += btn(
      'dispatchBook',
      d ? d.code + ' n° ' + d.given + ' · ' + dispatchStatus(d) : 'Voir les dépêches',
      'log',
      'wide',
    );
  }
  if (r)
    html += `<p>${esc(r.text)} · ${stampText(r.time)}${r.vat ? '<br>VAT · ' + esc(r.vat) : ''}</p><img class="photo" src="${esc(r.photo)}" alt="Photo de la déclaration"><p>${r.reviewed ? 'Relu · ' + esc(r.review) : 'Relecture en attente'}</p>`;
  if (active && chief && r)
    html +=
      btn('review', 'Consigner la relecture', 'check', 'primary wide') +
      btn('reject', 'Refuser et suspendre', '', 'danger wide');
  else if (active && who === q.agent && !r && PEC.traces(s, q).length === F.steps(project, q, s.phase).length)
    html += btn('declare', 'Déclarer · ' + s.phase, 'edit', 'primary wide');
  else if (!r)
    html +=
      '<p>' +
      (!s.read.includes(who) && !chief
        ? 'Lire cette révision et confirmer sa lecture.'
        : active
          ? who === q.agent
            ? 'Ouvrir la fiche pour consigner les contrôles.'
            : 'Déclaration attendue du profil affecté.'
          : 'Saisie indisponible pour cette phase ou ce groupe.') +
      '</p>';
  return (
    html +
    btn('message', 'Écrire sur ce repère', 'chat', 'wide', s.phase === 'closed') +
    '<p>Le suivi est déclaratif. Une photo ne vérifie ni la tension ni la protection.</p>'
  );
}
const stampText = (t) => new Date(t).toLocaleString('fr-FR');
function journal(messages = false) {
  const s = session;
  return (
    `<h2>${messages ? 'Échanges' : 'Journal'} · R${s.rev}</h2>` +
    (s.log
      .filter(
        (e) => !messages || ['message', 'ack', 'confirm', 'alert', 'reject', 'resolve'].includes(e.kind),
      )
      .map(
        (
          e,
        ) => `<article><small>#${e.seq} · ${stampText(e.time)}</small><b>${labels[e.kind]}${e.code ? ' · ' + PEC.dispatchTypes[e.code].label + ' · donné ' + e.given + (e.received ? ' / reçu ' + e.received : '') : ''}${e.number ? ' · n° ' + esc(e.number) : ''}</b><div>${esc(project.actors[e.by])}${e.to ? ' → ' + esc(project.actors[e.to]) : ''} · ${PEC.phases[e.phase]}${e.toPhase ? ' → ' + PEC.phases[e.toPhase] : ''}</div>${e.reply ? 'Retour au #' + e.reply + ' · ' : ''}${esc(e.text)}
 ${e.kind === 'ack' ? (s.log.some((a) => a.confirmed === e.reply) ? '<small>Retour confirmé</small>' : e.to === who && s.phase !== 'closed' ? btn('confirm-' + e.seq, 'Confirmer le retour', 'check', 'wide') : '<small>Confirmation attendue</small>') : ''}
 ${e.kind === 'message' ? (s.log.some((a) => a.reply === e.seq) ? '<small>Retour reçu</small>' : e.to === who && s.phase !== 'closed' ? btn('ack-' + e.seq, 'Reformuler', 'chat', 'wide') : '<small>Retour attendu</small>') : ''}</article>`,
      )
      .join('') || '<p>Aucun échange.</p>')
  );
}
function publish() {
  if (session && session.phase !== 'closed') {
    page(1);
    return;
  }
  try {
    PEC.check(draft);
  } catch (e) {
    modal(
      'Plan à compléter',
      '<p>' +
        esc(e.message) +
        '</p>' +
        btn('board', 'Préparer les fiches', 'plan', 'primary wide') +
        btn('details', 'Dossier et équipe', 'edit', 'wide') +
        btn('order', 'Rangs et affectations', 'team', 'wide'),
    );
    return;
  }
  modal(
    'Figer une révision',
    `<p>${esc(draft.title)} · ${draft.points.length} repères · ${PEC.agents({ plan: draft }).length} agent(s)</p><p>La copie d’exercice sera ${key ? 'envoyée au serveur de test et partagée avec les profils affectés' : 'enregistrée uniquement dans ce navigateur'}. Les rangs sont saisis manuellement. Aucun contrôle technique automatique.</p>${input('text', 'Référence de la revue fictive', '')}<label class="tick"><input type="checkbox" required>J’ai relu les deux ordres et les affectations pour cette simulation.</label>`,
    'Créer l’exercice',
    async (f) => {
      who = 'chef';
      await act({ kind: 'publish', protocol: 6, plan: draft, text: f.text });
      page(1);
    },
  );
}
function actionDialog(kind, seq) {
  if (['next', 'post', 'participate'].includes(kind)) return openRecord(kind);
  const s = session,
    q = getPoint(),
    byPoint = ['declare', 'review', 'reject', 'message', 'alert', 'repeatVAT'].includes(kind),
    id = byPoint ? q?.id : undefined;
  const original = s.log.find((e) => e.seq === seq);
  const recipient = Object.fromEntries(
    ['chef', ...PEC.agents(s)].filter((k) => k !== who).map((k) => [k, project.actors[k]]),
  );
  const field = {
    repeatVAT: 'Motif de la nouvelle série de VAT',
    resolve: 'Réponse du responsable · nouvelle lecture requise',
    cancel: 'Motif de l’interruption',
    alert: 'Écart constaté · avertir aussi par le canal prévu',
    declare: 'Observation fictive',
    review: 'Observation de relecture',
    reject: 'Motif du refus',
    ack: 'Reformuler le message reçu',
    message: 'Message de simulation',
  }[kind];
  modal(
    labels[kind],
    `<p>${esc(project.title)} · Rév. ${s.rev} · ${PEC.phases[s.phase]}${id ? ' · n° ' + esc(q.number) + ' · ' + esc(q.location) : ''}</p>
 ${kind === 'message' ? select('to', 'Destinataire', recipient, who === 'chef' ? q?.agent : 'chef') : ''}
 ${kind === 'confirm' ? '<p>Message initial · ' + esc(s.log.find((l) => l.seq === original.reply)?.text) + '</p><p>Comparer la reformulation au message initial. En cas de divergence, signaler un écart avant de poursuivre la simulation.</p>' : ''}
 ${kind === 'resolve' ? '<p>Écart #' + s.alert.seq + ' · ' + esc(s.alert.text) + '</p>' : ''}
 ${kind === 'read' ? '<p>Je confirme avoir lu le plan d’exercice et mes affectations. Cette lecture ne vaut pas autorisation.</p>' : ''}
 ${original ? '<p>#' + seq + ' · ' + esc(original.text) + '</p>' : ''}
 ${field ? `<label>${esc(field)}<textarea name="text" required maxlength="500"></textarea></label>` : ''}
 ${kind === 'declare' ? '<p>Compte rendu différé · photo fictive hors manipulation. Le contenu de l’image n’est pas vérifié.</p>' : ''}
 ${kind === 'declare' ? '<label>Photo fictive (obligatoire)<input type="file" name="photo" accept="image/png,image/jpeg,image/webp" required></label>' : ''}
 ${kind === 'next' ? '<p>Étape de simulation suivante · ' + PEC.phases[Object.keys(PEC.phases)[Object.keys(PEC.phases).indexOf(s.phase) + 1]] + '. Aucune instruction terrain.</p>' : ''}
 ${kind === 'alert' ? '<p class="alert">PEC ne donne pas l’alerte sur le réseau ferroviaire. Si la connexion est perdue, ce signalement ne sera pas transmis.</p>' : ''}`,
    'Enregistrer',
    async (f) => {
      let a = { kind, id, seq, text: f.text, to: f.to };
      if (f.photo) a.photo = await raster(f.photo, 640, true);
      if (s.version !== session?.version) {
        dialog.close();
        throw Error('État modifié. Aucune saisie envoyée. Relire le plan et recommencer.');
      }
      await act(a);
    },
  );
}
async function request(action) {
  const r = await fetch('./api/session' + (!action && session ? '?v=' + session.version : ''), {
    cache: 'no-store',
    signal: AbortSignal.timeout(9000),
    headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
    method: action ? 'POST' : 'GET',
    body: action ? JSON.stringify({ version: session?.version || 0, action }) : undefined,
  });
  if (!r.headers.get('Content-Type')?.includes('application/json'))
    throw Error('Serveur PEC absent. Utiliser le serveur fourni dans le ZIP.');
  const v = await r.json();
  if (!r.ok) throw Object.assign(Error(v.error || 'Échec serveur'), { code: r.status });
  lastSeen = Date.now();
  online = true;
  return v;
}
function adopt(s) {
  session = s;
  if (mode !== 0 && s) {
    project = s.plan;
    if (!getPoint()) selected = project.points[0]?.id;
  }
  if (!key) localSession = s;
  if (!key && s && who !== 'chef' && !PEC.agents(s).includes(who)) who = 'chef';
  render();
}
async function refresh() {
  if (busy || (dialog.open && !key) || drag) return;
  busy = true;
  try {
    if (key) {
      const v = await request();
      who = v.by;
      banner();
      if (!v.unchanged) {
        if (dialog.open && (v.state?.alert || v.state?.rev !== session?.rev)) dialog.close();
        const openBook = dialog.open && dialog.querySelector('h2')?.textContent === 'Dépêches' && mode !== 0;
        const openBoard = dialog.open && dialog.querySelector('.run-phase') && mode !== 0;
        adopt(v.state);
        if (openBook && session) dispatchBook();
        if (openBoard && session) board();
        if (v.state?.alert) toast('Écart signalé · exercice suspendu');
      }
      $('connection').innerHTML = ico('net') + 'Serveur';
      if (mode) statusText.textContent = 'Reçu à ' + new Date().toLocaleTimeString('fr-FR');
    } else if (db) {
      const s = await store('session');
      if (s && s.version !== session?.version) adopt(s);
    }
  } catch (e) {
    lost(e);
  } finally {
    busy = false;
  }
}
function lost(e) {
  online = false;
  banner();
  $('connection').textContent = 'Déconnecté';
  statusText.textContent = 'État incertain · lecture seule';
  if (e.code === 401 || e.code === 403) {
    dialog.close();
    key = '';
    session = localSession;
    who = 'chef';
    page(0);
    toast(e.message);
  }
}
async function act(a) {
  if (busy) throw Error('Synchronisation en cours. Réessayer.');
  busy = true;
  try {
    let s;
    if (key) {
      if (!online || Date.now() - lastSeen > 30000) {
        dialog.close();
        throw Object.assign(Error('État à actualiser. Aucun envoi effectué.'), { code: 408 });
      }
      s = (await request(a)).state;
    } else {
      s = PEC.apply(session, a, who);
      if (db) await store('session', s, session?.version || 0);
      else throw Error('Stockage local indisponible.');
      localSession = s;
    }
    adopt(s);
    toast(key ? 'Enregistré sur le serveur' : 'Enregistré sur cet appareil');
  } catch (e) {
    if (key && [401, 403].includes(e.code)) lost(e);
    if (key && (!e.code || e.code >= 500)) {
      lost(e);
      dialog.close();
      throw Error('État incertain. Vérifier le journal après reconnexion avant tout nouvel envoi.');
    }
    if (e.code === 409 || e.message.startsWith('Conflit')) dialog.close();
    throw e;
  } finally {
    busy = false;
    if (!dialog.open) refresh();
  }
}
function connect() {
  if (key) {
    modal(
      'Serveur d’exercice',
      '<p>Profil ' +
        esc(who) +
        ' · Révision ' +
        (session?.rev || '—') +
        '</p>' +
        btn('disconnect', 'Revenir au mode local', '', 'wide'),
    );
    return;
  }
  modal(
    'Coordination entre appareils',
    '<p>Ouvrir PEC sur le serveur privé fourni dans le ZIP, puis saisir la clé individuelle du profil. La clé reste en mémoire pendant cette page. Le mode local ne transmet rien.</p>' +
      input('key', 'Clé d’exercice', '', 64, 'password'),
    'Se connecter',
    async (f) => {
      if (
        location.protocol !== 'https:' &&
        location.hostname !== '127.0.0.1' &&
        location.hostname !== 'localhost'
      )
        throw Error('Ouvrir le serveur PEC en HTTPS ou en local.');
      if (!/^[A-Za-z0-9_-]{43}$/.test(f.key)) throw Error('Clé de profil incorrecte.');
      if (busy) throw Error('Réessayer dans un instant.');
      localSession = session;
      session = null;
      key = f.key;
      busy = true;
      try {
        const v = await request();
        who = v.by;
        session = v.state;
        page(session ? 1 : 0);
        if (!session && who !== 'chef') {
          mode = 0;
          who = 'chef';
          key = '';
          session = localSession;
          page(0);
          throw Error('Aucun plan partagé. Se reconnecter après création du scénario.');
        }
      } catch (e) {
        key = '';
        session = localSession;
        throw e;
      } finally {
        busy = false;
      }
    },
  );
}
function download(name, data, type = 'application/json') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([data], { type }));
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
const loadImage = (url) =>
  new Promise((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = () => rej(Error('Image illisible'));
    i.src = url;
  });
async function png() {
  const canvas = document.createElement('canvas'),
    ctx = canvas.getContext('2d');
  canvas.width = Math.round(Math.min(3000, 3500 * project.ratio));
  canvas.height = Math.round(canvas.width / project.ratio) + 160;
  ctx.fillStyle = 'white';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  if (project.bg !== 'blank')
    ctx.drawImage(await loadImage($('background').src), 0, 0, canvas.width, canvas.height - 160);
  const svg = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(drawSvg(false));
  ctx.drawImage(await loadImage(svg), 0, 0, canvas.width, canvas.height - 160);
  ctx.fillStyle = '#13273e';
  ctx.fillRect(0, canvas.height - 160, canvas.width, 160);
  ctx.fillStyle = 'white';
  ctx.font = 'bold 34px Arial';
  ctx.fillText(
    'PEC   /   EXERCICE UNIQUEMENT   ·   AUCUNE AUTORISATION',
    30,
    canvas.height - 96,
    canvas.width - 60,
  );
  ctx.font = '30px Arial';
  ctx.fillText(
    project.title + '   /   ' + project.ref + '   /   ' + (mode ? 'R' + session.rev : 'Brouillon'),
    30,
    canvas.height - 38,
    canvas.width - 60,
  );
  canvas.toBlob((b) => download('PEC-exercice.png', b, 'image/png'));
}
async function raster(file, max = 3200, photo = false) {
  if (!file || file.size > 20000000) throw Error('Fichier absent ou supérieur à 20 Mo');
  const c = document.createElement('canvas'),
    ctx = c.getContext('2d', { alpha: false });
  if (file.type === 'application/pdf' && !photo) {
    const pdf = await import('./pdfjs/pdf.min.mjs');
    pdf.GlobalWorkerOptions.workerSrc = './pdfjs/pdf.worker.min.mjs';
    const doc = await pdf.getDocument({
      data: await file.arrayBuffer(),
      isEvalSupported: false,
      useSystemFonts: true,
    }).promise;
    try {
      const no = doc.numPages === 1 ? 1 : Number(prompt('Page à importer (1 à ' + doc.numPages + ')', '1'));
      if (!Number.isInteger(no) || no < 1 || no > doc.numPages) throw Error('Page non valide.');
      const page = await doc.getPage(no),
        base = page.getViewport({ scale: 1 }),
        v = page.getViewport({ scale: max / Math.max(base.width, base.height) });
      c.width = Math.round(v.width);
      c.height = Math.round(v.height);
      await page.render({ canvasContext: ctx, viewport: v }).promise;
      c.page = no;
    } finally {
      await doc.destroy();
    }
  } else {
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) throw Error('Format non accepté.');
    const im = await createImageBitmap(file),
      s = Math.min(1, max / Math.max(im.width, im.height));
    c.width = Math.max(1, Math.round(im.width * s));
    c.height = Math.max(1, Math.round(im.height * s));
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(im, 0, 0, c.width, c.height);
    im.close();
  }
  if (photo) {
    for (const quality of [0.78, 0.56, 0.34, 0.18]) {
      const data = c.toDataURL('image/jpeg', quality);
      if (data.length < 125000) return data;
    }
    throw Error('Choisir une photo plus légère.');
  }
  let bg = c.toDataURL('image/png');
  if (bg.length >= 9000000) bg = c.toDataURL('image/jpeg', 0.94);
  return {
    bg,
    ratio: c.width / c.height,
    source: file.name.slice(0, 100) + (c.page ? ' · p. ' + c.page : ''),
  };
}
$('file').onchange = async (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    toast('Préparation du fond…');
    const data = await raster(file);
    modal(
      'Remplacer le fond',
      '<p>Les repères et traits seront retirés du brouillon pour éviter de les reporter sur un autre fond. Le document importé est une image non calibrée. Vérifier la lisibilité et conserver la source.</p>',
      'Remplacer',
      () => replace({ ...draft, ...data, study: undefined, marks: [], points: [] }),
    );
  } catch (e) {
    toast(e.message);
  }
};
$('json').onchange = async (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    if (file.size > 10000000) throw Error('Plan supérieur à 10 Mo.');
    const p = JSON.parse(await file.text());
    if (p.format === 'pec04') {
      PEC.check(p.plan, false);
      if (p.plan.bg.startsWith('data:')) await loadImage(p.plan.bg);
      replace(p.plan);
    } else if (Array.isArray(p.points) && p.version?.startsWith('0.2')) {
      const fileInput =
        '<label>Fond image strictement identique à l’ancien plan<input name="fond" type="file" accept="image/png,image/jpeg,image/webp" required></label>';
      modal(
        'Ancien export CATENA',
        fileInput +
          '<p>Les anciens fichiers ne contiennent pas le fond. Vérifier chaque position. Les affectations et les rangs sont à reprendre.</p>',
        'Charger',
        async (f) => {
          const bg = await raster(f.fond);
          const ratio =
            p.paper === 'portrait' ? 1 / Math.SQRT2 : p.paper === 'landscape' ? Math.SQRT2 : p.imageRatio;
          if (Math.abs(ratio - bg.ratio) > 0.01) throw Error('Le format du fond ne correspond pas au plan.');
          replace({
            ...basePlan(),
            ...bg,
            title: 'Reprise du plan',
            line: '',
            limits: '',
            ref: '',
            regime: '',
            channel: '',
            points: p.points.map((q, i) => ({ ...q, location: '', agent: '', pose: i + 1, retrait: i + 1 })),
          });
        },
      );
    } else throw Error('Format du plan non reconnu.');
  } catch (err) {
    toast(err.message);
  }
};
function menu() {
  modal(
    'PEC · 0.6.0',
    `<p>Protection électrique caténaire · outil de conception et d’exercice. Données fictives uniquement.</p>
 ${btn('connect', key ? 'Session serveur' : 'Connexion au serveur', 'net', 'wide')}${btn('install', 'Installer l’application', 'pc', 'wide')}${!$('pwa-update').hidden ? btn('update', 'Actualiser PEC', 'out', 'wide') : ''}
 ${btn('guide', 'Guide de prise en main', 'log', 'wide')}${mode === 0 ? btn('demo', 'Charger le scénario école', 'plan', 'wide') : btn('png', 'Exporter le plan figé', 'out', 'wide')}
 <p>L’application ne délivre aucun ordre, ne constate aucune mise hors tension et ne remplace ni une attestation ni un canal de sécurité. En local, les profils sont simulés sur un seul navigateur.</p>`,
  );
}
const actions = {
  close: () => dialog.close(),
  tab0: () => page(0),
  tab1: () => page(1),
  tab2: () => page(2),
  undo: () => swap(undo, redo),
  redo: () => swap(redo, undo),
  details,
  board,
  study: studyForm,
  sources: referencesPanel,
  history: () =>
    modal('Historique de la révision', fieldNote + (reviewLog() || '<p>Aucun contrôle enregistré.</p>')),
  dispatchBook,
  order,
  publish,
  menu,
  connect,
  disconnect: () => {
    if (busy) return toast('Actualisation en cours. Réessayer.');
    key = '';
    online = false;
    session = localSession;
    who = 'chef';
    statusText.textContent = 'Local';
    page(0);
  },
  'zoom-': () => scale(zoom / 1.2),
  'zoom+': () => scale(zoom * 1.2),
  fit: () => scale(1),
  full: () => {
    document.documentElement.classList.toggle('expanded');
    requestAnimationFrame(fit);
  },
  small: () => change(() => (getPoint().size = rnd(clamp(getPoint().size - 0.1, 0.55, 2.25)))),
  big: () => change(() => (getPoint().size = rnd(clamp(getPoint().size + 0.1, 0.55, 2.25)))),
  contrast: () => {
    contrast = !contrast;
    render();
  },
  cancel: () => {
    resetTool();
    render();
  },
  delete: () => {
    if (confirm('Supprimer ce repère ?'))
      change(() => {
        draft.points = draft.points.filter((q) => q.id !== selected);
        selected = null;
      });
  },
  marks: () =>
    modal(
      'Tracés',
      draft.marks
        .map((m, i) =>
          btn('remove-' + i, 'Retirer ' + (m.text || 'trait') + ' · ' + (i + 1), 'trash', 'wide'),
        )
        .join(''),
    ),
  import: () => $('file').click(),
  open: () => $('json').click(),
  new: () =>
    modal(
      'Nouveau plan',
      input('title', 'Nom du dossier', 'Nouveau secteur') +
        select('paper', 'Format', { 1.414: 'A4 paysage', 0.707: 'A4 portrait', 1.777: '16/9' }, '1.414') +
        '<p>Exporter le brouillon actuel avant de le remplacer. Les exercices figés restent séparés.</p>',
      'Créer',
      (f) =>
        replace({
          ...basePlan(),
          title: f.title.trim(),
          bg: 'blank',
          source: 'Feuille blanche',
          ratio: +f.paper,
          points: [],
          line: '',
          limits: '',
          regime: '',
          channel: '',
          ref: '',
        }),
    ),
  demo: () => {
    if (confirm('Remplacer le brouillon par l’exemple fictif ?')) replace(demo());
  },
  export: () =>
    modal(
      'Exporter le brouillon',
      btn('print', 'Imprimer la fiche · PDF', 'log', 'wide') +
        btn('save', 'Plan modifiable · JSON', 'out', 'wide') +
        btn('png', 'Schéma avec repères · PNG', 'out', 'wide') +
        '<p>Le JSON contient le fond, les rangs et les affectations. Le PNG est une vue du dessin sans tableau des rangs. Ces fichiers restent des supports d’exercice.</p>',
    ),
  save: () =>
    download('PEC-plan.json', JSON.stringify({ format: 'pec04', plan: draft, usage: 'Exercice uniquement' })),
  png,
  report: () =>
    modal(
      'Exporter la révision ' + session.rev,
      btn('print', 'Plan et registre · impression PDF', 'log', 'wide') +
        btn('png', 'Schéma figé · PNG', 'out', 'wide') +
        btn('logexport', 'Journal sans photos · JSON', 'out', 'wide'),
    ),
  print: printPlan,
  overview: () => modal('Liste des repères', overview()),
  logexport: () =>
    download(
      'PEC-journal-R' + session.rev + '.json',
      JSON.stringify(
        {
          usage: 'Exercice uniquement, sans photos',
          rev: session.rev,
          ref: project.ref,
          title: project.title,
          actors: project.actors,
          points: project.points,
          dispatches: session.dispatches,
          dispatchTypes: PEC.dispatchTypes,
          regime: project.regime,
          study: project.study,
          protocol: session.protocol,
          proofs: session.proofs,
          traces: session.traces,
          posts: session.posts,
          events: session.log,
        },
        null,
        2,
      ),
    ),
  messages: () =>
    modal(
      'Communication',
      btn('message', 'Nouveau message', 'chat', 'wide', session.phase === 'closed') + journal(true),
    ),
  mine: () => {
    filter = filter === 'all' ? 'mine' : 'all';
    sequence();
  },
  cancelSession: () => actionDialog('cancel'),
  install: () => $('pwa-install').click(),
  update: () => $('pwa-update').click(),
  guide: () =>
    modal(
      'Essayer PEC',
      '<h3>1 · Concevoir</h3><p>Choisir un symbole, toucher le plan, déplacer son numéro et modifier la fiche. Pour créer un schéma vierge, choisir Nouveau puis Trait ou Texte. Préparer ouvre l’étude, les titres et les fiches métier. Organiser permet d’inverser les rangs de dépose.</p><h3>2 · Figer</h3><p>Relire le scénario, inscrire une référence fictive et figer une copie. En local, passer sur chacun des profils affectés pour confirmer la lecture puis revenir au responsable.</p><h3>3 · Simuler</h3><p>Le responsable documente chaque changement de phase. Ouvrir Pilotage puis les dépêches. Pour le groupe en cours, chaque profil affecté complète sa fiche dans Mes tâches, puis dépose une observation et une photo fictive. Le responsable effectue une relecture distincte. Un écart suspend le suivi et impose une nouvelle lecture après traitement.</p><h3>4 · Échanger</h3><p>Écrire sur un repère puis changer de profil pour reformuler le message. L’émetteur compare le retour au message initial et le confirme. Exporter le journal avant de créer une autre révision. Aucun ordre réel ne doit transiter dans PEC.</p>',
    ),
};
document.addEventListener('click', async (e) => {
  const b = e.target.closest('button[data-act]');
  if (!b || b.disabled) return;
  const a = b.dataset.act;
  if (a === 'reverseRanks' && mode === 0) {
    const inputs = draft.points.map((q, i) => Number(dialog.querySelector('[name=p' + i + ']').value));
    const sorted = [...new Set(inputs)].sort((a, b) => b - a);
    inputs.forEach((v, i) => (dialog.querySelector('[name=r' + i + ']').value = sorted.indexOf(v) + 1));
    return;
  }
  if (dialog.open) dialog.close();
  try {
    if (a.startsWith('job-') && mode === 0) editJob(draft.points.find((q) => q.id === a.slice(4)));
    else if (/^(sheet|poseSheet|backSheet)-/.test(a))
      sheet(
        project.points.find((q) => q.id === a.slice(a.indexOf('-') + 1)),
        a.startsWith('backSheet') ? 'retrait' : a.startsWith('poseSheet') ? 'pose' : undefined,
      );
    else if (Object.hasOwn(actions, a)) await actions[a]();
    else if (/^(dispatch|dpVoid|dpSwitch)-/.test(a)) dispatchForm(a);
    else if (a.startsWith('dpPoint-')) {
      page(1);
      focusPoint(project.points.find((q) => q.id === a.slice(8)));
    } else if (a.startsWith('add-')) {
      start = null;
      addType = a.slice(4);
      render();
    } else if (a.startsWith('point-')) {
      resetTool();
      focusPoint(project.points.find((q) => q.id === a.slice(6)));
    } else if (a.startsWith('remove-')) change(() => draft.marks.splice(+a.slice(7), 1));
    else if (a.startsWith('confirm-')) actionDialog('confirm', +a.slice(8));
    else if (a.startsWith('ack-')) actionDialog('ack', +a.slice(4));
    else if (Object.hasOwn(labels, a)) actionDialog(a);
  } catch (e) {
    toast(e.message);
  }
});
$('left').onchange = (e) => {
  if (e.target.name === 'who' && !key) {
    who = e.target.value;
    page(mode);
  }
};
$('connection').onclick = connect;
$('menu').onclick = menu;
window.onkeydown = (e) => {
  if (dialog.open || ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
  if (e.key === 'Escape') {
    document.documentElement.classList.remove('expanded');
    actions.cancel();
  }
  if (mode === 0 && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
    e.preventDefault();
    e.shiftKey ? actions.redo() : actions.undo();
  }
};
(async () => {
  try {
    db = await dbOpen();
    const d = await store('draft');
    if (d) {
      PEC.check(d.plan, false);
      draft = d.plan;
      serial = d.version;
    }
    localSession = session = (await store('session')) || null;
    statusText.textContent = d ? 'Brouillon enregistré' : 'Exemple local';
  } catch {
    statusText.textContent = 'Stockage indisponible';
    db = null;
  }
  draft ??= demo();
  project = draft;
  selected = draft.points[0]?.id;
  render();
  $('boot-state').hidden = true;
  new ResizeObserver(fit).observe(viewport);
  setInterval(refresh, 2600);
  window.addEventListener('online', refresh);
  window.addEventListener('offline', () => {
    if (key) lost({});
  });
})();
function overview() {
  const k = seqSort(),
    s = session,
    rows = [...project.points].sort((a, b) => a[k] - b[k]);
  return (
    '<p>La pastille orange indique une déclaration à relire. La coche indique une relecture enregistrée.</p>' +
    rows
      .map((q) => {
        const r = PEC.record(s, q, k),
          status = r?.reviewed ? 'Relu' : r ? 'À relire' : PEC.eligible(s, q) ? 'En attente' : '—';
        return btn(
          'point-' + q.id,
          'G' +
            q[k] +
            ' · ' +
            q.number +
            ' · ' +
            q.location +
            ' · ' +
            project.actors[q.agent] +
            ' · ' +
            status,
          '',
          'wide' + (r && !r.reviewed ? ' waiting' : ''),
        );
      })
      .join('')
  );
}
async function printPlan() {
  const el = document.createElement('section');
  el.id = 'printout';
  el.innerHTML = `<h1>PEC · ${esc(project.title)} · ${mode ? 'R' + session.rev : 'Brouillon'}</h1>
 <h2>EXERCICE FICTIF · AUCUNE AUTORISATION</h2>
 <p>${[project.line, project.limits, project.regime, project.ref, project.source, project.channel].map(esc).join(' / ')}</p>
 <div class="printed" style="aspect-ratio:${project.ratio};width:${Math.min(255, 118 * project.ratio)}mm">${project.bg === 'blank' ? '' : '<img alt="Fond" src="' + esc($('background').src) + '">'}${drawSvg(false)}</div>
 <table><thead><tr><th colspan="7">EXERCICE · Rangs saisis manuellement · Responsable ${esc(project.actors.chef)}</th></tr>
 <tr><th>N°</th><th>Connexion</th><th>Lieu</th><th>Agent</th><th>Pose</th><th>Retrait</th><th>Observation</th></tr></thead><tbody>
 ${[...project.points]
   .sort((a, b) => a.pose - b.pose)
   .map(
     (q) =>
       '<tr>' +
       [
         q.number,
         LEGEND.find((l) => l.id === q.type).label,
         pointPlace(q),
         project.actors[q.agent] || '—',
         'G' +
           q.pose +
           (mode && PEC.record(session, q, 'pose')
             ? ' · ' + stampText(PEC.record(session, q, 'pose').time)
             : ''),
         'G' +
           q.retrait +
           (mode && PEC.record(session, q, 'retrait')
             ? ' · ' + stampText(PEC.record(session, q, 'retrait').time)
             : ''),
         [
           q.note,
           mode && PEC.record(session, q, 'pose')?.vat && 'VAT · ' + PEC.record(session, q, 'pose').vat,
         ]
           .filter(Boolean)
           .join(' · '),
       ]
         .map((t) => '<td>' + esc(t) + '</td>')
         .join('') +
       '</tr>',
   )
   .join('')}</tbody></table>${mode ? dispatchTable(session) + printChecks(session) : ''}`;
  document.body.append(el);
  try {
    if (el.querySelector('img')) await el.querySelector('img').decode();
    window.print();
  } finally {
    el.remove();
  }
}
