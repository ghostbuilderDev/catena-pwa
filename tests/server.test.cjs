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
  const publish = { kind: 'publish', plan, text: 'Test' };
  assert.equal((await call('inconnu')).status, 401);
  assert.equal((await call('a', 0, publish)).status, 422);
  assert.equal((await call('chef', 0, publish)).status, 200);
  assert.equal((await call('b')).status, 403);
  const r = await Promise.all([call('a', 1, { kind: 'read' }), call('a', 1, { kind: 'read' })]);
  assert.deepEqual(r.map((x) => x.status).sort(), [200, 409]);
  assert.equal((await call('a', 2, { kind: 'next', text: 'Fictif', by: 'chef' })).status, 422);
  child.kill();
  await once(child, 'exit');
  await start();
  const data = await (await call('chef')).json();
  assert.deepEqual(data.state.read, ['a']);
  assert.equal(data.state.version, 2);
});
test('Enveloppe PWA complète et sans éléments privés', () => {
  const code = fs.readFileSync('site/sw.js', 'utf8');
  const shell = JSON.parse(code.match(/const SHELL\s*=\s*(\[[^;]+\]);/)[1]);
  for (const f of shell) {
    assert.ok(fs.existsSync(path.join('site', f)));
    assert.doesNotMatch(f, /api|sqlite|acces.json/);
  }
});
