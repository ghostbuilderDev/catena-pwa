'use strict';
const fs = require('node:fs'),
  path = require('node:path'),
  crypto = require('node:crypto'),
  { DatabaseSync } = require('node:sqlite'),
  PEC = require('./site/model.js');
process.umask(0o077);
const dir = path.resolve(process.env.PEC_DIR || 'var');
fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
const keyFile = path.join(dir, 'acces.json');
if (!fs.existsSync(keyFile))
  fs.writeFileSync(
    keyFile,
    JSON.stringify(
      Object.fromEntries(PEC.team.map((k) => [k, crypto.randomBytes(32).toString('base64url')])),
      null,
      2,
    ),
    { flag: 'wx', mode: 0o600 },
  );
const keys = JSON.parse(fs.readFileSync(keyFile));
const db = new DatabaseSync(path.join(dir, 'pec.sqlite'));
db.exec(
  'CREATE TABLE IF NOT EXISTS sessions (rev INTEGER PRIMARY KEY, version INTEGER, body TEXT); CREATE TABLE IF NOT EXISTS events (version INTEGER PRIMARY KEY, rev INTEGER, body TEXT)',
);
const last = db.prepare('SELECT body FROM sessions ORDER BY rev DESC LIMIT 1');
const save = db.prepare('INSERT OR REPLACE INTO sessions VALUES (?,?,?)'),
  log = db.prepare('INSERT INTO events VALUES(?,?,?)');
const tls = process.env.PEC_CERT && process.env.PEC_KEY;
const host = process.env.PEC_HOST || '127.0.0.1';
if (!tls && host !== '127.0.0.1') throw Error('HTTPS requis hors boucle locale.');
const port = Number(process.env.PORT || 8787);
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
};
async function handle(req, res) {
  const send = (status, body) => {
    res.writeHead(status, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(body));
  };
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; worker-src 'self' blob:; frame-ancestors 'none'; base-uri 'none'; object-src 'none'",
  );
  try {
    const u = new URL(req.url, 'http://localhost');
    if (!u.pathname.startsWith('/api/')) {
      const name = u.pathname === '/' ? '/index.html' : u.pathname,
        mt = mime[path.extname(name)];
      if (req.method !== 'GET' || !/^\/(?:pdfjs\/|assets\/)?[a-zA-Z0-9._-]+$/.test(name) || !mt)
        return send(404, {});
      const file = path.join(__dirname, 'site', name);
      if (!fs.existsSync(file)) return send(404, {});
      res.setHeader('Content-Type', mt);
      return fs.createReadStream(file).pipe(res);
    }
    if (u.pathname !== '/api/session') return send(404, {});
    const token = Buffer.from((req.headers.authorization || '').replace(/^Bearer /, ''));
    const by = PEC.team.find((k) => {
      const key = Buffer.from(keys[k]);
      return key.length === token.length && crypto.timingSafeEqual(key, token);
    });
    if (!by) return send(401, { error: 'Clé de profil refusée.' });
    const visible = (s) => !s || by === 'chef' || PEC.agents(s).includes(by);
    if (req.method === 'GET') {
      const s = JSON.parse(last.get()?.body || 'null');
      if (!visible(s)) return send(403, { error: 'Profil sans affectation sur ce plan.' });
      if (s && u.searchParams.get('v') === String(s.version)) return send(200, { by, unchanged: true });
      return send(200, { by, state: s });
    }
    if (req.method !== 'POST' || req.headers['content-type'] !== 'application/json') return send(405, {});
    let parts = [],
      size = 0;
    for await (const part of req) {
      size += part.length;
      if (size > 10000000) return send(413, { error: 'Plan trop volumineux.' });
      parts.push(part);
    }
    const { version, action } = JSON.parse(Buffer.concat(parts));
    db.exec('BEGIN IMMEDIATE');
    try {
      const prev = JSON.parse(last.get()?.body || 'null');
      if (version !== (prev?.version || 0)) {
        db.exec('ROLLBACK');
        return send(409, {
          error: 'Version dépassée. Données actualisées. Vérifier puis renouveler la saisie.',
        });
      }
      const s = PEC.apply(prev, action, by);
      save.run(s.rev, s.version, JSON.stringify(s));
      log.run(
        s.version,
        s.rev,
        JSON.stringify({ ...s.log[0], photo: action.kind === 'declare' ? action.photo : undefined }),
      );
      db.exec('COMMIT');
      return send(200, { state: s, by });
    } catch (e) {
      db.exec('ROLLBACK');
      return send(422, { error: e.message });
    }
  } catch {
    return send(400, { error: 'Requête non valide.' });
  }
}
const server = tls
  ? require('node:https').createServer(
      { cert: fs.readFileSync(process.env.PEC_CERT), key: fs.readFileSync(process.env.PEC_KEY) },
      handle,
    )
  : require('node:http').createServer(handle);
server.listen(port, host, () =>
  console.log(
    'PEC • EXERCICE • ' +
      (tls ? 'https' : 'http') +
      '://' +
      host +
      ':' +
      port +
      ' • clés individuelles dans ' +
      keyFile,
  ),
);
