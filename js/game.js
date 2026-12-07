/* ==========================================================================
   Germle – Spiellogik (ohne DOM)
   ========================================================================== */
'use strict';

const Germle = (() => {
  const D = GERMLE_DATA;

  /* Alle Balancing-Werte an einem Ort */
  const CFG = {
    SAMPLES_PER_DAY: 3,     // 3 Proben pro Tag
    INTEGRITY: 7,           // Aktionen bis zum Biohazard
    TOKEN_EVERY: 5,         // Entdeckungen bis zur Gratisprobe
    TOKEN_MAX: 3,
    STREAK_TOKEN_EVERY: 3,  // alle 3 Tage Streak = Gratisprobe
    HINT_FREE: 1,           // erster Tipp gratis, danach einer pro Aktion
    XP_PER_INTEGRITY: 4,
    GUILD_BONUS: 30,
    GROUP_BONUS: 150,
    PERFECT_EDITION_FACTOR: 5,  // Volltreffer: fünffache Chance auf seltene Ausführung
    SAVE_KEY: 'germle_v1',
  };

  /* Kartenausführungen wie in Shroomle/Cardle. p = Chance pro Bestimmung,
     von der seltensten her gewürfelt; xp = Bonus beim Ziehen. */
  const EDITIONS = [
    { key: 'normal', name: 'Normal', short: '', p: 1, xp: 0 },
    { key: 'reverse', name: 'Reverse Holo', short: 'RH', p: 1 / 20, xp: 10 },
    { key: 'color', name: 'Color Rare', short: 'CR', p: 1 / 40, xp: 20 },
    { key: 'holo', name: 'Holo', short: 'H', p: 1 / 80, xp: 40 },
    { key: 'secret', name: 'Secret Rare', short: 'SR', p: 1 / 300, xp: 120 },
    { key: 'ghost', name: 'Ghost Rare', short: 'GR', p: 1 / 1000, xp: 400 },
  ];
  const EDITION = Object.fromEntries(EDITIONS.map((e, i) => [e.key, { ...e, rank: i }]));
  function rollEdition(factor = 1, r = Math.random) {
    for (let i = EDITIONS.length - 1; i > 0; i--) if (r() < Math.min(0.9, EDITIONS[i].p * factor)) return EDITIONS[i].key;
    return 'normal';
  }
  const bestEdition = c => [...EDITIONS].reverse().find(e => c && c.aus && c.aus[e.key] > 0)?.key || 'normal';

  const byId = Object.fromEntries(D.MICROBES.map(m => [m.id, m]));

  /* ---------- Zeit & Zufall ---------- */
  const pad = n => String(n).padStart(2, '0');
  const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const prevDayKey = key => {
    const [y, m, d] = key.split('-').map(Number);
    return dayKey(new Date(y, m - 1, d - 1));
  };
  function hash(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  /* ---------- Spielstand ---------- */
  const fresh = () => ({
    v: 1, xp: 0, tokens: 0, meter: 0, streak: 0, best: 0, lastPlay: null,
    discovered: {}, escaped: {}, guildsDone: {}, groupsDone: {},
    stats: { wins: 0, losses: 0, perfect: 0, tests: 0, clean: 0, maxTokens: 0, secrets: 0, shiny: 0 },
    achv: {}, secretDay: null, cards: {},
    day: null, sound: true, seenHelp: false,
  });
  let S = load();

  function load() {
    try {
      const raw = localStorage.getItem(CFG.SAVE_KEY);
      if (raw) {
        const f = fresh(), old = JSON.parse(raw);
        // Zähler eines älteren Spielstands nachrüsten und ungültige Werte heilen
        const stats = Object.assign({}, f.stats, old.stats);
        Object.keys(stats).forEach(k => { if (!Number.isFinite(stats[k])) stats[k] = f.stats[k] || 0; });
        const s = Object.assign(f, old);
        s.stats = stats;
        s.achv = s.achv || {};
        // Karten nachrüsten: jede schon entdeckte Mikrobe bekommt ihre Normal-Karte
        s.cards = s.cards || {};
        Object.keys(s.discovered || {}).forEach(id => {
          if (!s.cards[id]) s.cards[id] = { n: 1, aus: { normal: 1 } };
        });
        return s;
      }
    } catch (e) { /* defekter Spielstand -> neu */ }
    return fresh();
  }
  function save() {
    try { localStorage.setItem(CFG.SAVE_KEY, JSON.stringify(S)); } catch (e) { /* privat-Modus */ }
  }

  function ensureDay() {
    const today = dayKey();
    if (!S.day || S.day.date !== today) {
      // Läuft noch eine Probe von gestern, wird sie in den neuen Tag mitgenommen (kostet nichts).
      const open = S.day && S.day.runs.find(r => r.status === 'active');
      S.day = { date: today, used: 0, runs: open ? [Object.assign(open, { carried: true })] : [] };
      save();
    }
    return S.day;
  }

  const current = () => {
    const d = ensureDay();
    const r = d.runs[d.runs.length - 1];
    return r && r.status === 'active' ? r : null;
  };
  const samplesLeft = () => Math.max(0, CFG.SAMPLES_PER_DAY - ensureDay().used);
  const canStart = () => !current() && (samplesLeft() > 0 || S.tokens > 0);

  /* ---------- Probe ziehen (gewichtet nach Seltenheit) ---------- */
  function pickTarget(seedStr) {
    const r = rng(hash(seedStr));
    const taken = new Set(ensureDay().runs.map(x => x.target));
    let pool = D.MICROBES.filter(m => !S.discovered[m.id] && !taken.has(m.id));
    if (!pool.length) pool = D.MICROBES.filter(m => !taken.has(m.id));
    if (!pool.length) pool = D.MICROBES;
    const total = pool.reduce((s, m) => s + D.RARITY[m.rarity].weight, 0);
    let x = r() * total;
    for (const m of pool) { x -= D.RARITY[m.rarity].weight; if (x <= 0) return m; }
    return pool[pool.length - 1];
  }

  function startSample() {
    if (!canStart()) return null;
    const day = ensureDay();
    const bonus = samplesLeft() === 0;
    if (bonus) S.tokens--; else day.used++;
    const idx = day.runs.length;
    const t = pickTarget(`${day.date}#${idx}#${Object.keys(S.discovered).length}`);
    const run = { target: t.id, status: 'active', integ: CFG.INTEGRITY, actions: [], bonus, idx };
    day.runs.push(run);
    save();
    return run;
  }

  /* ---------- Vergleich ---------- */
  function compare(g, t) {
    const cell = (hit, near, extra) => ({ s: hit ? 'hit' : near ? 'near' : 'miss', ...extra });
    const prok = c => c === 'B' || c === 'A';
    const oi = D.OXYGEN.indexOf(g.oxygen), ot = D.OXYGEN.indexOf(t.oxygen);
    const ti = D.TEMPS.indexOf(g.temp), tt = D.TEMPS.indexOf(t.temp);
    return {
      type: cell(g.typeCode === t.typeCode, prok(g.typeCode) && prok(t.typeCode)),
      guild: cell(g.guild === t.guild, g.guildGroup === t.guildGroup),
      substrate: cell(g.substrate === t.substrate, g.substrateGroup === t.substrateGroup),
      oxygen: cell(g.oxygen === t.oxygen, oi >= 0 && ot >= 0 && Math.abs(oi - ot) === 1),
      temp: cell(g.temp === t.temp, Math.abs(ti - tt) === 1, { dir: tt > ti ? 'up' : tt < ti ? 'down' : '' }),
      habitat: cell(g.habitat === t.habitat, g.habitatGroup === t.habitatGroup),
      form: cell(g.form === t.form, g.formGroup === t.formGroup),
    };
  }

  function testResult(substrate, t) {
    if (substrate === t.substrate) return 'strong';
    if (D.SUBSTRATES[substrate] === t.substrateGroup) return 'weak';
    return 'none';
  }

  /* ---------- Aktionen ---------- */
  function guess(id) {
    const run = current();
    const g = byId[id];
    if (!run || !g) return null;
    if (run.actions.some(a => a.k === 'g' && a.id === id)) return { dup: true };
    const t = byId[run.target];
    const cmp = compare(g, t);
    run.actions.push({ k: 'g', id });
    if (g.id === t.id) return { cmp, ...finish(run, true) };
    run.integ--;
    const res = { cmp, wrong: true };
    if (run.integ <= 0) Object.assign(res, finish(run, false));
    save();
    return res;
  }

  function test(substrate) {
    const run = current();
    if (!run || !D.SUBSTRATES[substrate]) return null;
    if (run.actions.some(a => a.k === 't' && a.s === substrate)) return { dup: true };
    const t = byId[run.target];
    const result = testResult(substrate, t);
    run.actions.push({ k: 't', s: substrate, r: result });
    run.integ--;
    S.stats.tests++;
    const res = { result };
    if (run.integ <= 0) Object.assign(res, finish(run, false));
    save();
    return res;
  }

  function finish(run, won) {
    const t = byId[run.target];
    run.status = won ? 'won' : 'lost';
    const out = { won, target: t, rewards: [] };
    bumpStreak(out);
    if (won) {
      const isNew = !S.discovered[t.id];
      const nGuesses = run.actions.length;
      let xp = D.RARITY[t.rarity].xp + run.integ * CFG.XP_PER_INTEGRITY;
      if (nGuesses === 1) { xp *= 2; S.stats.perfect++; out.perfect = true; }
      if (!isNew) xp = Math.round(xp / 2);
      out.isNew = isNew;
      out.xp = xp;
      S.stats.wins++;
      if (run.integ >= 5) S.stats.clean++;
      if (isNew) {
        S.discovered[t.id] = { d: ensureDay().date, n: nGuesses };
        delete S.escaped[t.id];
        S.meter++;
        if (S.meter >= CFG.TOKEN_EVERY) {
          S.meter = 0;
          if (S.tokens < CFG.TOKEN_MAX) { S.tokens++; out.rewards.push({ kind: 'token', why: `${CFG.TOKEN_EVERY} Entdeckungen` }); }
        }
        // Gilden- und Gruppen-Sets – immer unter dem deutschen Schlüssel, sprachunabhängig
        if (!S.guildsDone[t.deGuild] && D.MICROBES.filter(m => m.deGuild === t.deGuild).every(m => S.discovered[m.id])) {
          S.guildsDone[t.deGuild] = true; xp += CFG.GUILD_BONUS;
          out.rewards.push({ kind: 'guild', name: t.deGuild, xp: CFG.GUILD_BONUS });
        }
        if (!S.groupsDone[t.deGuildGroup] && D.MICROBES.filter(m => m.deGuildGroup === t.deGuildGroup).every(m => S.discovered[m.id])) {
          S.groupsDone[t.deGuildGroup] = true; xp += CFG.GROUP_BONUS;
          out.rewards.push({ kind: 'group', name: t.deGuildGroup, xp: CFG.GROUP_BONUS });
        }
      }
      // Karte ziehen: jede Bestimmung würfelt eine Ausführung, Volltreffer mit fünffacher Chance
      const card = S.cards[t.id] || (S.cards[t.id] = { n: 0, aus: {} });
      const ed = rollEdition(out.perfect ? CFG.PERFECT_EDITION_FACTOR : 1);
      out.edition = ed;
      run.edition = ed;
      out.newEdition = !card.aus[ed];
      card.n++;
      card.aus[ed] = (card.aus[ed] || 0) + 1;
      if (ed !== 'normal') {
        xp += EDITION[ed].xp;
        out.editionXp = EDITION[ed].xp;
        S.stats.shiny = (S.stats.shiny || 0) + 1;
      }
      const lvBefore = level().n;
      S.xp += xp;
      out.xp = xp;
      if (level().n > lvBefore) out.levelUp = level();
    } else {
      S.stats.losses++;
      if (!S.discovered[t.id]) S.escaped[t.id] = true;
    }
    S.stats.maxTokens = Math.max(S.stats.maxTokens || 0, S.tokens);
    out.achv = (typeof Achievements !== 'undefined') ? Achievements.check(S) : [];
    save();
    return out;
  }

  function bumpStreak(out) {
    const today = ensureDay().date;
    if (S.lastPlay === today) return;
    S.streak = S.lastPlay === prevDayKey(today) ? S.streak + 1 : 1;
    S.best = Math.max(S.best, S.streak);
    S.lastPlay = today;
    if (S.streak > 1 && S.streak % CFG.STREAK_TOKEN_EVERY === 0 && S.tokens < CFG.TOKEN_MAX) {
      S.tokens++;
      out.rewards.push({ kind: 'token', why: `${S.streak} Tage in Folge` });
    }
  }

  /* ---------- Geheimer Knopf ----------
     Versteckt im Labor: schaltet einmal pro Tag eine zusätzliche Probe frei
     („Schwarzmarkt-Agarplatte“).                                           */
  function secret() {
    const today = ensureDay().date;
    if (S.secretDay === today) return { ok: false, why: 'used' };
    S.secretDay = today;
    S.stats.secrets = (S.stats.secrets || 0) + 1;
    S.tokens = Math.min(CFG.TOKEN_MAX + 1, S.tokens + 1);
    S.stats.maxTokens = Math.max(S.stats.maxTokens || 0, S.tokens);
    const achv = (typeof Achievements !== 'undefined') ? Achievements.check(S) : [];
    save();
    return { ok: true, achv, first: S.stats.secrets === 1 };
  }
  const secretReady = () => S.secretDay !== ensureDay().date;

  /* ---------- Hinweise ----------
     Der erste Tipp ist gratis, jede weitere Aktion (falsche Bestimmung oder
     Nährboden-Test) deckt einen weiteren auf. Die Kategorie ist zufällig –
     nachschlagen muss man im Lexikon.                                      */
  const HINT_CATS = [
    { k: 'Typ', v: m => m.type, f: m => ({ type: m.typeCode }) },
    { k: 'Gildengruppe', v: m => m.guildGroup, f: m => ({ group: m.guildGroup }) },
    { k: 'Gilde', v: m => m.guild, f: m => ({ guild: m.guild }) },
    { k: 'Nährbodengruppe', v: m => m.substrateGroup, f: m => ({ sub: m.substrateGroup }) },
    { k: 'Nährboden', v: m => m.substrate, f: m => ({ q: m.substrate }) },
    { k: 'Lebensraum', v: m => m.habitatGroup, f: m => ({ hab: m.habitatGroup }) },
    { k: 'Fundort', v: m => m.habitat, f: m => ({ q: m.habitat }) },
    { k: 'Sauerstoff', v: m => (m.oxygen === '—' ? T('hostDependent') : m.oxygen), f: m => (m.oxygen === '—' ? { type: 'V' } : { ox: m.oxygen }) },
    { k: 'Temperatur', v: m => m.temp, f: m => ({ temp: m.temp }) },
    { k: 'Form', v: m => m.form, f: m => ({ form: m.form }) },
    { k: 'Seltenheit', v: m => '★'.repeat(m.rarity) + ' ' + V(D.RARITY[m.rarity].name), f: m => ({ rar: String(m.rarity) }) },
    { k: 'Anfangsbuchstabe', v: m => m.name[0] + ' …', f: null },
  ];

  /* Reihenfolge der Kategorien: pro Probe fest, aber zufällig gemischt */
  function hintOrder(run) {
    const r = rng(hash(`${run.target}#${ensureDay().date}#${run.idx}`));
    const idx = HINT_CATS.map((_, i) => i);
    for (let i = idx.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [idx[i], idx[j]] = [idx[j], idx[i]];
    }
    return idx;
  }

  const hintCount = run => Math.min(HINT_CATS.length, CFG.HINT_FREE + run.actions.length);

  function hints(run) {
    const t = byId[run.target];
    const order = hintOrder(run);
    const n = hintCount(run);
    const out = order.slice(0, n).map(i => {
      const c = HINT_CATS[i];
      return { k: c.k, v: c.v(t), filter: c.f ? c.f(t) : null };
    });
    if (n < HINT_CATS.length) out.push({ k: 'Nächster Tipp', v: 'nach der nächsten Aktion', locked: true });
    return out;
  }

  /* ---------- Level ---------- */
  const xpFor = n => 30 * (n - 1) * n;   // Level n ab dieser XP
  function level() {
    let n = 1;
    while (S.xp >= xpFor(n + 1)) n++;
    const lo = xpFor(n), hi = xpFor(n + 1);
    return { n, title: I18N.levelTitle(n), frac: (S.xp - lo) / (hi - lo), toNext: hi - S.xp };
  }

  /* ---------- Suche ---------- */
  const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const INDEX = D.MICROBES.map(m => ({ m, k: norm(m.name + ' ' + m.de) }));
  function search(q, exclude = new Set(), limit = 8) {
    const n = norm(q.trim());
    if (!n) return [];
    const words = n.split(/\s+/);
    return INDEX
      .filter(x => !exclude.has(x.m.id) && words.every(w => x.k.includes(w)))
      .map(x => ({ m: x.m, score: x.k.startsWith(n) ? 0 : norm(x.m.de).startsWith(n) ? 1 : 2 }))
      .sort((a, b) => a.score - b.score || a.m.name.localeCompare(b.m.name))
      .slice(0, limit).map(x => x.m);
  }

  /* ---------- Teilen ---------- */
  function shareText() {
    const day = ensureDay();
    const [y, m, d] = day.date.split('-');
    const em = { hit: '🟩', near: '🟨', miss: '⬛' };
    const lines = [`Germle ${d}.${m}.${y} 🧫`];
    day.runs.forEach((r, i) => {
      const t = byId[r.target];
      const head = r.status === 'won' ? `✅ ${r.actions.length}/${CFG.INTEGRITY}` : r.status === 'lost' ? '☣️ ' + T('shareHazard') : '⏳';
      const shiny = r.edition && r.edition !== 'normal' ? ` ✨${EDITION[r.edition].name}` : '';
      lines.push(`${T('shareSample')} ${i + 1}${r.bonus ? ' 🎟️' : ''}: ${head}${r.status === 'won' ? ' ' + '★'.repeat(t.rarity) + shiny : ''}`);
      r.actions.forEach(a => {
        if (a.k === 't') { lines.push(a.r === 'strong' ? '🧪🟩' : a.r === 'weak' ? '🧪🟨' : '🧪⬛'); return; }
        const c = compare(byId[a.id], t);
        lines.push(['type', 'guild', 'substrate', 'oxygen', 'temp', 'habitat', 'form'].map(k => em[c[k].s]).join(''));
      });
    });
    lines.push(`📖 ${Object.keys(S.discovered).length}/${D.MICROBES.length} · 🔥 ${S.streak}`);
    lines.push('germle.playle.io');
    return lines.join('\n');
  }

  function msToMidnight() {
    const now = new Date();
    const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    return next - now;
  }

  /* ---------- Debug (nur mit ?dev=1 sichtbar im UI) ---------- */
  const dev = {
    newDay() { S.day = null; ensureDay(); save(); },
    reset() { S = fresh(); save(); },
    reveal() { const r = current(); return r && byId[r.target].name; },
    give(n = 1) { S.tokens = Math.min(CFG.TOKEN_MAX, S.tokens + n); save(); },
  };

  return {
    CFG, D, byId, get S() { return S; }, save, ensureDay, current, samplesLeft, canStart,
    startSample, guess, test, compare, hints, hintCount, HINT_CATS, secret, secretReady,
    level, search, shareText, msToMidnight, dev, dayKey,
    EDITIONS, EDITION, rollEdition, bestEdition,
  };
})();
