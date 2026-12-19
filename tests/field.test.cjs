'use strict';
const { describe, test } = require('node:test');
const assert = require('node:assert/strict');
const P = require('../site/model.js');
const F = P.field;
const jpeg = 'data:image/jpeg;base64,/9j/AAAA';
function example(types = ['encadrement', 'encadrement', 'support', 'rail']) {
  const plan = {
    title: 'Simulation',
    line: 'Ligne école',
    limits: 'A à Z',
    regime: '25 kV alternatif',
    ref: 'Fictif',
    channel: 'Essai',
    actors: { chef: 'Responsable', a: 'Alice', b: 'Basile' },
    bg: 'blank',
    source: 'Fictif',
    ratio: 1.6,
    marks: [],
    points: types.map((type, i) => ({
      type,
      ...(type === 'volante' && { ax: 10, ay: 35, bx: 35, by: 60 }),
      id: 'p' + i,
      agent: i % 2 ? 'b' : 'a',
      number: String(i + 1),
      pose: i < 2 ? 1 : 2,
      retrait: i < 2 ? 2 : 1,
      location: 'Lieu ' + i,
      note: '',
      x: 10 + 20 * i,
      y: 25,
      lx: 10 + 20 * i,
      ly: 35,
      size: 1,
    })),
  };
  return Object.assign(plan, F.sample(plan));
}
const act = (s, kind, by = 'chef', extra = {}) => P.apply(s, { kind, text: 'Exercice', ...extra }, by);
const publish = (plan = example()) => act(null, 'publish', 'chef', { protocol: 6, plan });
const answers = (s) => Object.fromEntries(F.gates(s).map((g) => [g.id, g.input ? 'test' : true]));
const next = (s) => act(s, 'next', 'chef', { answers: answers(s) });
const readAll = (s) => P.agents(s).reduce((state, k) => act(state, 'read', k), s);
const start = () => next(next(readAll(publish())));
function ready() {
  let s = start();
  const a = { agent: 'a', code: 'AP', rank: 1 };
  s = act(s, 'sendDispatch', 'chef', { ...a, given: '1' });
  const seq = s.version;
  s = act(s, 'receiveDispatch', 'a', { ...a, seq, echo: '1', received: '3' });
  return act(s, 'closeDispatch', 'chef', { ...a, seq, echo: '3', checked: true });
}
const steps = (s, i = 0) => F.steps(s.plan, s.plan.points[i], s.phase);
const trace = (s, t, extra = {}, by = 'a') =>
  act(s, 'trace', by, { id: 'p0', code: t.id, checked: true, text: t.input ? 'TEST' : '', ...extra });
