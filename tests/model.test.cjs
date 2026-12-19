const test = require('node:test'),
  assert = require('node:assert/strict'),
  P = require('../site/model.js');
const plan = {
  title: 'EX',
  line: 'A',
  limits: 'B',
  regime: '25 kV alternatif',
  ref: 'Exemple',
  channel: 'Test',
  actors: { chef: 'R', a: 'A', b: 'B' },
  bg: 'blank',
  source: 'Fictif',
  ratio: 1.6,
  marks: [],
  points: ['a', 'b', 'a'].map((agent, i) => ({
    agent,
    number: String(i + 1),
    id: 'p' + i,
    pose: i < 2 ? 1 : 2,
    retrait: i < 2 ? 2 : 1,
    note: '',
    location: 'Secteur ' + i,
    x: 10,
    y: 15,
    lx: 20,
    ly: 20,
    size: 1,
    type: i < 2 ? 'encadrement' : 'rail',
  })),
};
if (P.field) Object.assign(plan, P.field.sample(plan));
const answers = (s) => Object.fromEntries(P.field.gates(s).map((g) => [g.id, g.input ? 'test' : true]));
const step = (s, kind, by = 'chef', i, extra = {}) =>
  P.apply(
    s,
    {
      kind,
      text: 'Exercice',
      ...(kind === 'publish' && { protocol: 6 }),
      ...(kind === 'next' && P.field && s && s.phase !== 'closed' && { answers: answers(s) }),
      ...(!P.field && { vat: 'Observation simulée' }),
      id: i == null ? undefined : 'p' + i,
      photo: 'data:image/jpeg;base64,/9j/AAAA',
      ...extra,
    },
    by,
  );
