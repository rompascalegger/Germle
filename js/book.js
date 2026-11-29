/* ==========================================================================
   Germle – Das Große Lexikon der Keime / The Great Encyclopedia of Germs
   Vollständiges Nachschlagewerk: Suche, Filter (auch ausschließend), Steckbriefe.
   ========================================================================== */
'use strict';

const Book = (() => {
  const D = GERMLE_DATA, M = D.MICROBES;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const uniq = f => [...new Set(M.map(f))].sort((a, b) => a.localeCompare(b, 'de'));

  const F = { q: '', type: '', group: '', guild: '', sub: '', hab: '', form: '', ox: '', temp: '', rar: '', only: '', sort: 'name' };

  /* Suchindex folgt der Sprache, darum bei jedem Öffnen neu */
  let IDX = [];
  const buildIndex = () => {
    IDX = M.map(m => ({ m, k: norm([m.name, m.de, m.guild, m.substrate, m.habitat, m.form, m.fact].join(' ')) }));
  };

  const SORTS = {
    name: (a, b) => a.name.localeCompare(b.name),
    de: (a, b) => a.de.localeCompare(b.de, 'de'),
    rarity: (a, b) => b.rarity - a.rarity || a.name.localeCompare(b.name),
    guild: (a, b) => a.guildGroup.localeCompare(b.guildGroup, 'de') || a.guild.localeCompare(b.guild, 'de') || a.name.localeCompare(b.name),
    substrate: (a, b) => a.substrate.localeCompare(b.substrate, 'de') || a.name.localeCompare(b.name),
    habitat: (a, b) => a.habitat.localeCompare(b.habitat, 'de') || a.name.localeCompare(b.name),
  };

  /* Ein Filterwert mit "!" davor bedeutet "ist nicht" */
  const keep = (f, actual) => !f || (f[0] === '!' ? String(actual) !== f.slice(1) : String(actual) === f);

  function filtered(S) {
    const q = norm(F.q.trim());
    const words = q ? q.split(/\s+/) : [];
    const pos = words.filter(w => w[0] !== '-');
    const neg = words.filter(w => w[0] === '-').map(w => w.slice(1)).filter(Boolean);
    return IDX.filter(({ m, k }) => {
      if (pos.length && !pos.every(w => k.includes(w))) return false;
      if (neg.length && neg.some(w => k.includes(w))) return false;
      if (!keep(F.type, m.typeCode)) return false;
      if (!keep(F.group, m.guildGroup)) return false;
      if (!keep(F.guild, m.guild)) return false;
      if (!keep(F.sub, m.substrateGroup)) return false;
      if (!keep(F.hab, m.habitatGroup)) return false;
      if (!keep(F.form, m.form)) return false;
      if (!keep(F.ox, m.oxygen)) return false;
      if (!keep(F.temp, m.temp)) return false;
      if (!keep(F.rar, m.rarity)) return false;
      if (F.only === 'found' && !S.discovered[m.id]) return false;
      if (F.only === 'missing' && S.discovered[m.id]) return false;
      if (F.only === 'escaped' && !S.escaped[m.id]) return false;
      return true;
    }).map(x => x.m).sort(SORTS[F.sort]);
  }

  const one = (v, val, text) => `<option value="${esc(v)}"${String(val) === String(v) ? ' selected' : ''}>${esc(text)}</option>`;
  /* Jede Liste einmal als "ist" und einmal als "ist nicht" (Wert mit "!" davor) */
  const opt = (list, val, label = x => x) =>
    `<optgroup label="${esc(T('isLabel'))}">${list.map(x => one(x, val, label(x))).join('')}</optgroup>` +
    `<optgroup label="${esc(T('isNotLabel'))}">${list.map(x => one('!' + x, val, T('notPrefix') + label(x))).join('')}</optgroup>`;

  /* ---------- Steckbrief ---------- */
  function entry(m, S) {
    const rar = D.RARITY[m.rarity], gc = D.GROUP_COLORS[m.deGuildGroup];
    const known = !!S.discovered[m.id];
    const ox = m.oxygen === '—' ? T('hostDepShort') : m.oxygen;
    return `<article class="bk-entry${known ? ' known' : ''}${S.escaped[m.id] ? ' esc' : ''}" style="--gc:${gc};--rar:${rar.color}">
      <header>
        <h4><i class="bk-dot"></i>${esc(m.name)}</h4>
        <span class="bk-rar" title="${esc(V(rar.name))}">${'★'.repeat(m.rarity)}<em>${esc(V(rar.name))}</em></span>
      </header>
      <p class="bk-de">${esc(m.de)} · <b>${esc(m.type)}</b>${known ? ' · <span class="bk-ok">' + T('bkFound') + '</span>' : S.escaped[m.id] ? ' · <span class="bk-esc">' + T('bkEscaped') + '</span>' : ''}</p>
      <div class="bk-tags">
        <span class="tg guild">🏅 ${esc(m.guild)}<small>${esc(m.guildGroup)}</small></span>
        <span class="tg">🥣 ${esc(m.substrate)}<small>${esc(m.substrateGroup)}</small></span>
        <span class="tg">🫧 ${esc(ox)}</span>
        <span class="tg">🌡️ ${esc(m.temp)}</span>
        <span class="tg">📍 ${esc(m.habitat)}<small>${esc(m.habitatGroup)}</small></span>
        <span class="tg">🔷 ${esc(m.form)}</span>
      </div>
      <p class="bk-fact">${esc(m.fact)}</p>
    </article>`;
  }

  /* ---------- Panel ---------- */
  function panel(S) {
    const found = Object.keys(S.discovered).length;
    const TL = { B: 'Bakterien', A: 'Archaeen', P: 'Pilze', V: 'Viren' };
    return `<div class="bk">
      <h2>${T('bookHead', M.length, found)}</h2>
      <p class="muted">${T('bookIntro')}</p>
      <div class="bk-filters">
        <input id="bkQ" type="search" placeholder="${esc(T('bookSearch'))}" value="${esc(F.q)}" autocomplete="off">
        <select id="bkType"><option value="">${esc(T('allKingdoms'))}</option>${opt(['B', 'A', 'P', 'V'], F.type, t => V(TL[t]))}</select>
        <select id="bkGroup"><option value="">${esc(T('allGuildGroups'))}</option>${opt(uniq(m => m.guildGroup), F.group)}</select>
        <select id="bkGuild"><option value="">${esc(T('allGuilds'))}</option>${opt(uniq(m => m.guild), F.guild)}</select>
        <select id="bkSub"><option value="">${esc(T('allSubstrates'))}</option>${opt(uniq(m => m.substrateGroup), F.sub)}</select>
        <select id="bkHab"><option value="">${esc(T('allHabitats'))}</option>${opt(uniq(m => m.habitatGroup), F.hab)}</select>
        <select id="bkForm"><option value="">${esc(T('allForms'))}</option>${opt(uniq(m => m.form), F.form)}</select>
        <select id="bkOx"><option value="">${esc(T('anyOxygen'))}</option>${opt(D.OXYGEN.map(o => V(o)), F.ox)}</select>
        <select id="bkTemp"><option value="">${esc(T('anyTemp'))}</option>${opt(D.TEMPS.map(t => V(t)), F.temp)}</select>
        <select id="bkRar"><option value="">${esc(T('anyRarity'))}</option>${opt([1, 2, 3, 4, 5], F.rar, r => '★'.repeat(r) + ' ' + V(D.RARITY[r].name))}</select>
        <select id="bkOnly">
          <option value=""${F.only === '' ? ' selected' : ''}>${esc(T('allEntries'))}</option>
          <option value="found"${F.only === 'found' ? ' selected' : ''}>${esc(T('onlyFound'))}</option>
          <option value="missing"${F.only === 'missing' ? ' selected' : ''}>${esc(T('onlyMissing'))}</option>
          <option value="escaped"${F.only === 'escaped' ? ' selected' : ''}>${esc(T('onlyEscaped'))}</option>
        </select>
        <select id="bkSort">
          <option value="name"${F.sort === 'name' ? ' selected' : ''}>${esc(T('sortName'))}</option>
          <option value="de"${F.sort === 'de' ? ' selected' : ''}>${esc(T('sortDe'))}</option>
          <option value="guild"${F.sort === 'guild' ? ' selected' : ''}>${esc(T('sortGuild'))}</option>
          <option value="substrate"${F.sort === 'substrate' ? ' selected' : ''}>${esc(T('sortSubstrate'))}</option>
          <option value="habitat"${F.sort === 'habitat' ? ' selected' : ''}>${esc(T('sortHabitat'))}</option>
          <option value="rarity"${F.sort === 'rarity' ? ' selected' : ''}>${esc(T('sortRarity'))}</option>
        </select>
        <button class="btn" id="bkReset">${esc(T('resetFilters'))}</button>
      </div>
      <div class="bk-count" id="bkCount"></div>
      <div class="bk-list" id="bkList"></div>
      <div class="sheet-actions"><button class="btn" data-act="codex">${T('codexBtn')}</button><button class="btn primary" data-act="close">${esc(T('close'))}</button></div>
    </div>`;
  }

  function renderList(S) {
    const list = filtered(S);
    const el = document.getElementById('bkList');
    const cnt = document.getElementById('bkCount');
    if (!el) return;
    cnt.textContent = T('entryCount', list.length, M.length);
    el.innerHTML = list.length
      ? list.slice(0, 400).map(m => entry(m, S)).join('')
      : `<p class="muted">${esc(T('noEntry'))}</p>`;
  }

  function bind(S) {
    const map = { bkQ: 'q', bkType: 'type', bkGroup: 'group', bkGuild: 'guild', bkSub: 'sub', bkHab: 'hab', bkForm: 'form', bkOx: 'ox', bkTemp: 'temp', bkRar: 'rar', bkOnly: 'only', bkSort: 'sort' };
    const mark = el => el.classList.toggle('neg', String(el.value).startsWith('!'));
    Object.entries(map).forEach(([id, key]) => {
      const el = document.getElementById(id);
      if (!el) return;
      mark(el);
      el.addEventListener(el.tagName === 'INPUT' ? 'input' : 'change', () => { F[key] = el.value; mark(el); renderList(S); });
    });
    const r = document.getElementById('bkReset');
    if (r) r.addEventListener('click', () => { reset(); open(S); });
    renderList(S);
  }

  const reset = () => { Object.keys(F).forEach(k => { F[k] = k === 'sort' ? 'name' : ''; }); };

  let opener = null;
  function open(S) { buildIndex(); if (opener) opener(panel(S), 'wide'); bind(S); }
  function init(openModal) { opener = openModal; buildIndex(); }

  /* Lexikon direkt auf einen Tipp gefiltert öffnen */
  function openWith(S, patch) {
    reset();
    Object.assign(F, patch || {});
    open(S);
  }

  return { init, open, openWith, panel, bind, reset, F };
})();