const declare = (s, extra = {}) => act(s, 'declare', 'a', { id: 'p0', photo: jpeg, ...extra });
const previousVersion = !F && /^0\.[45]\./.test(require('../package.json').version);
describe('PEC 0.6 · fiches de suivi', { skip: previousVersion }, () => {
  test('Publication · version, dossier, fiches et inversion des groupes', () => {
    const p = example();
    assert.equal(publish(p).phase, 'brief');
    assert.throws(() => act(null, 'publish', 'chef', { plan: p }));
    assert.throws(() => act(null, 'publish', 'chef', { plan: p, protocol: 5 }));
    for (const patch of [
      (x) => delete x.study,
      (x) => delete x.points[1].job,
      (x) => x.points.forEach((q) => (q.retrait = q.pose)),
      (x) => x.points.forEach((q) => (q.retrait = 1)),
      (x) => (x.regime = 'Autre / mixte'),
    ]) {
      const bad = structuredClone(p);
      patch(bad);
      assert.throws(() => publish(bad));
    }
  });
  test('Briefing et attestation · chaque réponse est requise et la référence reste obligatoire', () => {
    let s = readAll(publish());
    for (const phase of ['brief', 'attest']) {
      assert.equal(s.phase, phase);
      const full = answers(s);
      assert.ok(Object.keys(full).length > 0);
      assert.throws(() => act(s, 'next', 'a', { answers: full }));
      assert.throws(() => act(s, 'next', 'chef', { answers: full, text: '  ' }));
      assert.throws(() => act(s, 'next'));
      for (const [id, value] of Object.entries(full)) {
        const partial = { ...full };
        delete partial[id];
        assert.throws(() => act(s, 'next', 'chef', { answers: partial }), id);
        assert.throws(
          () => act(s, 'next', 'chef', { answers: { ...full, [id]: value === true ? false : '  ' } }),
          id,
        );
      }
      assert.throws(() => act(s, 'participate', 'a'));
      assert.throws(() => act(s, 'post', 'chef', { checked: true }));
      s = next(s);
    }
    assert.equal(s.phase, 'pose');
  });
  test('Aucune trace avant la dépêche, hors rang, hors profil ou dans le désordre', () => {
    const before = start();
    assert.throws(() => trace(before, steps(before)[0]));
    let s = ready();
    const rows = steps(s);
    assert.ok(rows.length > 1);
    assert.throws(() => trace(s, rows[0], {}, 'b'));
    assert.throws(() => trace(s, rows[0], {}, 'chef'));
    assert.throws(() => trace(s, steps(s, 2)[0], { id: 'p2' }));
    assert.throws(() => trace(s, rows[1]));
    for (const row of rows) {
      assert.throws(() => declare(s, { vat: 'Texte seul', checked: true, steps: rows }));
      assert.throws(() => trace(s, row, { checked: false }));
      if (row.input) assert.throws(() => trace(s, row, { text: ' ' }));
      const prev = s;
      s = trace(s, row);
      assert.equal(s.version, prev.version + 1);
      assert.equal(s.log[0].kind, 'trace');
      assert.equal(s.log[0].by, 'a');
      assert.throws(() => trace(s, row));
    }
    assert.throws(() => declare(s, { photo: '' }));
    assert.throws(() => declare(s, { text: '  ' }));
    const d = declare(s);
    assert.equal(P.record(d, d.plan.points[0]).reviewed, false);
    assert.throws(() => trace(d, rows[0]));
    assert.throws(() => declare(d));
  });
  test('Écart · les traces d’une fiche incomplète restent au journal et la fiche doit être reprise', () => {
    let s = ready();
    const rows = steps(s);
    s = trace(s, rows[0]);
    const old = s.log[0].seq;
    s = act(s, 'alert', 'b', { id: 'p1' });
    assert.throws(() => trace(s, rows[1]));
    s = act(s, 'resolve');
    assert.throws(() => trace(s, rows[0]));
    s = readAll(s);
    assert.ok(s.log.some((e) => e.seq === old && e.kind === 'trace'));
    assert.throws(() => trace(s, rows[1]));
    for (const row of rows) s = trace(s, row);
    assert.equal(declare(s).log[0].kind, 'declare');
  });

  test('Préparation · retour de traction, titres, arrivées, espacement et références liées', () => {
    for (const patch of [
      (p) => (p.study.arrivals += ';Autre arrivée'),
      (p) => (p.study.arrivals += ';' + p.study.arrivals),
      (p) => (p.study.authority = '  ALICE '),
      (p) => (p.study.credentials.a = 'CB1'),
      (p) => (p.study.credentials.chef = 'CH2'),
      (p) => (p.study.blue = ' '),
      (p) => (p.study.gap = '1000'),
      (p) => (p.study.gap = '-1'),
      (p) => (p.points[0].job.circuit = 'isolée'),
      (p) => (p.points[0].job.crct = ' '),
      (p) => (p.points[1].job.targets = 'B ; B'),
      (p) => (p.points[2].job.role = 'inter'),
      (p) => (p.points[0].retrait = 3),
    ]) {
      const p = example();
      patch(p);
      assert.throws(() => publish(p), String(patch));
    }
  });
  test('Coactivité, chevauchement et chantiers successifs · pièces conditionnelles distinctes', () => {
    const p = example();
    for (const [phase, list] of [
      ['brief', ['coact', 'coord', 'adjacent']],
      ['meeting', ['handover']],
      ['finish', ['return']],
    ]) {
      const checks = (plan) =>
        F.gates({ phase, plan })
          .filter((g) => g.input)
          .map((g) => g.id);
      for (const id of list) assert.ok(!checks(p).includes(id));
      const extra = structuredClone(p);
      Object.assign(extra.study, { third: 'yes', overlap: 'yes', successive: 'yes' });
      for (const id of list) assert.ok(checks(extra).includes(id));
    }
  });
  test('Continu · changement des titres, groupes, induction et doublement des encadrements', () => {
    const p = dcPlan();
    assert.equal(publish(p).phase, 'brief');
    p.study.near = 'yes';
    assert.throws(() => publish(p));
    p.points[1].job.targets = p.study.arrivals;
    assert.equal(publish(p).phase, 'brief');
    p.study.gap = '1200';
    assert.throws(() => publish(p));
    p.study.induction = 'no';
    assert.equal(publish(p).phase, 'brief');
    for (const patch of [
      (x) => (x.study.groups = '4'),
      (x) => delete x.points[1].job.contact,
      (x) => (x.points[2].job.self = 'yes'),
      (x) => (x.study.credentials.a = 'CH1'),
    ]) {
      const bad = structuredClone(p);
      patch(bad);
      assert.throws(() => publish(bad), String(patch));
    }
  });
  test('CV · tension, longueur et extrémités d’une paire de perches', () => {
    for (const [p, max] of [
      [example(['encadrement', 'volante']), 3],
      [dcPlan(['encadrement', 'volante']), 2],
    ]) {
      const cv = p.points[1].job;
      cv.length = String(max);
      assert.equal(publish(p).phase, 'brief');
      cv.length = String(max + 0.01);
      assert.throws(() => publish(p));
      cv.length = '1';
      cv.second = cv.first;
      assert.throws(() => publish(p));
      cv.second = 'Autre extrémité';
      cv.cv = 'mass';
      if (max === 3) assert.throws(() => publish(p));
      else assert.equal(publish(p).phase, 'brief');
    }
  });

  test('Fiche d’exercice · chaque élément reçoit sa propre séquence de VAT', () => {
    const p = example();
    const q = p.points[0];
    q.job.targets += '; Deuxième élément';
    const rows = F.steps(p, q, 'pose');
    assert.deepEqual(
      rows.filter((t) => /^(pre|vat|after)/.test(t.id)).map((t) => t.id),
      ['pre0', 'vat0', 'after0', 'pre1', 'vat1', 'after1'],
    );
    assert.ok(rows.findIndex((t) => t.id === 'after1') < rows.findIndex((t) => t.id === 'rail1'));
    for (const t of rows.filter((t) => t.id.endsWith('1') && t.id !== 'rail1'))
      assert.match(t.label, /Deuxième élément/);
    const removed = F.steps(p, q, 'retrait').map((t) => t.id);
    assert.ok(!removed.some((t) => /^(pre|vat|after)/.test(t)));
  });
  test('Gestes · CLR, CLRS et CV, dépose dans le sens inverse selon le régime', () => {
    const types = ['encadrement', 'volante', 'support', 'rail'];
    for (const p of [example(types), dcPlan(types)]) {
      const ac = p.regime === '25 kV alternatif';
      const hands = ac ? ['rail1', 'rail2'] : ['rail1'];
      const expected = [
        [...hands, 'hook'],
        ['cvA', 'cvB'],
        [...hands, 'support', 'hook'],
        [...hands, 'hook'],
      ];
      p.points.forEach((q, i) => {
        const ids = (phase) =>
          F.steps(p, q, phase)
            .filter((t) => /^(rail|support$|hook$|cv)/.test(t.id))
            .map((t) => t.id);
        assert.deepEqual(ids('pose'), expected[i]);
        assert.deepEqual(ids('retrait'), [...expected[i]].reverse());
      });
      p.points[1].job.cv = 'short';
      const short = F.steps(p, p.points[1], 'pose').map((t) => t.id);
      assert.ok(short.includes('cvShort'));
      assert.ok(!short.some((t) => /^rail|^cv[AB]$/.test(t)));
    }
  });
  test('Contexte · monorail, nuit, feeder, self et cas 2 × 25 kV', () => {
    const p = example(['encadrement', 'self', 'feeder', 'rail']);
    const get = (i, id) => F.steps(p, p.points[i], 'pose').find((t) => t.id === id);
    assert.ok(get(1, 'self'));
    assert.equal(get(0, 'self'), undefined);
    assert.match(get(2, 'vat0').detail, /alignement/);
    assert.match(get(0, 'rail2').detail, /Autre file/i);
    assert.doesNotMatch(get(0, 'flag').detail, /éclairage/i);
    p.study.night = 'yes';
    p.points[0].job.circuit = 'mono';
    p.points[0].job.crct = 'File B';
    assert.match(get(0, 'flag').detail, /éclairage/i);
    assert.match(get(0, 'rail2').detail, /même file/i);
    p.regime = '2 × 25 kV alternatif';
    assert.match(get(2, 'vat0').detail, /spécifique/);
    assert.equal(publish(p).phase, 'brief');
  });

  test('Reprise de VAT · motif obligatoire, conservation du journal et verrou dès la première prise', () => {
    let s = ready();
    const rows = steps(s);
    const repeat = (by = 'a', text = 'Nouvelle vérification fictive') =>
      act(s, 'repeatVAT', by, { id: 'p0', text });
    const from = rows.findIndex((t) => t.id === 'pre0');
    const end = rows.findIndex((t) => t.id === 'rail1');
    assert.ok(from >= 0 && end > from);
    for (const row of rows.slice(0, from)) s = trace(s, row);
    assert.throws(() => repeat());
    for (const row of rows.slice(from, end)) s = trace(s, row);
    assert.throws(() => repeat('a', ' '));
    assert.throws(() => repeat('chef'));
    assert.throws(() => repeat('b'));
    const old = P.traces(s, s.plan.points[0])
      .slice(from)
      .map((t) => t.seq);
    s = repeat();
    assert.deepEqual(s.log[0].replaced, old);
    for (const seq of old) assert.ok(s.log.some((e) => e.seq === seq && e.kind === 'trace'));
    assert.equal(P.traces(s, s.plan.points[0]).length, from);
    assert.throws(() => trace(s, rows[end]));
    assert.throws(() => declare(s));
    for (const row of rows.slice(from, end + 1)) s = trace(s, row);
    assert.throws(() => repeat());
    for (const row of rows.slice(end + 1)) s = trace(s, row);
    s = declare(s, { vat: 'texte contrôlé par le client' });
    assert.equal(P.record(s, s.plan.points[0]).vat, rows.find((r) => r.id === 'vat0').label);
  });
  test('Refus · efface la trace active et empêche la réutilisation de la déclaration', () => {
    let s = ready();
    for (const row of steps(s)) s = trace(s, row);
    s = declare(s);
    s = act(s, 'reject', 'chef', { id: 'p0' });
    assert.ok(s.alert);
    assert.equal(P.record(s, s.plan.points[0]), undefined);
    assert.equal(P.traces(s, s.plan.points[0]).length, 0);
    s = readAll(act(s, 'resolve'));
    assert.throws(() => declare(s));
    assert.throws(() => act(s, 'review', 'chef', { id: 'p0' }));
  });
  test('Ancienne révision sans protocole · lecture seule, alerte et interruption restent possibles', () => {
    const s = start();
    delete s.protocol;
    assert.throws(() => act(s, 'sendDispatch', 'chef', { agent: 'a', code: 'AP', rank: 1, given: '1' }));
    assert.throws(() => act(s, 'message', 'a', { to: 'chef' }));
    assert.ok(act(s, 'alert', 'a').alert);
    assert.equal(act(s, 'cancel').phase, 'closed');
  });
});
function dcPlan(types) {
  const p = example(types);
  p.regime = '1 500 V continu';
  Object.assign(p.study, { near: 'no', groups: '2', credentials: { chef: 'CB3', a: 'CB1', b: 'CB1' } });
  for (const q of p.points) if (q.type !== 'volante') q.job.contact = 'porteur';
  return p;
}
test('Cas particuliers et contrôles complémentaires de préparation', { skip: previousVersion }, () => {
  const plan = example(['encadrement', 'volante']);
  Object.assign(plan.study, { neutral: 'yes', cut: 'yes', equipment: 'yes', other: 'yes' });
  const s = publish(plan);
  for (const id of ['neutral', 'cut', 'machines', 'special'])
    assert.ok(F.gates(s).find((g) => g.id === id && g.input));
  for (const id of ['neutralReview', 'continuity', 'equipReview'])
    assert.ok(F.gates({ ...s, phase: 'pose' }).some((g) => g.id === id));
  plan.points[1].job.cv = 'short';
  assert.throws(() => publish(plan));
  plan.study.cut = 'no';
  plan.study.equipment = 'no';
  assert.throws(() => publish(plan));
  plan.study.equipment = 'yes';
  assert.ok(publish(plan));
});
