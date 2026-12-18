const test = require('node:test'),
  assert = require('node:assert/strict'),
  P = require('../site/model.js');
const plan = {
  title: 'EX',
  line: 'A',
  limits: 'B',
  regime: 'Test',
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
    retrait: i ? 1 : 2,
    note: '',
    location: 'Secteur ' + i,
    x: 10,
    y: 15,
    lx: 20,
    ly: 20,
    size: 1,
    type: 'rail',
  })),
};
const step = (s, kind, by = 'chef', i, extra = {}) =>
  P.apply(
    s,
    {
      kind,
      text: 'Exercice',
      id: i == null ? undefined : 'p' + i,
      photo: 'data:image/jpeg;base64,/9j/AAAA',
      ...extra,
    },
    by,
  );
const initial = () => step(null, 'publish', 'chef', null, { plan });
const ready = () => step(step(step(initial(), 'read', 'a'), 'read', 'b'), 'next');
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
  const s = ready();
  assert.throws(() => step(s, 'declare', 'a', 2));
  assert.throws(() => step(s, 'declare', 'b', 0));
  assert.throws(() => step(s, 'declare', 'a', 0, { photo: '' }));
  const d = step(s, 'declare', 'a', 0);
  assert.throws(() => step(d, 'review', 'a', 0));
  assert.throws(() => step(d, 'declare', 'a', 0));
  assert.throws(() => step(d, 'next'));
});
test('Écart et refus suspendent, imposent une nouvelle lecture', () => {
  let s = step(step(ready(), 'declare', 'a', 0), 'reject', 'chef', 0);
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
  assert.equal(step(s, 'next').phase, 'pose');
});
test('Deux séquences indépendantes, clôture, aucune reprise implicite', () => {
  let s = ready();
  for (const arr of [
    [1, 0, 2],
    [2, 1, 0],
  ]) {
    for (const i of arr) s = step(step(s, 'declare', plan.points[i].agent, i), 'review', 'chef', i);
    s = step(step(s, 'next'), 'next');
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
