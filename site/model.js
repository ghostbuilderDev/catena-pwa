/* PEC – règles documentaires de l'exercice, partagées par le client et le serveur. */
'use strict';
const PEC = (() => {
  const types = ['feeder', 'support', 'volante', 'encadrement', 'self', 'rail'];
  const phases = {
    brief: 'Lecture du plan',
    pose: 'Déclarations de pose',
    work: 'Suivi des travaux',
    retrait: 'Déclarations de retrait',
    end: 'Bilan',
    closed: 'Exercice clos',
  };
  const team = ['chef', 'a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  const req = (pass, msg = 'Action indisponible pour ce profil ou cette phase.') => {
    if (!pass) throw Error(msg);
  };
  const str = (v, n = 120) => typeof v === 'string' && v.trim().length > 0 && v.length <= n;
  const pos = (v) => Number.isFinite(v) && v >= 0 && v <= 100;
  function check(p, ready = true) {
    req(
      p &&
        Array.isArray(p.points) &&
        p.points.length <= 250 &&
        Array.isArray(p.marks) &&
        p.marks.length <= 500,
      'Plan invalide ou trop volumineux.',
    );
    req(
      ['demo', 'blank'].includes(p.bg) ||
        (/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(p.bg) && p.bg.length < 9000000),
      'Fond absent ou non pris en charge.',
    );
    req(Number.isFinite(p.ratio) && p.ratio >= 0.25 && p.ratio <= 5, 'Format de plan incompatible.');
    req(
      str(p.title) && str(p.source) && p.actors && str(p.actors.chef, 48),
      'Renseigner le titre, le fond et le responsable.',
    );
    req(
      Object.keys(p.actors).every((k) => team.includes(k) && str(p.actors[k], 48)) &&
        new Set(Object.values(p.actors).map((s) => s.trim().toLowerCase())).size ===
          Object.keys(p.actors).length,
      'Chaque profil doit avoir un nom distinct.',
    );
    for (const k of ['line', 'limits', 'ref', 'regime', 'channel'])
      req(
        typeof p[k] === 'string' && p[k].length <= 120 && (!ready || str(p[k])),
        'Compléter les informations du dossier et le canal du briefing.',
      );
    if (ready) req(p.points.length, 'Ajouter au moins un repère.');
    for (const m of p.marks)
      req(
        [m.x, m.y].every(pos) &&
          (m.kind === 'text' ? str(m.text, 64) : m.kind === 'line' && pos(m.x2) && pos(m.y2)),
        'Tracé incorrect.',
      );
    let nums = new Set(),
      ids = new Set();
    for (const q of p.points) {
      req(
        str(q.id, 80) &&
          /^[A-Za-z0-9-]+$/.test(q.id) &&
          !ids.has(q.id) &&
          types.includes(q.type) &&
          str(q.number, 12) &&
          !nums.has(q.number.trim().toUpperCase()),
        'Repère invalide ou numéro en double.',
      );
      for (const field of ['track', 'support', 'pk', 'signal'])
        req(
          q[field] === undefined || (typeof q[field] === 'string' && q[field].length <= 60),
          'Champ de localisation invalide.',
        );
      ids.add(q.id);
      nums.add(q.number.trim().toUpperCase());
      req(
        [q.x, q.y, q.lx, q.ly].every(pos) &&
          Number.isFinite(q.size) &&
          q.size >= 0.55 &&
          q.size <= 2.25 &&
          (q.type !== 'volante' || [q.ax, q.ay, q.bx, q.by].every(pos)),
        'Position incorrecte.',
      );
      req(
        typeof q.note === 'string' &&
          q.note.length <= 180 &&
          typeof q.location === 'string' &&
          q.location.length <= 80 &&
          typeof q.agent === 'string' &&
          (!q.agent || (team.slice(1).includes(q.agent) && p.actors[q.agent])),
        'Fiche incorrecte.',
      );
      for (const k of ['pose', 'retrait'])
        req(Number.isInteger(q[k]) && q[k] > 0 && q[k] <= 999, 'Rang attendu entre 1 et 999.');
      if (ready)
        req(q.agent && str(q.location, 80), 'Compléter le lieu et l’agent du repère ' + q.number + '.');
    }
    return true;
  }
  const agents = (s) => [...new Set(s.plan.points.map((x) => x.agent))];
  const record = (s, q, phase = s.phase) => s.records[phase + '-' + q.id];
  const dispatchTypes = {
    AP: { label: 'Autorisation de pose', start: 1 },
    CP: { label: 'Confirmation de pose', start: 21 },
    AD: { label: 'Autorisation de dépose', start: 41 },
    CD: { label: 'Confirmation de dépose', start: 61 },
  };
  const codeFor = (s, confirm) => (confirm ? 'C' : 'A') + (s.phase === 'pose' ? 'P' : 'D');
  const ticket = (s, q, confirm = false) =>
    s.dispatches?.find(
      (d) => !d.void && d.code === codeFor(s, confirm) && d.agent === q.agent && d.rank === q[s.phase],
    );
  const pending = (s) =>
    ['pose', 'retrait'].includes(s.phase)
      ? s.plan.points.filter((q) => !record(s, q)?.reviewed || (s.dispatches && !ticket(s, q, true)?.closed))
      : [];
  const rank = (s) => Math.min(...pending(s).map((q) => q[s.phase]));
  const eligible = (s, q) =>
    ['pose', 'retrait'].includes(s.phase) &&
    q[s.phase] === rank(s) &&
    !record(s, q)?.reviewed &&
    (!s.dispatches || !!ticket(s, q)?.closed);
  function batches(s) {
    if (!s.dispatches || !['pose', 'retrait'].includes(s.phase)) return [];
    const n = rank(s);
    return agents(s).flatMap((agent) => {
      const points = s.plan.points.filter((q) => q.agent === agent && q[s.phase] === n);
      if (!points.length) return [];
      const q = points[0],
        first = ticket(s, q),
        confirm = !!first?.closed;
      const d = ticket(s, q, confirm);
      if (d?.closed) return [];
      return [
        {
          agent,
          rank: n,
          points,
          code: codeFor(s, confirm),
          from: confirm ? agent : 'chef',
          to: confirm ? 'chef' : agent,
          waiting: confirm && !points.every((p) => record(s, p)?.reviewed),
          d,
        },
      ];
    });
  }
  function suggest(s, code) {
    const start = dispatchTypes[code].start;
    for (let i = start; i < start + 20; i++)
      if (!s.dispatches.some((d) => d.given === String(i))) return String(i);
    return '';
  }
  function dispatch(s, a, by, event) {
    const seq = s.version + 1,
      time = event.time;
    const batch = batches(s).find((b) => b.agent === a.agent && b.code === a.code && b.rank === a.rank);
    req(batch && !batch.waiting, 'Échange indisponible pour ce groupe.');
    const { agent, rank, points, code, from, to, d } = batch;
    const valid = (v) => typeof v === 'string' && /^[1-9][0-9]{0,5}$/.test(v);
    Object.assign(event, {
      code,
      rank,
      agent,
      number: points.map((p) => p.number).join(' · '),
      to: by === from ? to : from,
      dispatch: d?.seq ?? seq,
    });
    if (a.kind === 'sendDispatch') {
      req(!d && by === from && str(a.text, 500), 'Émetteur, texte ou état incorrect.');
      req(
        valid(a.given) && !s.dispatches.some((x) => x.given === a.given),
        'N° donné attendu de 1 à 999999, unique dans cette révision.',
      );
      req(!a.arf || str(a.arf, 60), 'Référence ARF invalide.');
      event.given = a.given;
      event.arf = a.arf || '';
      s.dispatches.push({
        seq,
        code,
        agent,
        rank,
        from,
        to,
        ids: points.map((q) => q.id),
        given: a.given,
        time,
        text: event.text,
        arf: event.arf,
      });
      return;
    }
    req(d && d.seq === a.seq && (by === from || by === to), 'Dépêche indisponible.');
    event.given = d.given;
    if (a.kind === 'dispute') {
      req(str(a.text, 500), 'Motif obligatoire.');
      d.void = { time, by, seq, text: event.text };
      s.alert = { ...event, seq };
    } else if (a.kind === 'receiveDispatch') {
      req(by === to && !d.receipt && str(a.text, 500), 'Retour attendu du destinataire.');
      req(a.echo === d.given, 'N° donné différent. Vérifier la saisie ou signaler un écart.');
      req(
        valid(a.received) && !s.dispatches.some((x) => x.to === by && x.receipt?.received === a.received),
        'N° reçu attendu de 1 à 999999, distinct pour ce profil.',
      );
      event.received = a.received;
      d.receipt = { by, seq, time, received: a.received, text: event.text };
    } else {
      req(a.kind === 'closeDispatch' && by === from && d.receipt && a.checked === true);
      req(a.echo === d.receipt.received, 'N° reçu différent. Vérifier la saisie ou signaler un écart.');
      event.received = a.echo;
      d.closed = { by, time, seq };
    }
  }
  function apply(old, a, by, time = new Date().toISOString()) {
    const chief = by === 'chef',
      kind = a.kind;
    let s = old ? structuredClone(old) : null;
    if (kind === 'publish') {
      req(chief && (!s || s.phase === 'closed'), 'Un exercice est encore ouvert.');
      check(a.plan);
      req(str(a.text, 500), 'Référence de revue requise.');
      s = {
        rev: (s?.rev || 0) + 1,
        version: old?.version || 0,
        plan: structuredClone(a.plan),
        phase: 'brief',
        read: [],
        records: {},
        dispatches: [],
        alert: null,
        queue: [],
        log: [],
      };
    } else req(s && (chief || agents(s).includes(by)), 'Profil non affecté.');
    const q = s.plan.points.find((x) => x.id === a.id),
      phase = s.phase;
    const event = {
      by,
      kind,
      time,
      phase,
      number: q?.number || '',
      text: typeof a.text === 'string' ? a.text.trim().slice(0, 500) : '',
    };
    const reason = () => req(str(a.text, 500), 'Préciser la référence ou le motif.');
    req(!a.id || q, 'Repère inconnu.');
    if (kind === 'alert') {
      reason();
      req(phase !== 'closed');
      const incident = { ...event, seq: s.version + 1 };
      if (s.alert) (s.queue ??= []).push(incident);
      else s.alert = incident;
    } else if (kind === 'resolve') {
      req(chief && s.alert && phase !== 'closed');
      reason();
      event.incident = s.alert.seq;
      s.alert = s.queue?.shift() || null;
      s.read = [];
    } else if (kind === 'message') {
      req(phase !== 'closed');
      reason();
      req(a.to !== by && (a.to === 'chef' || agents(s).includes(a.to)));
      event.to = a.to;
    } else if (kind === 'ack') {
      const e = s.log.find((x) => x.seq === a.seq);
      req(
        phase !== 'closed' &&
          e &&
          e.kind === 'message' &&
          e.to === by &&
          !s.log.some((x) => x.reply === a.seq),
      );
      reason();
      event.reply = a.seq;
      event.to = e.by;
      event.number = e.number;
    } else if (kind === 'confirm') {
      const reply = s.log.find((x) => x.seq === a.seq);
      req(
        phase !== 'closed' &&
          reply?.kind === 'ack' &&
          reply.to === by &&
          !s.log.some((x) => x.confirmed === reply.reply),
      );
      event.confirmed = reply.reply;
      event.number = reply.number;
      event.to = reply.by;
    } else if (kind === 'cancel') {
      req(chief && phase !== 'closed');
      reason();
      s.phase = 'closed';
    } else {
      req(!s.alert, 'Exercice suspendu pour écart.');
      if (kind === 'read') {
        req(!chief && phase !== 'closed' && !s.read.includes(by));
        s.read.push(by);
      } else if (kind !== 'publish') {
        req(
          agents(s).every((k) => s.read.includes(k)),
          'Lectures du plan manquantes.',
        );
        if (['sendDispatch', 'receiveDispatch', 'closeDispatch', 'dispute'].includes(kind)) {
          dispatch(s, a, by, event);
        } else if (kind === 'next') {
          req(chief && phase !== 'closed' && !pending(s).length, 'Fiches ou dépêches en attente.');
          req(
            !s.log.some((e) => e.kind === 'message' && !s.log.some((r) => r.confirmed === e.seq)),
            'Il reste des échanges non confirmés.',
          );
          reason();
          s.phase = Object.keys(phases)[Object.keys(phases).indexOf(phase) + 1];
          event.toPhase = s.phase;
        } else {
          req(q && eligible(s, q), 'Repère hors du groupe en cours.');
          let r = record(s, q);
          if (kind === 'declare') {
            req(q.agent === by && !r);
            reason();
            req(
              typeof a.photo === 'string' &&
                a.photo.length < 125000 &&
                /^data:image\/jpeg;base64,\/[9]j\/[a-zA-Z0-9+/=]+$/.test(a.photo),
              'Photo JPEG requise (taille limitée).',
            );
            if (s.dispatches && phase === 'pose') {
              req(str(a.vat, 120), 'Observation de VAT fictive requise.');
              event.vat = a.vat.trim();
            }
            s.records[phase + '-' + q.id] = {
              by,
              time,
              vat: event.vat,
              photo: a.photo,
              text: event.text,
              reviewed: false,
            };
          } else {
            req(chief && r && r.by !== by && ['review', 'reject'].includes(kind));
            reason();
            if (kind === 'review') {
              r.reviewed = true;
              r.review = event.text;
            } else {
              delete s.records[phase + '-' + q.id];
              s.alert = { ...event, seq: s.version + 1 };
            }
          }
        }
      }
    }
    s.version++;
    event.seq = s.version;
    s.log.unshift(event);
    return s;
  }
  return {
    types,
    phases,
    team,
    check,
    agents,
    record,
    pending,
    rank,
    eligible,
    ticket,
    batches,
    suggest,
    dispatchTypes,
    apply,
  };
})();
if (typeof module !== 'undefined') module.exports = PEC;
