/* ==========================================================================
   Germle – Das Lexikon der Keime / The Encyclopedia of Germs
   Fest im Labor eingebaut (kein Popup): Suche, Filter (auch „nicht …“),
   18 Sortierungen, 📋 Namen kopieren, 🔬 direkt bestimmen, 🃏 Karte zeigen.
   ========================================================================== */
'use strict';

const Book = (() => {
  const D = GERMLE_DATA, M = D.MICROBES;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const uniq = f => [...new Set(M.map(f))].sort((a, b) => String(a).localeCompare(String(b), 'de'));
  const NR = Object.fromEntries(M.map((m, i) => [m.id, i + 1]));

  const DEFAULTS = { q: '', type: '', group: '', guild: '', sub: '', hab: '', form: '', ox: '', temp: '', rar: '', only: '', sort: 'hints' };
  const F = Object.assign({}, DEFAULTS);

  /* Anbindung ans Spiel – setzt ui.js über mount() */
  const hooks = {
    S: () => ({ discovered: {}, escaped: {}, cards: {} }),
    run: () => null,                 // aktive Probe oder null
    hintFilters: () => [],           // Filter-Patches der aufgedeckten Tipps
    identify: () => {},              // Art als Bestimmung einreichen
    showCard: () => {},              // Kartenlupe öffnen
    status: () => '',                // Kompakter Probenstatus (Integrität, letzte Bestimmung)
    toast: () => {},
  };
  let host = null;

  /* Suchindex folgt der Sprache */
  let IDX = [], KEY = {};
  const buildIndex = () => {
    IDX = M.map(m => ({ m, k: norm([m.name, m.de, m.guild, m.guildGroup, m.substrate, m.substrateGroup, m.habitat, m.habitatGroup, m.form, m.type, m.fact].join(' ')) }));
    KEY = Object.fromEntries(IDX.map(x => [x.m.id, x.k]));
  };

  /* Ein Filterwert mit "!" davor bedeutet "ist nicht" */
  const keep = (f, actual) => !f || (f[0] === '!' ? String(actual) !== f.slice(1) : String(actual) === f);
  const FIELD = { type: m => m.typeCode, group: m => m.guildGroup, guild: m => m.guild, sub: m => m.substrateGroup,
    hab: m => m.habitatGroup, form: m => m.form, ox: m => m.oxygen, temp: m => m.temp, rar: m => m.rarity };

  /* Wie viele der aufgedeckten Tipps passen auf eine Art? */
  function matchPatch(m, patch) {
    return Object.entries(patch).every(([k, v]) =>
      k === 'q' ? KEY[m.id].includes(norm(v))
      : k === 'initial' ? m.name[0] === v
      : FIELD[k] ? keep(String(v), FIELD[k](m)) : true);
  }
  let SCORE = {}, NHINTS = 0;
  function computeScores() {
    const pats = hooks.hintFilters() || [];
    NHINTS = pats.length;
    SCORE = {};
    if (!NHINTS) return;
    M.forEach(m => { SCORE[m.id] = pats.reduce((s, p) => s + (matchPatch(m, p) ? 1 : 0), 0); });
  }

  /* ---------- Sortierungen ---------- */
  const byName = (a, b) => a.name.localeCompare(b.name);
  const loc = (f) => (a, b) => String(f(a)).localeCompare(String(f(b)), I18N.get()) || byName(a, b);
  const ordIdx = (list, v) => { const i = list.indexOf(v); return i < 0 ? 99 : i; };
  const SORTS = {
    hints: (a, b) => (SCORE[b.id] || 0) - (SCORE[a.id] || 0) || byName(a, b),
    name: byName,
    nameDesc: (a, b) => b.name.localeCompare(a.name),
    de: loc(m => m.de),
    kingdom: (a, b) => 'BAPV'.indexOf(a.typeCode) - 'BAPV'.indexOf(b.typeCode) || byName(a, b),
    group: loc(m => m.guildGroup),
    guild: (a, b) => String(a.guildGroup).localeCompare(b.guildGroup, I18N.get()) || String(a.guild).localeCompare(b.guild, I18N.get()) || byName(a, b),
    subGroup: loc(m => m.substrateGroup),
    substrate: loc(m => m.substrate),
    habGroup: loc(m => m.habitatGroup),
    habitat: loc(m => m.habitat),
    oxygen: (a, b) => ordIdx(D.OXYGEN, a.deOxygen) - ordIdx(D.OXYGEN, b.deOxygen) || byName(a, b),
    temp: (a, b) => ordIdx(D.TEMPS, a.deTemp) - ordIdx(D.TEMPS, b.deTemp) || byName(a, b),
    form: loc(m => m.form),
    rarity: (a, b) => b.rarity - a.rarity || byName(a, b),
    rarityAsc: (a, b) => a.rarity - b.rarity || byName(a, b),
    found: (a, b) => (!!hooks.S().discovered[b.id] - !!hooks.S().discovered[a.id]) || byName(a, b),
    missing: (a, b) => (!!hooks.S().discovered[a.id] - !!hooks.S().discovered[b.id]) || byName(a, b),
    cards: (a, b) => (((hooks.S().cards || {})[b.id] || {}).n || 0) - (((hooks.S().cards || {})[a.id] || {}).n || 0) || byName(a, b),
  };
  const SORT_LABELS = [['hints', 'sortHints'], ['name', 'sortName'], ['nameDesc', 'sortNameDesc'], ['de', 'sortDe'],
    ['kingdom', 'sortKingdom'], ['group', 'sortGroup'], ['guild', 'sortGuild'], ['subGroup', 'sortSubGroup'],
    ['substrate', 'sortSubstrate'], ['habGroup', 'sortHabGroup'], ['habitat', 'sortHabitat'], ['oxygen', 'sortOxygen'],
    ['temp', 'sortTemp'], ['form', 'sortForm'], ['rarity', 'sortRarity'], ['rarityAsc', 'sortRarityAsc'],
    ['found', 'sortFound'], ['missing', 'sortMissing'], ['cards', 'sortCards']];

  function filtered() {
    const S = hooks.S();
    const q = norm(F.q.trim());
    const words = q ? q.split(/\s+/) : [];
    const pos = words.filter(w => w[0] !== '-');
    const neg = words.filter(w => w[0] === '-').map(w => w.slice(1)).filter(Boolean);
    return IDX.filter(({ m, k }) => {
      if (pos.length && !pos.every(w => k.includes(w))) return false;
      if (neg.length && neg.some(w => k.includes(w))) return false;
      for (const key of Object.keys(FIELD)) if (!keep(F[key], FIELD[key](m))) return false;
      if (F.only === 'found' && !S.discovered[m.id]) return false;
      if (F.only === 'missing' && S.discovered[m.id]) return false;
      if (F.only === 'escaped' && !S.escaped[m.id]) return false;
      return true;
    }).map(x => x.m).sort(SORTS[F.sort] || byName);
  }

  const one = (v, val, text) => `<option value="${esc(v)}"${String(val) === String(v) ? ' selected' : ''}>${esc(text)}</option>`;
  /* Jede Liste einmal als "ist" und einmal als "ist nicht" (Wert mit "!" davor) */
  const opt = (list, val, label = x => x) =>
    `<optgroup label="${esc(T('isLabel'))}">${list.map(x => one(x, val, label(x))).join('')}</optgroup>` +
    `<optgroup label="${esc(T('isNotLabel'))}">${list.map(x => one('!' + x, val, T('notPrefix') + label(x))).join('')}</optgroup>`;

  /* ---------- Steckbrief ---------- */
  function entry(m, S, run, guessed) {
    const rar = D.RARITY[m.rarity], gc = D.GROUP_COLORS[m.deGuildGroup];
    const known = !!S.discovered[m.id];
    const card = (S.cards || {})[m.id];
    const ox = m.oxygen === '—' ? T('hostDepShort') : m.oxygen;
    const isGuessed = guessed.has(m.id);
    const score = NHINTS ? SCORE[m.id] || 0 : -1;
    let act;
    if (!run) act = `<button class="bk-id" disabled title="${esc(T('noRun'))}">${esc(T('identify'))}</button>`;
    else if (isGuessed) act = `<span class="bk-guessed">${esc(T('alreadyGuessed'))}</span>`;
    else act = `<button class="bk-id" data-identify="${m.id}" title="${esc(T('identifyTip'))}">${esc(T('identify'))}</button>`;
    const edPip = card ? `<i class="pip-ed p-${Germle.bestEdition(card)}"></i>` : '';
    return `<article class="bk-entry${known ? ' known' : ''}${S.escaped[m.id] ? ' esc' : ''}${isGuessed ? ' guessed' : ''}${score === NHINTS && NHINTS > 0 ? ' fits' : ''}" style="--gc:${gc};--rar:${rar.color}" data-id="${m.id}">
      <header>
        <h4><i class="bk-dot"></i><span class="bk-name">${esc(m.name)}</span><button class="bk-copy" data-copy="${esc(m.name)}" title="${esc(T('copyName'))}" aria-label="${esc(T('copyName'))}">📋</button></h4>
        <span class="bk-rar" title="${esc(V(rar.name))}">${'★'.repeat(m.rarity)}<em>${esc(V(rar.name))}</em></span>
      </header>
      <p class="bk-de"><span class="bk-nr">#${String(NR[m.id]).padStart(3, '0')}</span> ${esc(m.de)} · <b>${esc(m.type)}</b>${known ? ' · <span class="bk-ok">' + T('bkFound') + '</span>' : S.escaped[m.id] ? ' · <span class="bk-esc">' + T('bkEscaped') + '</span>' : ''}</p>
      <div class="bk-tags">
        <span class="tg guild">🏅 ${esc(m.guild)}<small>${esc(m.guildGroup)}</small></span>
        <span class="tg">🥣 ${esc(m.substrate)}<small>${esc(m.substrateGroup)}</small></span>
        <span class="tg">🫧 ${esc(ox)}</span>
        <span class="tg">🌡️ ${esc(m.temp)}</span>
        <span class="tg">📍 ${esc(m.habitat)}<small>${esc(m.habitatGroup)}</small></span>
        <span class="tg">🔷 ${esc(m.form)}</span>
      </div>
      <p class="bk-fact">${esc(m.fact)}</p>
      <footer class="bk-actions">
        ${act}
        ${card ? `<button class="bk-card" data-card="${m.id}">${edPip}${esc(T('showCard'))}</button>` : ''}
        ${score >= 0 ? `<span class="bk-score s${score === NHINTS ? ' full' : ''}">${esc(T('hintMatch', score, NHINTS))}</span>` : ''}
      </footer>
    </article>`;
  }

  /* ---------- Panel ---------- */
  function panelHTML() {
    const S = hooks.S();
    const found = Object.keys(S.discovered).length;
    const TL = { B: 'Bakterien', A: 'Archaeen', P: 'Pilze', V: 'Viren' };
    return `<div class="lex-head">
        <div><h2>${esc(T('lexTitle'))} <small id="lexMeta">${esc(T('entryCount', M.length, M.length))} · ${found} ✓</small></h2>
        <p class="muted">${T('lexSub')}</p></div>
        <button class="btn lex-back" data-act="todish">${esc(T('lexToDish'))}</button>
      </div>
      <div class="lex-status" id="lexStatus"></div>
      <div class="bk-filters">
        <input id="bkQ" type="search" placeholder="${esc(T('bookSearch'))}" value="${esc(F.q)}" autocomplete="off" spellcheck="false">
        <label class="bk-sort"><span>${esc(T('sortLabel'))}</span><select id="bkSort">${SORT_LABELS.map(([v, k]) => one(v, F.sort, T(k))).join('')}</select></label>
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
          ${one('', F.only, T('allEntries'))}${one('found', F.only, T('onlyFound'))}${one('missing', F.only, T('onlyMissing'))}${one('escaped', F.only, T('onlyEscaped'))}
        </select>
        <button class="btn" id="bkReset">${esc(T('resetFilters'))}</button>
      </div>
      <div class="bk-count" id="bkCount"></div>
      <div class="bk-list" id="bkList"></div>`;
  }

  function renderList() {
    if (!host) return;
    const S = hooks.S();
    const run = hooks.run();
    const guessed = new Set(run ? run.actions.filter(a => a.k === 'g').map(a => a.id) : []);
    computeScores();
    const list = filtered();
    host.querySelector('#bkCount').textContent = T('entryCount', list.length, M.length);
    const meta = host.querySelector('#lexMeta');
    if (meta) meta.textContent = `${T('entryCount', list.length, M.length)} · ${Object.keys(S.discovered).length} ✓`;
    const st = host.querySelector('#lexStatus');
    if (st) { const html = hooks.status() || ''; st.innerHTML = html; st.hidden = !html; }
    host.querySelector('#bkList').innerHTML = list.length
      ? list.map(m => entry(m, S, run, guessed)).join('')
      : `<p class="muted">${esc(T('noEntry'))}</p>`;
  }

  function bind() {
    const map = { bkQ: 'q', bkType: 'type', bkGroup: 'group', bkGuild: 'guild', bkSub: 'sub', bkHab: 'hab', bkForm: 'form', bkOx: 'ox', bkTemp: 'temp', bkRar: 'rar', bkOnly: 'only', bkSort: 'sort' };
    const mark = el => el.classList.toggle('neg', String(el.value).startsWith('!'));
    Object.entries(map).forEach(([id, key]) => {
      const el = host.querySelector('#' + id);
      if (!el) return;
      mark(el);
      el.addEventListener(el.tagName === 'INPUT' ? 'input' : 'change', () => { F[key] = el.value; mark(el); renderList(); });
    });
    host.querySelector('#bkReset').addEventListener('click', () => { reset(); build(); });
  }

  /* Klicks in der Liste: kopieren, bestimmen (zweistufig), Karte zeigen */
  let armed = null, armTimer = 0;
  function onClick(e) {
    const cp = e.target.closest('[data-copy]');
    if (cp) {
      const name = cp.dataset.copy;
      const done = () => { hooks.toast(T('copiedName', name)); cp.classList.add('ok'); setTimeout(() => cp.classList.remove('ok'), 900); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(name).then(done, () => fallbackCopy(name, done));
      else fallbackCopy(name, done);
      return;
    }
    const idb = e.target.closest('[data-identify]');
    if (idb) {
      // Erster Klick scharf schalten, zweiter Klick reicht ein – ein Fehlklick kostet sonst Integrität
      if (armed !== idb) {
        if (armed) disarm();
        armed = idb; idb.classList.add('armed'); idb.textContent = T('identifySure');
        clearTimeout(armTimer); armTimer = setTimeout(disarm, 3000);
        return;
      }
      const id = idb.dataset.identify;
      disarm();
      hooks.identify(id);
      return;
    }
    const cb = e.target.closest('[data-card]');
    if (cb) { hooks.showCard(cb.dataset.card); return; }
  }
  function disarm() { if (armed) { armed.classList.remove('armed'); armed.textContent = T('identify'); armed = null; } clearTimeout(armTimer); }
  function fallbackCopy(text, done) {
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.append(ta); ta.select();
    try { document.execCommand('copy'); done(); } catch (err) { /* nichts */ }
    ta.remove();
  }

  const reset = () => { Object.assign(F, DEFAULTS); };
  function build() { if (!host) return; buildIndex(); host.innerHTML = panelHTML(); bind(); renderList(); }

  function mount(el, h) {
    host = el;
    Object.assign(hooks, h || {});
    host.addEventListener('click', onClick);
    build();
  }
  const refresh = () => renderList();
  const relabel = () => build();

  /* Ins Lexikon springen – optional schon gefiltert */
  function focus(patch, opts = {}) {
    if (patch) { reset(); Object.assign(F, patch); build(); }
    if (!host) return;
    host.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (opts.search) setTimeout(() => { const q = host.querySelector('#bkQ'); if (q) q.focus({ preventScroll: true }); }, 350);
  }
  const open = () => focus(null, { search: true });
  const openWith = (_S, patch) => focus(patch);

  return { mount, refresh, relabel, focus, open, openWith, reset, F };
})();
