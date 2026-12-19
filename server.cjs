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
function loadKeys() {
  try {
    const keys = JSON.parse(fs.readFileSync(keyFile, 'utf8'));
    const values = PEC.team.map((k) => keys[k]);
    if (
      values.every((v) => typeof v === 'string' && /^[A-Za-z0-9_-]{43}$/.test(v)) &&
      new Set(values).size === values.length
    )
      return values.map((v) => Buffer.from(v));
  } catch {
    // Une erreur JSON peut contenir un extrait de clé.
  }
  throw Error('Clés de test illisibles, manquantes ou en double. Contrôler acces.json hors ligne.');
}
const keys = loadKeys();
function profile(auth) {
  const match = /^Bearer ([A-Za-z0-9_-]{43})$/i.exec(auth || '');
  if (!match) return;
  const token = Buffer.from(match[1]);
  let who;
  for (let i = 0; i < keys.length; i++) {
    if (crypto.timingSafeEqual(keys[i], token)) who = PEC.team[i];
  }
  return who;
}
const db = new DatabaseSync(path.join(dir, 'pec.sqlite'));
db.exec(
  'PRAGMA busy_timeout=1000; PRAGMA synchronous=FULL; ' +
    'CREATE TABLE IF NOT EXISTS sessions (rev INTEGER PRIMARY KEY, version INTEGER, body TEXT); ' +
    'CREATE TABLE IF NOT EXISTS events (version INTEGER PRIMARY KEY, rev INTEGER, body TEXT)',
);
const last = db.prepare('SELECT rev, version, body FROM sessions ORDER BY rev DESC LIMIT 1'),
  latestEvent = db.prepare('SELECT rev, version FROM events ORDER BY version DESC LIMIT 1'),
  save = db.prepare('INSERT OR REPLACE INTO sessions VALUES (?,?,?)'),
  log = db.prepare('INSERT INTO events VALUES(?,?,?)');
function current() {
  const row = last.get();
  const head = latestEvent.get();
  if (!row && !head) return null;
  const s = JSON.parse(row.body);
  if (
    s.rev !== row.rev ||
    s.version !== row.version ||
    head?.rev !== s.rev ||
    head?.version !== s.version ||
    s.log[0]?.seq !== s.version
  )
    throw Error('Incohérence de révision.');
  return s;
}
const denied = [403, { error: 'Profil sans affectation sur ce plan.' }];
const invalid = [400, { error: 'Requête non valide.' }];
const unavailable = [
  503,
  { error: 'Stockage indisponible. Actualiser et contrôler le journal avant de réessayer.' },
];
const allowed = (s, by) => !s || by === 'chef' || PEC.agents(s).includes(by);
function read(by, version) {
  const s = current();
  if (!allowed(s, by)) return denied;
  if (s && version === String(s.version)) return [200, { by, unchanged: true }];
  return [200, { by, state: s }];
}
function write(by, version, action) {
  const prev = current();
  // La révision peut avoir changé depuis la dernière lecture du client.
  if (!allowed(prev, by)) return denied;
  if (version !== (prev?.version || 0))
    return [
      409,
      { error: 'Version dépassée. Actualiser le plan et vérifier le journal avant de recommencer.' },
    ];
  let s;
  try {
    s = PEC.apply(prev, action, by);
  } catch (e) {
    // Les erreurs métier contrôlées restent lisibles. Ne jamais exposer une erreur système ou SQLite.
    const msg =
      e?.constructor === Error && e.message.length <= 300 ? e.message : 'Saisie incompatible avec la fiche.';
    return [422, { error: msg }];
  }
  if (s.version !== version + 1 || s.log[0]?.seq !== s.version || s.log[0]?.by !== by)
    throw Error('Journal incohérent.');
  save.run(s.rev, s.version, JSON.stringify(s));
  const event = { ...s.log[0] };
  if (action.kind === 'declare' && action.photo) event.photo = action.photo;
  log.run(s.version, s.rev, JSON.stringify(event));
  return [200, { state: s, by }];
}
function transact(by, version, action) {
  try {
    db.exec(action ? 'BEGIN IMMEDIATE' : 'BEGIN');
    const result = action ? write(by, version, action) : read(by, version);
    db.exec(result[0] === 200 ? 'COMMIT' : 'ROLLBACK');
    return result;
  } catch {
    // SQLite peut avoir déjà annulé la transaction en cas d'erreur d'écriture.
    try {
      db.exec('ROLLBACK');
    } catch {}
    return unavailable;
  }
}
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
const maxBody = 10_000_000;
async function handle(req, res) {
  const send = (status, body) => {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(body));
  };
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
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
      return fs
        .createReadStream(file)
        .on('error', () => {
          if (res.headersSent) res.destroy();
          else send(404, {});
        })
        .pipe(res);
    }
    res.setHeader('Cache-Control', 'private, no-store, max-age=0');
    res.setHeader('Vary', 'Authorization');
    if (u.pathname !== '/api/session') return send(404, {});
    const by = profile(req.headers.authorization);
    if (!by) return send(401, { error: 'Clé de profil refusée.' });
    if (req.method === 'GET') return send(...transact(by, u.searchParams.get('v')));
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'GET, POST');
      return send(405, {});
    }
    if (!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(req.headers['content-type'] || ''))
      return send(415, { error: 'Corps JSON UTF-8 attendu.' });
    const tooBig = () => {
      req.resume();
      return send(413, { error: 'Envoi supérieur à 10 Mo.' });
    };
    if (Number(req.headers['content-length']) > maxBody) return tooBig();
    const parts = [];
    let size = 0;
    for await (const part of req.iterator({ destroyOnReturn: false })) {
      size += part.length;
      if (size > maxBody) return tooBig();
      parts.push(part);
    }
    if (!req.complete) return send(...invalid);
    const data = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(parts)));
    if (
      !Number.isSafeInteger(data?.version) ||
      data.version < 0 ||
      !data.action ||
      typeof data.action !== 'object' ||
      Array.isArray(data.action) ||
      typeof data.action.kind !== 'string' ||
      !data.action.kind.trim()
    )
      return send(...invalid);
    return send(...transact(by, data.version, data.action));
  } catch {
    if (!res.headersSent && !res.destroyed) return send(...invalid);
    res.destroy();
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
