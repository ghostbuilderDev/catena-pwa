const test = require('node:test'),
  assert = require('node:assert/strict'),
  os = require('node:os'),
  fs = require('node:fs'),
  path = require('node:path'),
  cp = require('node:child_process'),
  { once } = require('node:events');
test('API privée, rôles, conflit de version, reprise de la base', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pec-test-'));
  const port = 17800 + Math.floor(Math.random() * 800);
  let child;
  async function start() {
    child = cp.spawn(process.execPath, ['server.cjs'], {
      env: { ...process.env, PORT: String(port), PEC_DIR: dir },
      stdio: ['ignore', 'pipe', 'inherit'],
    });
    await once(child.stdout, 'data');
  }
  t.after(async () => {
    if (child?.exitCode === null && child.signalCode === null) {
      child.kill();
      await once(child, 'exit');
    }
    fs.rmSync(dir, { recursive: true, force: true });
  });
  await start();
  const keys = JSON.parse(fs.readFileSync(path.join(dir, 'acces.json')));
  const raw = (auth, body, query = '') =>
    fetch('http://127.0.0.1:' + port + '/api/session' + query, {
      method: body === undefined ? 'GET' : 'POST',
      headers: { Authorization: auth, 'Content-Type': 'application/json; charset=utf-8' },
      body,
    });
  const call = (k, version, action) =>
    fetch('http://127.0.0.1:' + port + '/api/session', {
      method: action ? 'POST' : 'GET',
      headers: { Authorization: 'Bearer ' + keys[k], 'Content-Type': 'application/json' },
      body: action ? JSON.stringify({ version, action }) : undefined,
    });
  const plan = {
    title: 'EX',
    line: 'A',
    limits: 'B',
    regime: 'Test',
    ref: 'Exemple',
    channel: 'Test',
    actors: { chef: 'R', a: 'A' },
    bg: 'blank',
    source: 'Fictif',
    ratio: 1.6,
    marks: [],
    points: [
      {
        agent: 'a',
        number: '1',
        id: 'p0',
        pose: 1,
        retrait: 1,
        note: '',
        location: 'Secteur',
        x: 10,
        y: 15,
        lx: 20,
        ly: 20,
        size: 1,
        type: 'rail',
      },
    ],
  };
  const { field } = require('../site/model.js');
  const prepare = (p) => {
    if (field) Object.assign(p, field.sample(p));
    return { kind: 'publish', plan: p, protocol: 6, text: 'Test' };
  };
  const publish = prepare(structuredClone(plan));
  assert.equal((await call('inconnu')).status, 401);
  assert.equal(new Set(Object.values(keys)).size, Object.keys(keys).length);
  assert.equal((await raw(keys.chef)).status, 401);
  for (const body of [
    '{',
    'null',
    '{}',
    '{"version":"0","action":{"kind":"publish"}}',
    '{"version":0,"action":null}',
  ]) {
    const bad = await raw('Bearer ' + keys.chef, body);
    assert.equal(bad.status, 400);
    assert.match(bad.headers.get('cache-control'), /no-store/);
    assert.doesNotMatch(await bad.text(), /JSON|TypeError|SQLite|stack/);
  }
  assert.equal((await raw('Bearer ' + keys.chef, ' '.repeat(10000001))).status, 413);
  assert.equal((await (await call('chef')).json()).state, null);
  assert.equal((await call('a', 0, publish)).status, 422);
  assert.equal((await call('chef', 0, publish)).status, 200);
  const dataA = await raw('Bearer ' + keys.a, undefined, '?v=1');
  assert.match(dataA.headers.get('cache-control'), /no-store/);
  assert.match(dataA.headers.get('vary'), /Authorization/);
  assert.deepEqual(await dataA.json(), { by: 'a', unchanged: true });
  assert.equal((await call('b')).status, 403);
  assert.equal((await call('b', 0, { kind: 'read' })).status, 403);
  const r = await Promise.all([call('a', 1, { kind: 'read' }), call('a', 1, { kind: 'read' })]);
  assert.deepEqual(r.map((x) => x.status).sort(), [200, 409]);
  assert.equal((await call('a', 2, { kind: 'next', text: 'Fictif', by: 'chef' })).status, 422);
  child.kill();
  await once(child, 'exit');
  await start();
  const data = await (await call('chef')).json();
  assert.deepEqual(data.state.read, ['a']);
  assert.equal(data.state.version, 2);
  assert.equal(data.state.log[0].by, 'a');
  const { DatabaseSync } = require('node:sqlite');
  const db = new DatabaseSync(path.join(dir, 'pec.sqlite'));
  try {
    // Une défaillance du journal doit aussi annuler l'écriture de la session.
    db.exec(
      "CREATE TRIGGER test_failure BEFORE INSERT ON events BEGIN SELECT RAISE(ABORT, 'diagnostic interne'); END;",
    );
    const fail = await call('chef', 2, { kind: 'cancel', text: 'Fictif' });
    assert.equal(fail.status, 503);
    assert.doesNotMatch(await fail.text(), /diagnostic interne|SQLite|pec.sqlite/);
    assert.equal((await (await call('chef')).json()).state.phase, 'brief');
    db.exec('DROP TRIGGER test_failure');
    assert.equal((await call('chef', 2, { kind: 'cancel', text: 'Fictif' })).status, 200);
    const changed = structuredClone(plan);
    changed.actors = { chef: 'R', b: 'B' };
    changed.points[0].agent = 'b';
    const newer = await call('chef', 3, prepare(changed));
    assert.equal(newer.status, 200);
    assert.equal((await newer.json()).state.rev, 2);
    // Un profil écarté de R2 ne doit rien recevoir, même avec la version exacte.
    for (const result of [
      await raw('Bearer ' + keys.a, undefined, '?v=4'),
      await call('a', 2, { kind: 'read' }),
      await call('a', 4, { kind: 'read' }),
    ]) {
      assert.equal(result.status, 403);
      assert.deepEqual(Object.keys(await result.json()), ['error']);
    }
    assert.equal((await call('b', 3, { kind: 'read' })).status, 409);
    assert.equal((await call('b', 4, { kind: 'read' })).status, 200);
    assert.deepEqual(
      db
        .prepare('SELECT rev,version FROM sessions ORDER BY rev')
        .all()
        .map((row) => [row.rev, row.version]),
      [
        [1, 3],
        [2, 5],
      ],
    );
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM events').get().n, 5);
  } finally {
    db.close();
  }
});
test('Enveloppe PWA complète et sans éléments privés', () => {
  const code = fs.readFileSync('site/sw.js', 'utf8');
  const shell = JSON.parse(code.match(/const SHELL\s*=\s*(\[[^;]+\]);/)[1]);
  for (const f of shell) {
    assert.ok(fs.existsSync(path.join('site', f)));
    assert.doesNotMatch(f, /api|sqlite|acces.json/);
  }
});
