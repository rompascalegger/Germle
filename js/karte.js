/* ==========================================================================
   Germle – Mikrobenkarten
   Aufbau, Federneigung, Holo-Schichten und Kartenzeremonie aus der
   Shroomle-/Cardle-Engine übernommen und an Mikroben angepasst.
   Jede Karte gibt es in sechs Ausführungen: Normal, Reverse Holo,
   Color Rare, Holo, Secret Rare, Ghost Rare (siehe Germle.EDITIONS).
   ========================================================================== */
'use strict';

const Cards = (() => {
  const D = GERMLE_DATA;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const NR = Object.fromEntries(D.MICROBES.map((m, i) => [m.id, i + 1]));

  /* Koloniefarbe: reine Deko, aus der Art geseedet (verrät keine Gilde) */
  const PALETTE = ['#7be3a0', '#ffd166', '#ff8fa3', '#6ad0ff', '#c9a26b', '#b88bff',
    '#5ff2e0', '#ff9f45', '#9fe6c1', '#e8c37a', '#ff6b8a', '#8ed1fc'];
  const seedOf = id => { let h = 7; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  const colorOf = m => PALETTE[seedOf(m.id) % PALETTE.length];

  /* Kartengröße nach Seltenheit (wie in Shroomle: größer = seltener) */
  const SIZE = [null, 150, 160, 172, 186, 202];

  const KINGDOM = {
    B: { color: '#5ff2a0', svg: '<rect x="4" y="9" width="16" height="7" rx="3.5" fill="currentColor"/><path d="M20 12.5c2 0 2 -3 4 -3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>' },
    A: { color: '#ffb347', svg: '<path d="M12 4c3 0 4 2 6 3s2 4 1 6 0 4-2 5-4 2-6 1-5-1-6-3-1-4 0-6 1-4 3-5 2-1 4-1Z" fill="currentColor"/>' },
    P: { color: '#e09bff', svg: '<path d="M3 12c0-5 4-8 9-8s9 3 9 8Z" fill="currentColor"/><rect x="9.5" y="12" width="5" height="8" rx="2" fill="currentColor"/>' },
    V: { color: '#5ff2e0', svg: '<path d="M12 5l6 3.5v7L12 19l-6-3.5v-7Z" fill="currentColor"/><path d="M12 5V2M18 8.5l2.6-1.5M18 15.5l2.6 1.5M12 19v3M6 15.5l-2.6 1.5M6 8.5L3.4 7" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>' },
  };
  const kingdomIcon = code => `<svg viewBox="0 0 24 24" aria-hidden="true">${KINGDOM[code].svg}</svg>`;

  const ed = key => Germle.EDITION[key] || Germle.EDITION.normal;
  const oneIn = p => (typeof T === 'function' ? T('oneIn', Math.round(1 / p).toLocaleString(I18N.get() === 'de' ? 'de-CH' : 'en-GB')) : '1/' + Math.round(1 / p));

  /* ---------- Kartenbild: Mikroskop-Ansicht, einmal gezeichnet und als Bild gecacht ---------- */
  const artCache = new Map();
  function artUrl(m) {
    if (!artCache.has(m.id)) {
      const c = document.createElement('canvas');
      Micro.draw(c, m, colorOf(m), { px: 360, transparent: true });
      artCache.set(m.id, c.toDataURL('image/png'));
    }
    return artCache.get(m.id);
  }

  /* ---------- Karte ---------- */
  function cardHTML(m, entry = { n: 1, aus: { normal: 1 } }, opts = {}) {
    const aus = opts.aus || Germle.bestEdition(entry);
    const rar = D.RARITY[m.rarity];
    const k = KINGDOM[m.typeCode];
    const gc = D.GROUP_COLORS[m.deGuildGroup];
    const size = opts.size ?? SIZE[m.rarity];
    const pips = Germle.EDITIONS.slice(1).map(e => `<i class="${entry.aus && entry.aus[e.key] ? 'hat ' : ''}p-${e.key}"></i>`).join('');
    return `<div class="karte sel-${m.rarity} holo-${aus}${opts.locked ? ' gesperrt' : ''}${opts.facedown ? ' gedreht' : ''}" style="--b:${size}px;--selc:${rar.color};--kc2:${k.color};--gc:${gc}" data-id="${m.id}">
<div class="k-dreh"><div class="k-flip">
<div class="k-vorne">
 <div class="k-rahmen"></div>
 <div class="k-panel">
  <div class="k-kopf"><span class="k-name">${esc(m.de)}</span><span class="k-sel" data-tip="${esc(V(rar.name))}">${'<i></i>'.repeat(m.rarity)}</span></div>
  <div class="k-bild"><div class="k-rh"></div><div class="k-bild-inhalt"><img class="k-img" src="${artUrl(m)}" alt="" draggable="false" decoding="async"></div><div class="k-holo"></div>
   ${aus !== 'normal' ? `<div class="k-marke" data-tip="${esc(ed(aus).name)}">${ed(aus).short}</div>` : ''}
   <div class="k-typ" data-tip="${esc(m.type)}" style="--tc:${k.color}">${kingdomIcon(m.typeCode)}</div>
   <div class="k-gruppe" data-tip="${esc(m.guild)}"><i></i>${esc(m.guildGroup)}</div>
  </div>
  <div class="k-latein">${esc(m.name)}</div>
  <div class="k-zeile"><span>${esc(m.guild)}</span><span>${esc(m.substrate)}</span></div>
  <p class="k-trivia">${esc(m.fact)}</p>
  <div class="k-fuss"><span>#${String(NR[m.id]).padStart(3, '0')} · ${esc(V(rar.name))}</span><span class="k-pips">${pips}</span></div>
 </div>
 <div class="k-secret"></div>
 <div class="k-glanz"></div>
 ${opts.locked ? `<div class="k-schloss"><b>🔒</b><span>${esc(ed(aus).name)}</span><small>${esc(T('cardNotFound'))}</small></div>` : ''}
</div>
<div class="k-hinten">${opts.noBack ? '' : backHTML()}</div>
</div></div></div>`;
  }

  /* Rückseite: Germle-Logo, eine Petrischale mit Kolonien */
  function backHTML() {
    const ring = Array.from({ length: 16 }, (_, i) => {
      const a = (i / 16) * Math.PI * 2 - Math.PI / 2, r = 50 + (i % 2) * 3;
      return `<circle cx="${(Math.cos(a) * r).toFixed(1)}" cy="${(Math.sin(a) * r).toFixed(1)}" r="${i % 2 ? 0.9 : 1.5}" fill="#c9fff0" opacity="${i % 2 ? 0.5 : 0.9}"/>`;
    }).join('');
    const kol = [[-14, -10, 7, '#5ff2a0'], [12, -4, 5, '#ff8fa3'], [-4, 13, 4, '#6ad0ff'], [16, 14, 3, '#ffd166'], [-20, 8, 2.6, '#b88bff'], [3, -20, 2.4, '#9fe6c1']]
      .map(([x, y, r, c]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x - r * .3}" cy="${y - r * .3}" r="${r * .35}" fill="#fff" opacity=".35"/>`).join('');
    const corner = t => `<path transform="${t}" d="M4,22 L4,4 L22,4 M9,14 Q9,9 14,9" fill="none" stroke="#5fd9b8" stroke-width="1.6" stroke-linecap="round"/><circle transform="${t}" cx="4" cy="4" r="2" fill="#91f2d8"/>`;
    return `<div class="rs-logo"><svg class="rs-logo-svg" viewBox="0 0 200 280" aria-hidden="true">
<defs>
 <radialGradient id="gAgar" cx=".42" cy=".38" r=".65"><stop offset="0" stop-color="#f6dc95"/><stop offset="1" stop-color="#b98436"/></radialGradient>
 <radialGradient id="gSchein" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#5ff2a0" stop-opacity=".35"/><stop offset="1" stop-color="#5ff2a0" stop-opacity="0"/></radialGradient>
 <linearGradient id="gTitel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9fff8"/><stop offset=".55" stop-color="#5ff2a0"/><stop offset="1" stop-color="#2aa67a"/></linearGradient>
</defs>
<rect x="9" y="9" width="182" height="262" rx="12" fill="none" stroke="#5fd9b8" stroke-width="1.2" opacity=".6"/>
<rect x="15" y="15" width="170" height="250" rx="9" fill="none" stroke="#5fd9b8" stroke-width=".6" opacity=".4"/>
${corner('translate(12,12)')}${corner('translate(188,12) scale(-1,1)')}${corner('translate(12,268) scale(1,-1)')}${corner('translate(188,268) scale(-1,-1)')}
<g transform="translate(100,116)">
 <circle r="72" fill="url(#gSchein)"/>
 <circle r="46" fill="#0e2a2c" stroke="#91f2d8" stroke-width="2.2" opacity=".95"/>
 <circle r="39" fill="url(#gAgar)"/>
 ${kol}
 <path d="M-30 -24 A40 40 0 0 1 -6 -38" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".35"/>
 ${ring}
</g>
<text x="100" y="206" text-anchor="middle" font-family="Sora, system-ui, sans-serif" font-weight="800" font-size="28" letter-spacing="2" fill="url(#gTitel)">GERMLE</text>
<path d="M58,218 L142,218" stroke="#5fd9b8" stroke-width=".8" opacity=".7"/>
<text x="100" y="234" text-anchor="middle" font-family="JetBrains Mono, monospace" font-weight="700" font-size="8" letter-spacing="3" fill="#9fe6c1">${esc(T('cardBackLine'))}</text>
</svg></div>`;
  }

  /* Noch nicht entdeckt: Fragezeichen, Rahmenfarbe und Größe verraten die Seltenheit */
  function emptyCardHTML(m, escaped = false) {
    const rar = D.RARITY[m.rarity];
    return `<div class="karte leer sel-${m.rarity}${escaped ? ' entkommen' : ''}" style="--b:${SIZE[m.rarity]}px;--selc:${rar.color}" data-id="${m.id}"><div class="k-dreh"><div class="k-flip"><div class="k-vorne"><div class="leer-innen">
      <em>${escaped ? '☣' : '?'}</em><b>#${String(NR[m.id]).padStart(3, '0')}</b><span>${esc(m.guild)}</span><small>${esc(V(rar.name))}</small></div></div></div></div></div>`;
  }

  function cardElement(m, entry, opts = {}) {
    const wrap = document.createElement('div');
    wrap.innerHTML = cardHTML(m, entry, opts);
    const el = wrap.firstElementChild;
    if (opts.interactive !== false) bindTilt(el, opts);
    if (opts.flippable) el.addEventListener('click', () => el.classList.toggle('gedreht'));
    return el;
  }

  /* Große Karte für Lupe und Zeremonie: immer ganz sichtbar */
  function bigSize(spaceTop = 110) {
    const desktop = innerWidth >= 900;
    return Math.round(Math.max(200, Math.min(desktop ? 460 : 320, (innerHeight - spaceTop) / 1.4, innerWidth * (desktop ? 0.4 : 0.78))));
  }

  /* ---------- Neigung mit Federung (Cardle) ---------- */
  const active = new Set();
  let looping = false;
  function tick() {
    for (const s of active) {
      const k = 0.14, d = 0.72;
      s.vx = (s.vx + (s.tx - s.x) * k) * d;
      s.vy = (s.vy + (s.ty - s.y) * k) * d;
      s.x += s.vx; s.y += s.vy;
      s.g += ((s.aim ? 1 : 0) - s.g) * 0.12;
      const st = s.el.style, max = s.max || 14;
      st.setProperty('--px', (s.x * 100).toFixed(2) + '%');
      st.setProperty('--py', (s.y * 100).toFixed(2) + '%');
      st.setProperty('--rx', ((0.5 - s.y) * 2 * max).toFixed(2) + 'deg');
      st.setProperty('--ry', ((s.x - 0.5) * 2 * max).toFixed(2) + 'deg');
      st.setProperty('--dx', (s.x - 0.5).toFixed(3));
      st.setProperty('--dy', (s.y - 0.5).toFixed(3));
      st.setProperty('--glanz', s.g.toFixed(3));
      if (!s.aim && Math.abs(s.vx) + Math.abs(s.vy) + Math.abs(s.x - 0.5) + Math.abs(s.y - 0.5) < 0.002 && s.g < 0.01) { active.delete(s); st.setProperty('--glanz', '0'); }
    }
    if (active.size) requestAnimationFrame(tick); else looping = false;
  }
  function run(s) { active.add(s); if (!looping) { looping = true; requestAnimationFrame(tick); } }
  function bindTilt(el, opts = {}) {
    const s = { el, x: 0.5, y: 0.5, vx: 0, vy: 0, tx: 0.5, ty: 0.5, g: 0, aim: false, max: opts.maxTilt };
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      s.tx = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
      s.ty = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
      s.aim = true; run(s);
    });
    const away = () => { s.tx = 0.5; s.ty = 0.5; s.aim = false; run(s); };
    el.addEventListener('pointerleave', away);
    el.addEventListener('pointercancel', away);
    return s;
  }

  /* ---------- Tooltip (Cardle) ---------- */
  function initTooltip() {
    const tip = document.createElement('div');
    tip.id = 'tooltip';
    document.body.appendChild(tip);
    let cur = null;
    document.addEventListener('pointermove', e => {
      const t = e.target.closest && e.target.closest('[data-tip]');
      if (t !== cur) { cur = t; if (t) { tip.textContent = t.dataset.tip; tip.classList.add('an'); } else tip.classList.remove('an'); }
      if (cur) {
        const w = tip.offsetWidth, h = tip.offsetHeight;
        let x = e.clientX + 14, y = e.clientY - h - 12;
        if (x + w > innerWidth - 8) x = innerWidth - w - 8;
        if (y < 8) y = e.clientY + 18;
        tip.style.transform = `translate(${x}px, ${y}px)`;
      }
    }, { passive: true });
    document.addEventListener('scroll', () => { cur = null; tip.classList.remove('an'); }, { passive: true, capture: true });
  }

  /* ---------- Glitzer-Textur (Cardle) ---------- */
  function initGlitter() {
    let dots = '', s = 7;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 90; i++) dots += `<circle cx="${(rnd() * 200).toFixed(1)}" cy="${(rnd() * 200).toFixed(1)}" r="${(0.4 + rnd() * 1.3).toFixed(2)}" fill="#fff" opacity="${(0.3 + rnd() * 0.7).toFixed(2)}"/>`;
    document.documentElement.style.setProperty('--glitzer', `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200">${dots}</svg>`)}")`);
  }

  /* ---------- Partikelwolke ---------- */
  function burst(x, y, { n = 26, colors = ['#9fe6c1', '#5ff2a0', '#fff'], spread = 120 } = {}) {
    for (let i = 0; i < n; i++) {
      const p = document.createElement('i');
      p.className = 'spore';
      const a = Math.random() * Math.PI * 2, d = spread * (0.3 + Math.random() * 0.7), sz = 3 + Math.random() * 5;
      Object.assign(p.style, { left: x + 'px', top: y + 'px', background: colors[i % colors.length], width: sz + 'px', height: sz + 'px' });
      document.body.append(p);
      p.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 },
        { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d - 40}px)) scale(.3)`, opacity: 0 }],
        { duration: 900 + Math.random() * 700, easing: 'cubic-bezier(.2,.8,.3,1)' }).onfinish = () => p.remove();
    }
  }

  /* ---------- Kartenzeremonie: Strahlen, Drehung von hinten nach vorne (Cardle-Pack-Öffnen) ---------- */
  const queue = [];
  let open = false;
  function ceremony(opts) { return new Promise(ok => { queue.push({ opts, ok }); next(); }); }
  function next() {
    if (open || !queue.length) return;
    open = true;
    const { opts, ok } = queue.shift();
    const { title, sub = '', html = '', card = null, color = '#9fe6c1', cls = '', rarity = 1, onOpen = null } = opts;
    const bg = document.createElement('div');
    bg.className = 'zer ' + cls;
    bg.style.setProperty('--zf', color);
    bg.innerHTML = `<div class="zer-strahlen"></div><div class="zer-box${card ? ' mit-karte' : ''}">${card ? '<div class="zer-karte"></div>' : ''}
      <div class="zer-info"><div class="zer-titel">${title}</div><div class="zer-unter">${sub}</div><div class="zer-text">${html}</div>
      <div class="zer-tipp">${esc(T('tapToContinue'))}</div></div></div>`;
    let cardEl = null;
    if (card) {
      // Breit: Karte neben dem Text, so hoch wie möglich. Schmal: Karte über dem Text, Platz für den Text lassen.
      const side = innerWidth >= 720;
      const size = side ? Math.round(Math.max(200, Math.min(440, (innerHeight - 60) / 1.4, innerWidth * 0.38))) : bigSize(330);
      cardEl = cardElement(card.m, card.entry, { facedown: true, maxTilt: 18, aus: card.aus, size });
      bg.querySelector('.zer-karte').append(cardEl);
    }
    document.body.append(bg);
    requestAnimationFrame(() => bg.classList.add('an'));
    let ready = false, closed = false;
    setTimeout(() => {
      if (cardEl) { cardEl.classList.remove('gedreht'); Sfx.card(rarity); if (card.aus && card.aus !== 'normal') setTimeout(() => Sfx.holo(card.aus), 450); }
      const r = (cardEl || bg.querySelector('.zer-box')).getBoundingClientRect();
      burst(r.left + r.width / 2, r.top + r.height / 2, { n: 20 + rarity * 10, spread: 160 + rarity * 30, colors: [color, '#fff', '#c9fff0'] });
      bg.classList.add('offen');
      if (onOpen) onOpen(bg);
    }, card ? 650 : 150);
    setTimeout(() => { ready = true; }, 900);
    const close = () => {
      if (!ready || closed) return;
      closed = true;
      document.removeEventListener('keydown', key);
      bg.classList.remove('an');
      setTimeout(() => { bg.remove(); open = false; ok(); next(); }, 320);
    };
    bg.addEventListener('click', e => { if (e.target.closest('.karte') || e.target.closest('button')) return; close(); });
    function key(e) { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); close(); } }
    document.addEventListener('keydown', key);
  }

  return { colorOf, cardHTML, emptyCardHTML, cardElement, bindTilt, bigSize, initTooltip, initGlitter, burst, ceremony, oneIn, SIZE, KINGDOM, kingdomIcon };
})();