const initial = () => step(null, 'publish', 'chef', null, { plan });
function reachPose(s) {
  for (const by of P.agents(s)) s = step(s, 'read', by);
  s = step(s, 'next');
  if (P.field) {
    assert.equal(s.phase, 'attest');
    s = step(s, 'next');
  }
  assert.equal(s.phase, 'pose');
  return s;
}
const start = () => reachPose(initial());
function trace(s, i) {
  if (!P.field) return s;
  const q = s.plan.points[i];
  for (const t of P.field.steps(s.plan, q, s.phase))
    s = step(s, 'trace', q.agent, i, { code: t.id, checked: true, text: t.input ? 'TEST' : '' });
  return s;
}
function afterBatch(s) {
  const placing = s.phase === 'pose';
  s = step(s, 'next');
  if (P.field && placing) {
    for (const phase of ['meeting', 'work', 'finish']) {
      assert.equal(s.phase, phase);
      assert.throws(() => step(s, 'next'));
      if (phase === 'work') {
        assert.throws(() => step(s, 'post', 'a', null, { checked: true }));
        assert.throws(() => step(s, 'post', 'chef', null, { checked: false }));
        s = step(s, 'post', 'chef', null, { text: 'ici', checked: true });
      } else {
        assert.throws(() => step(s, 'participate', 'chef'));
        for (const by of P.agents(s)) {
          assert.throws(() => step(s, 'next'));
          s = step(s, 'participate', by);
          assert.throws(() => step(s, 'participate', by));
        }
      }
      s = step(s, 'next');
    }
    assert.equal(s.phase, 'retrait');
    return s;
  }
  return step(s, 'next');
}
function exchange(s, agent) {
  if (!s.dispatches) return s;
  const b = P.batches(s).find((b) => b.agent === agent);
  const a = { agent, code: b.code, rank: b.rank };
  const given = P.suggest(s, b.code),
    received = String(s.version + 100);
  s = step(s, 'sendDispatch', b.from, null, { ...a, given });
  const seq = s.version;
  s = step(s, 'receiveDispatch', b.to, null, { ...a, seq, echo: given, received });
  return step(s, 'closeDispatch', b.from, null, { ...a, seq, checked: true, echo: received });
}
const ready = () => exchange(start(), 'a');
test('Numéros uniques, lieux et profils obligatoires', () => {
  for (const patch of [
    { number: '2' },
    { agent: '' },
    { agent: 'chef' },
    { location: '' },
    { type: 'absent' },
    { pose: 0 },
    { retrait: 1.5 },
    { x: 120 },
  ]) {
    const p = structuredClone(plan);
    Object.assign(p.points[0], patch);
    assert.throws(() => P.check(p));
  }
});
test('Révision figée, profils et lecture', () => {
  const s = initial();
  assert.throws(() => step(s, 'publish', 'chef', null, { plan }));
  assert.throws(() => step(s, 'next'));
  assert.throws(() => step(s, 'read', 'chef'));
  assert.throws(() => step(s, 'read', 'c'));
  assert.throws(() => step(s, 'declare', 'a', 0));
  assert.throws(() => step(step(step(s, 'read', 'a'), 'read', 'b'), 'next', 'a'));
});
test('Groupe, affectation, photo et contrôle distinct', () => {
  const s = trace(ready(), 0);
  assert.throws(() => step(s, 'declare', 'a', 2));
  assert.throws(() => step(s, 'declare', 'b', 0));
  assert.throws(() => step(s, 'declare', 'a', 0, { photo: '' }));
  const d = step(s, 'declare', 'a', 0);
  assert.throws(() => step(d, 'review', 'a', 0));
  assert.throws(() => step(d, 'declare', 'a', 0));
  assert.throws(() => step(d, 'next'));
});
test('Écart et refus suspendent, imposent une nouvelle lecture', () => {
  let s = step(step(trace(ready(), 0), 'declare', 'a', 0), 'reject', 'chef', 0);
  assert.ok(s.alert);
  assert.throws(() => step(s, 'declare', 'a', 0));
  assert.throws(() => step(s, 'resolve', 'a'));
  s = step(s, 'resolve');
  assert.deepEqual(s.read, []);
  assert.throws(() => step(s, 'declare', 'a', 0));
});
test('Retour de message lié à son destinataire', () => {
  let s = step(step(initial(), 'read', 'a'), 'read', 'b');
  s = step(s, 'message', 'chef', 0, { to: 'a' });
  const seq = s.version;
  assert.throws(() => step(s, 'next'));
  assert.throws(() => step(s, 'ack', 'b', null, { seq }));
  s = step(s, 'ack', 'a', null, { seq });
  assert.throws(() => step(s, 'ack', 'a', null, { seq }));
  assert.throws(() => step(s, 'next'));
  assert.throws(() => step(s, 'confirm', 'a', null, { seq: s.version }));
  s = step(s, 'confirm', 'chef', null, { seq: s.version });
  assert.equal(step(s, 'next').phase, P.field ? 'attest' : 'pose');
});
test('Pose, dépose en ordre inverse, clôture et absence de reprise implicite', () => {
  let s = start();
  for (const arr of [
    [1, 0, 2],
    [2, 1, 0],
  ]) {
    for (const i of arr) {
      const by = plan.points[i].agent;
      s = exchange(s, by);
      s = step(step(trace(s, i), 'declare', by, i), 'review', 'chef', i);
      if (s.dispatches) assert.throws(() => step(s, 'next'));
      s = exchange(s, by);
    }
    s = afterBatch(s);
  }
  assert.equal(s.phase, 'closed');
  assert.throws(() => step(s, 'next'));
  assert.equal(step(s, 'publish', 'chef', null, { plan }).rev, 2);
});
test('Événement non prévu refusé', () => assert.throws(() => step(ready(), 'autorisation', 'chef', 0)));
test('Deux signalements restent suspendus jusqu’au traitement de chacun', () => {
  let s = step(step(ready(), 'alert', 'a', 0), 'alert', 'b', 1);
  s = step(s, 'resolve');
  assert.equal(s.alert.by, 'b');
  assert.throws(() => step(s, 'read', 'a'));
  s = step(s, 'resolve');
  assert.equal(s.alert, null);
  assert.deepEqual(s.read, []);
});
const legacy = !P.dispatchTypes && require('../package.json').version === '0.4.1';
test('Registre · destinataire, doubles numéros et désaccord', { skip: legacy }, () => {
  let s = start();
  const a = { agent: 'a', code: 'AP', rank: 1, given: '1' };
  assert.throws(() => step(s, 'declare', 'a', 0));
  assert.throws(() => step(s, 'sendDispatch', 'a', null, a));
  assert.throws(() => step(s, 'sendDispatch', 'chef', null, { ...a, code: 'CP' }));
  s = step(s, 'sendDispatch', 'chef', null, a);
  const ret = { ...a, seq: s.version, echo: '1', received: '3' };
  assert.throws(() => step(s, 'sendDispatch', 'chef', null, { ...a, agent: 'b' }));
  assert.throws(() => step(s, 'receiveDispatch', 'b', null, ret));
  assert.throws(() => step(s, 'receiveDispatch', 'a', null, { ...ret, echo: '2' }));
  s = step(s, 'receiveDispatch', 'a', null, ret);
  assert.throws(() => step(s, 'declare', 'a', 0));
  assert.throws(() => step(s, 'closeDispatch', 'chef', null, { ...ret, checked: true }));
  assert.throws(() => step(s, 'closeDispatch', 'a', null, { ...ret, checked: true, echo: '3' }));
  s = step(s, 'dispute', 'chef', null, ret);
  assert.ok(s.alert && s.dispatches[0].void);
  assert.throws(() => step(s, 'sendDispatch', 'chef', null, { ...a, given: '2' }));
  s = step(s, 'resolve');
  assert.throws(() => step(s, 'sendDispatch', 'chef', null, { ...a, given: '2' }));
  s = step(step(s, 'read', 'a'), 'read', 'b');
  assert.equal(P.suggest(s, 'AP'), '2');
  s = exchange(s, 'a');
  assert.equal(s.dispatches.length, 2);
  assert.throws(() => step(s, 'declare', 'a', 0, { vat: '' }));
  assert.throws(() => step(s, 'sendDispatch', 'a', null, { ...a, code: 'CP', given: '21' }));
});
test('Registre · plusieurs repères, quatre sens et ordre des phases', { skip: legacy }, () => {
  const p = structuredClone(plan);
  p.points = p.points.slice(0, 2);
  p.points[1].number = "X'";
  p.points[1].agent = 'a';
  p.points[1].retrait = 2;
  if (P.field) Object.assign(p, P.field.sample(p));
  let s = reachPose(step(null, 'publish', 'chef', null, { plan: p }));
  for (let i = 0; i < 2; i++) {
    s = exchange(s, 'a');
    assert.deepEqual(s.dispatches.at(-1).ids, ['p0', 'p1']);
    for (const id of [1, 0]) s = step(step(trace(s, id), 'declare', 'a', id), 'review', 'chef', id);
    assert.throws(() => step(s, 'next'));
    s = exchange(s, 'a');
    s = afterBatch(s);
  }
  assert.deepEqual(
    s.dispatches.map((d) => [d.code, d.given, d.from, d.to]),
    [
      ['AP', '1', 'chef', 'a'],
      ['CP', '21', 'a', 'chef'],
      ['AD', '41', 'chef', 'a'],
      ['CD', '61', 'a', 'chef'],
    ],
  );
  assert.equal(s.phase, 'closed');
});
