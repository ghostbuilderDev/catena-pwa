'use strict';
const $ = (id) => document.getElementById(id);
const esc = (v) =>
  String(v ?? '').replace(
    /[&<>"']/g,
    (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch],
  );
const clamp = (v, a, b) => Math.min(b, Math.max(a, Number(v)));
const rnd = (v) => Math.round(Number(v) * 100) / 100;
const height = () => Math.round(1000 / project.ratio);
const overlay = $('overlay'),
  viewport = $('viewport'),
  paper = $('paper');
const short = ['Feeder', 'Support', 'Volante', 'Encadrement', 'SELF', 'Ligne / rail'];
const LEGEND = [
  { id: 'feeder', label: 'Connexion ligne / rail / feeder' },
  { id: 'support', label: 'Connexion ligne / rail / support' },
  { id: 'volante', label: 'Connexion volante (CV)' },
  { id: 'encadrement', label: 'Connexion d’encadrement' },
  { id: 'self', label: 'Connexion ligne / rail / SELF' },
  { id: 'rail', label: 'Connexion ligne / rail' },
];
function indexNext() {
  const existing = new Set(project.points.map((p) => String(p.number)));
  for (let n = 1; n < 501; n++) if (!existing.has(String(n))) return String(n);
  return 'N';
}
function symbolSvg(type, size = 32) {
  const stroke = '#446ab0';
  const s = Number(size);
  if (type === 'encadrement')
    return `<polygon points="${-s * 0.5},${-s * 0.45} ${s * 0.54},0 ${-s * 0.5},${s * 0.45}" fill="#3278c8" stroke="#a1a9af" stroke-width="${Math.max(2, s * 0.11)}" stroke-linejoin="round"/>`;
  if (type === 'volante')
    return `<path d="M ${-s * 0.42} ${s * 0.3} C ${-s * 0.42} ${-s * 0.48}, ${s * 0.42} ${-s * 0.48}, ${s * 0.42} ${s * 0.3}" fill="none" stroke="#244e92" stroke-width="${s * 0.22}" stroke-linecap="butt"/><path d="M ${-s * 0.4} ${s * 0.3} C ${-s * 0.4} ${-s * 0.42}, ${s * 0.4} ${-s * 0.42}, ${s * 0.4} ${s * 0.3}" fill="none" stroke="#4b83d9" stroke-width="${s * 0.11}"/>`;
  if (type === 'feeder') {
    let pts = [];
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - Math.PI / 2,
        r = i % 2 ? s * 0.21 : s * 0.46;
      pts.push(`${Math.cos(a) * r},${Math.sin(a) * r}`);
    }
    return `<polygon points="${pts.join(' ')}" fill="#ffd64b" stroke="#638acb" stroke-width="${s * 0.09}" stroke-linejoin="round"/>`;
  }
  if (type === 'support')
    return `<circle cx="0" cy="0" r="${s * 0.4}" fill="#fff" stroke="${stroke}" stroke-width="${s * 0.12}"/><path d="M ${-s * 0.23} ${-s * 0.23} L ${s * 0.23} ${s * 0.23} M ${s * 0.23} ${-s * 0.23} L ${-s * 0.23} ${s * 0.23}" stroke="${stroke}" stroke-width="${s * 0.12}" stroke-linecap="round"/>`;
  if (type === 'self')
    return `<rect x="${-s * 0.39}" y="${-s * 0.39}" width="${s * 0.78}" height="${s * 0.78}" fill="#fff" stroke="${stroke}" stroke-width="${s * 0.11}"/><path d="M ${-s * 0.22} ${-s * 0.22} L ${s * 0.22} ${s * 0.22} M ${s * 0.22} ${-s * 0.22} L ${-s * 0.22} ${s * 0.22}" stroke="${stroke}" stroke-width="${s * 0.13}" stroke-linecap="round"/>`;
  return `<path d="M ${-s * 0.33} ${-s * 0.33} L ${s * 0.33} ${s * 0.33} M ${s * 0.33} ${-s * 0.33} L ${-s * 0.33} ${s * 0.33}" stroke="${stroke}" stroke-width="${s * 0.16}" stroke-linecap="round"/>`;
}
function iconFor(type) {
  return `<svg viewBox="-30 -30 60 60" aria-hidden="true">${symbolSvg(type, 48)}</svg>`;
}
function drawSvg(includeSelection = true) {
  const H = height();
  let all = marksSvg();
  for (const p of project.points) {
    const active = includeSelection && p.id === selected;
    const x = clamp(+p.x || 0, 0, 100) * 10,
      y = (clamp(+p.y || 0, 0, 100) * H) / 100,
      lx = clamp(+p.lx || 0, 0, 100) * 10,
      ly = (clamp(+p.ly || 0, 0, 100) * H) / 100;
    const s = clamp(Number(p.size) || 1, 0.55, 2.25) * 36;
    let volante = '';
    if (p.type === 'volante') {
      const ax = clamp(+p.ax || 0, 0, 100) * 10,
        ay = (clamp(+p.ay || 0, 0, 100) * H) / 100,
        bx = clamp(+p.bx || 0, 0, 100) * 10,
        by = (clamp(+p.by || 0, 0, 100) * H) / 100;
      const cy = Math.min(ay, by) - clamp(s * 0.55, 16, 50);
      volante =
        `<path data-id="${esc(p.id)}" data-part="arc" d="M ${ax} ${ay} C ${ax} ${cy}, ${bx} ${cy}, ${bx} ${by}" stroke="#355cb0" stroke-width="${active ? 7 : 4}" fill="none" opacity=".93" style="cursor:grab"/>` +
        `<g data-id="${esc(p.id)}" data-part="a" style="cursor:grab"><circle cx="${ax}" cy="${ay}" r="${active ? 14 : 10}" fill="#2c67c0" opacity=".18"/><circle cx="${ax}" cy="${ay}" r="${active ? 7.5 : 6}" fill="#2c67c0" stroke="white" stroke-width="2"/></g>` +
        `<g data-id="${esc(p.id)}" data-part="b" style="cursor:grab"><circle cx="${bx}" cy="${by}" r="${active ? 14 : 10}" fill="#2c67c0" opacity=".18"/><circle cx="${bx}" cy="${by}" r="${active ? 7.5 : 6}" fill="#2c67c0" stroke="white" stroke-width="2"/></g>`;
    } else {
      volante = `<g data-id="${esc(p.id)}" data-part="symbol" style="cursor:grab" transform="translate(${x} ${y})"><circle r="${s * 0.62}" fill="transparent" stroke="${active ? '#8ab8ff' : 'none'}" stroke-width="2" />${symbolSvg(p.type, s)}</g>`;
    }
    all += `<g data-marker="${esc(p.id)}" opacity="${includeSelection && mode === 1 && who !== 'chef' && who !== p.agent ? 0.44 : 1}">${includeSelection ? halo(p, x, y, active) : ''}${volante}<path d="M ${lx} ${ly} L ${x} ${y}" stroke="${active ? '#1f6ce0' : '#466b9c'}" stroke-width="${active ? 4 : 2.2}" stroke-dasharray="${active ? '8 5' : 'none'}" fill="none" class="${active ? 'selected-glow' : ''}" pointer-events="none"/>
    <g data-id="${esc(p.id)}" data-part="label" class="label" transform="translate(${lx} ${ly})" style="cursor:grab"><rect x="${-Math.max(23, p.number.length * 6 + 5)}" y="-22" width="${Math.max(46, p.number.length * 12 + 10)}" height="44" rx="2" fill="${active ? '#ffdf55' : '#fff577'}" stroke="${active ? '#355aa1' : '#a48b00'}" stroke-width="${active ? 3 : 1.4}"/><text text-anchor="middle" y="7" font-size="21" font-family="Arial,sans-serif" font-weight="800" fill="#141414">${esc(p.number)}</text></g></g>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 ${H}" width="1000" height="${H}">${all}</svg>`;
}
function renderSvg() {
  overlay.setAttribute('viewBox', `0 0 1000 ${height()}`);
  const src = drawSvg(true);
  overlay.innerHTML = src.slice(src.indexOf('>') + 1, src.lastIndexOf('</svg>'));
}
function coords(evt) {
  const rect = paper.getBoundingClientRect();
  return {
    x: clamp(((evt.clientX - rect.left) / rect.width) * 100, 1, 99),
    y: clamp(((evt.clientY - rect.top) / rect.height) * 100, 1, 99),
  };
}
function movePart(p, part, v) {
  if (part === 'symbol') {
    if (p.type === 'volante') return;
    p.x = rnd(v.x);
    p.y = rnd(v.y);
  } else if (part === 'label') {
    p.lx = rnd(v.x);
    p.ly = rnd(v.y);
  } else if (part === 'a' || part === 'b') {
    p[part + 'x'] = rnd(v.x);
    p[part + 'y'] = rnd(v.y);
    p.x = rnd((p.ax + p.bx) / 2);
    p.y = rnd((p.ay + p.by) / 2);
  } else if (part === 'arc') {
    const dx = v.x - p.x,
      dy = v.y - p.y;
    p.ax = rnd(clamp(p.ax + dx, 1, 99));
    p.ay = rnd(clamp(p.ay + dy, 1, 99));
    p.bx = rnd(clamp(p.bx + dx, 1, 99));
    p.by = rnd(clamp(p.by + dy, 1, 99));
    p.x = rnd((p.ax + p.bx) / 2);
    p.y = rnd((p.ay + p.by) / 2);
  }
}

function halo(p, x, y, active) {
  const reviewed = mode === 1 && PEC.record(session, p)?.reviewed;
  return active || reviewed
    ? `<circle cx="${x}" cy="${y}" r="32" fill="${reviewed ? '#9273ed' : '#00b9ad'}" fill-opacity=".12" stroke="${reviewed ? '#7256b9' : '#00a399'}" stroke-width="2.5" stroke-dasharray="6 4" pointer-events="none"/>`
    : '';
}
function marksSvg() {
  return (
    project.marks
      .map((m) =>
        m.kind === 'line'
          ? `<path d="M${m.x * 10} ${(m.y * height()) / 100} L${m.x2 * 10} ${(m.y2 * height()) / 100}" stroke="#233f59" stroke-width="3"/>`
          : `<text x="${m.x * 10}" y="${(m.y * height()) / 100}" font-family="Arial" font-size="18" font-weight="bold" fill="#233f59">${esc(m.text)}</text>`,
      )
      .join('') +
    (start ? `<circle cx="${start.x * 10}" cy="${(start.y * height()) / 100}" r="6" fill="#00a393"/>` : '')
  );
}
function demoImage() {
  const repeat = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
  return (
    'data:image/svg+xml;charset=utf-8,' +
    encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="960" viewBox="0 0 1000 600">
 <defs><pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#e1e9ee"/></pattern><pattern id="hatch" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V10" stroke="#bbebe5" stroke-width="3"/></pattern></defs>
 <rect width="100%" height="100%" fill="white"/><rect x="20" y="20" width="960" height="560" fill="url(#grid)" stroke="#b0c2cf"/>
 <g font-family="Arial" fill="#28445c" font-size="16"><path d="M20 86H980M20 520H980" stroke="#b0c2cf"/>
 <text x="44" y="60" font-size="23" font-weight="bold">FAISCEAU NORD</text><text x="955" y="59" text-anchor="end" font-weight="bold" letter-spacing="2">SCHÉMA FICTIF   /   01</text>
 <rect x="375" y="172" width="250" height="272" fill="url(#hatch)" stroke="#45aa9e" stroke-width="2" stroke-dasharray="7 5"/>
 <rect x="411" y="158" width="178" height="28" fill="#e1f7f4"/><text x="500" y="178" text-anchor="middle" fill="#127a71" font-weight="bold">ZONE D’EXERCICE</text>
 ${repeat(7, (i) => `<g transform="translate(${140 + 120 * i} 0)"><path d="M0 135V472" stroke="#94aabb" stroke-width="1.5" stroke-dasharray="5 6"/><path d="M-7 140H7M-7 470H7" stroke="#516c82" stroke-width="3"/><text y="123" text-anchor="middle">S0${i + 1}</text></g>`)}
 <g stroke="#385473" stroke-width="3.3" fill="none"><path d="M118 240H941M118 372H941M254 240H300L430 372H502M582 372L715 240"/><path d="M118 305H196L260 240M744 372L816 444H942" stroke="#849bb0"/></g>
 ${repeat(2, (j) => `<g transform="translate(0 ${240 + j * 132})"><rect x="42" y="-16" width="54" height="32" rx="4" fill="#28445c"/><text x="69" y="6" text-anchor="middle" fill="white" font-weight="bold">V${j + 1}</text>${repeat(7, (i) => `<circle cx="${140 + i * 120}" r="5" stroke="#365771" stroke-width="2" fill="white"/>`)}<path d="M491 -9l-8 18m23 -18-8 18" stroke="#264257" stroke-width="3"/></g>`)}
 <text x="48" y="562" font-weight="bold">← OUEST</text><text x="500" y="562" text-anchor="middle" letter-spacing="2">HORS ÉCHELLE · EXERCICE</text><text x="948" y="562" text-anchor="end" font-weight="bold">EST →</text></g></svg>`)
  );
}
function draw() {
  const img = $('background');
  img.hidden = project.bg === 'blank';
  const url = project.bg === 'demo' ? demoImage() : project.bg;
  if (!img.hidden && img.getAttribute('src') !== url) img.src = url;
  paper.style.aspectRatio = String(project.ratio);
  renderSvg();
  fit();
}
function fit() {
  const w = Math.min(viewport.clientWidth - 26, (viewport.clientHeight - 26) * project.ratio);
  paper.style.width = Math.max(50, w * zoom) + 'px';
  $('percent').textContent = Math.round(zoom * 100) + ' %';
}
function scale(z, x, y) {
  const r = paper.getBoundingClientRect(),
    v = viewport.getBoundingClientRect();
  x ??= v.left + v.width / 2;
  y ??= v.top + v.height / 2;
  zoom = clamp(z, 0.65, 6);
  fit();
  const n = paper.getBoundingClientRect();
  viewport.scrollBy(
    n.left + ((x - r.left) * n.width) / r.width - x,
    n.top + ((y - r.top) * n.height) / r.height - y,
  );
}
function focusPoint(q) {
  selected = q.id;
  render();
  const x = paper.offsetLeft + (paper.clientWidth * q.x) / 100 - viewport.clientWidth / 2,
    y = paper.offsetTop + (paper.clientHeight * q.y) / 100 - viewport.clientHeight / 2;
  viewport.scrollTo(x, y);
}
let drag = null,
  start = null,
  pinch = null;
overlay.onpointerdown = (e) => {
  if (e.button !== 0 || !e.isPrimary || pinch) return;
  const g = e.target.closest('[data-part]'),
    v = coords(e);
  if (addType && mode === 0) {
    if (addType === 'line' && !start) {
      start = v;
      renderSvg();
      hint();
      return;
    }
    if (addType === 'text' || addType === 'line') {
      const t = addType === 'text' ? prompt('Texte à ajouter')?.trim() : '';
      if (addType === 'text' && !t) return;
      change(() =>
        project.marks.push(
          start ? { kind: 'line', ...start, x2: v.x, y2: v.y } : { kind: 'text', ...v, text: t.slice(0, 64) },
        ),
      );
      return;
    }
    const p = {
      id: 'p-' + crypto.randomUUID(),
      type: addType,
      number: indexNext(),
      x: rnd(v.x),
      y: rnd(v.y),
      lx: clamp(v.x + 5, 4, 96),
      ly: clamp(v.y - 12, 5, 95),
      size: 1,
      note: '',
      location: '',
      agent: '',
      pose: project.points.length + 1,
      retrait: project.points.length + 1,
    };
    if (addType === 'volante') curve(p);
    change(() => {
      project.points.push(p);
      selected = p.id;
    });
    return;
  }
  const q = project.points.find((p) => p.id === g?.dataset.id);
  overlay.setPointerCapture(e.pointerId);
  drag = {
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    v,
    q,
    orig: q && { ...q },
    part: g?.dataset.part,
    sl: viewport.scrollLeft,
    st: viewport.scrollTop,
  };
  if (q) {
    selected = q.id;
    renderSvg();
    panel();
    sequence();
  }
};
function curve(p) {
  Object.assign(p, { ax: clamp(p.x - 5, 1, 99), ay: p.y, bx: clamp(p.x + 5, 1, 99), by: p.y });
}
overlay.onpointermove = (e) => {
  const d = drag;
  if (!d || d.id !== e.pointerId || pinch) return;
  let dx = e.clientX - d.x,
    dy = e.clientY - d.y;
  if (!d.moved && Math.hypot(dx, dy) < 3) return;
  d.moved = true;
  if (mode !== 0 || !d.q) {
    viewport.scrollTo(d.sl - dx, d.st - dy);
    return;
  }
  const c = coords(e),
    key = { a: 'a', b: 'b', label: 'l' }[d.part] || '';
  Object.assign(d.q, d.orig);
  movePart(d.q, d.part, {
    x: clamp(d.orig[key + 'x'] + c.x - d.v.x, 1, 99),
    y: clamp(d.orig[key + 'y'] + c.y - d.v.y, 1, 99),
  });
  renderSvg();
};
function cancelDrag() {
  if (drag?.q) Object.assign(drag.q, drag.orig);
  drag = null;
  renderSvg();
}
overlay.onpointercancel = cancelDrag;
overlay.onpointerup = (e) => {
  const d = drag;
  if (!d || d.id !== e.pointerId) return;
  drag = null;
  if (d.moved && d.q && mode === 0) {
    const after = { ...d.q };
    Object.assign(d.q, d.orig);
    change(() => Object.assign(d.q, after));
  } else if (!d.moved && !d.q) {
    selected = null;
    render();
  } else if (!d.moved && d.q && innerWidth < 800)
    $('inspector').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
};
viewport.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    scale(zoom * (e.deltaY > 0 ? 0.88 : 1.13), e.clientX, e.clientY);
  },
  { passive: false },
);
const dist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
viewport.ontouchstart = (e) => {
  if (e.touches.length === 2) {
    cancelDrag();
    pinch = { d: dist(e.touches), zoom };
  }
};
viewport.addEventListener(
  'touchmove',
  (e) => {
    const t = e.touches;
    if (pinch && t.length === 2) {
      e.preventDefault();
      scale(
        (pinch.zoom * dist(t)) / pinch.d,
        (t[0].clientX + t[1].clientX) / 2,
        (t[0].clientY + t[1].clientY) / 2,
      );
    }
  },
  { passive: false },
);
viewport.ontouchend = viewport.ontouchcancel = () => (pinch = null);
