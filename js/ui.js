/* ==========================================================================
   Germle – Oberfläche
   ========================================================================== */
'use strict';

(() => {
  const G = Germle, D = G.D, CFG = G.CFG;
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const DEV = new URLSearchParams(location.search).has('dev');
  const COLS = ['type', 'guild', 'substrate', 'oxygen', 'temp', 'habitat', 'form'];
  const VAL = { type: 'type', guild: 'guild', substrate: 'substrate', oxygen: 'oxygen', temp: 'temp', habitat: 'habitat', form: 'form' };
  const seedOf = id => { let h = 7; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  // Koloniefarbe ist Deko, kein Hinweis – sonst wäre die Gildengruppe gratis verraten
  const PALETTE = ['#7be3a0', '#ffd166', '#ff8fa3', '#6ad0ff', '#c9a26b', '#b88bff',
    '#5ff2e0', '#ff9f45', '#9fe6c1', '#e8c37a', '#ff6b8a', '#8ed1fc'];
  const colorOf = m => PALETTE[seedOf(m.id) % PALETTE.length];

  let lastRowCount = 0, selIdx = 0, suggestions = [];

  /* ---------------- Kopfzeile & Tagesleiste ---------------- */
  function renderTop() {
    const S = G.S, lv = G.level();
    $('lvlNum').textContent = lv.n;
    $('lvlTitle').textContent = lv.title;
    $('xpFill').style.width = (lv.frac * 100).toFixed(1) + '%';
    $('pillLevel').title = T('xpLeft', S.xp, lv.toNext, lv.n + 1);
    $('streakNum').textContent = S.streak;
    $('tokenNum').textContent = S.tokens;
    $('pillTokens').classList.toggle('glow', S.tokens > 0);
    $('codexNum').textContent = Object.keys(S.discovered).length;
    $('codexTotal').textContent = '/' + D.MICROBES.length;
    const ap = Achievements.progress(S);
    $('achvNum').textContent = ap.done;
    $('achvTotal').textContent = '/' + ap.total;
    $('btnSound').textContent = S.sound ? '🔊' : '🔇';
  }

  function renderDay() {
    const day = G.ensureDay();
    const pips = [];
    const normal = day.runs.filter(r => !r.bonus && !r.carried);
    for (let i = 0; i < CFG.SAMPLES_PER_DAY; i++) {
      const r = normal[i];
      pips.push(pip(r, i + 1, false));
    }
    day.runs.filter(r => r.bonus || r.carried).forEach(r => pips.push(pip(r, '🎟', true)));
    $('samplePips').innerHTML = `<span class="samples-lbl">${esc(T('samplesToday'))}</span>` + pips.join('');
    const m = G.S.meter;
    $('meterTrack').innerHTML = Array.from({ length: CFG.TOKEN_EVERY }, (_, i) => `<i class="${i < m ? 'on' : ''}"></i>`).join('');
    $('meterTxt').textContent = `${m}/${CFG.TOKEN_EVERY}`;
    $('meterTrack').parentElement.classList.toggle('almost', m === CFG.TOKEN_EVERY - 1);
  }
  function pip(r, label, bonus) {
    const st = !r ? 'free' : r.status;
    const ico = st === 'won' ? '✓' : st === 'lost' ? '☣' : st === 'active' ? '🧫' : label;
    const tt = st === 'won' ? T('pipWon') : st === 'lost' ? T('pipLost') : st === 'active' ? T('pipActive') : T('pipFree');
    return `<span class="pip ${st}${bonus ? ' bonus' : ''}" title="${tt}">${ico}</span>`;
  }

  /* ---------------- Labor ---------------- */
  function viewRun() {
    const day = G.ensureDay();
    return G.current() || day.runs[day.runs.length - 1] || null;
  }

  function render() {
    renderTop();
    renderDay();
    const run = viewRun();
    const active = !!(run && run.status === 'active');
    $('lab').classList.toggle('is-active', active);
    $('guessBox').hidden = !active;
    $('testBox').hidden = !active;
    renderIdle(run);

    if (!run) {
      Dish.set({ mode: 'idle', tests: [], cracks: 0, growth: 0 });
      $('dishLabel').textContent = T('dishNone');
      $('intCells').innerHTML = cells(CFG.INTEGRITY);
      $('hints').innerHTML = '';
      $('gridBody').innerHTML = '';
      $('gridEmpty').hidden = false;
      lastRowCount = 0;
      return;
    }
    const t = G.byId[run.target];
    const tests = run.actions.filter(a => a.k === 't');
    Dish.set({
      seed: seedOf(t.id), color: colorOf(t), mode: run.status === 'active' ? 'active' : run.status,
      growth: (CFG.INTEGRITY - run.integ) / CFG.INTEGRITY,
      cracks: run.integ <= 3 ? 4 - run.integ : 0, tests,
    });
    $('dishLabel').innerHTML = run.status === 'won' ? T('dishWon', esc(t.name))
      : run.status === 'lost' ? T('dishLost', esc(t.name))
      : T('dishUnknown', run.idx + 1, run.bonus ? T('dishBonus') : '');
    $('intCells').innerHTML = cells(run.integ);
    $('intCells').parentElement.classList.toggle('danger', run.integ <= 2 && active);

    const hs = G.hints(run);
    const nMax = G.HINT_CATS.length;
    $('hints').innerHTML = `<span class="hint-head">${T('hintsHead', G.hintCount(run), nMax)}</span>` + hs.map(h => {
      if (h.locked) return `<span class="hint locked"><small>${esc(T('hintNext'))}</small>${esc(T('hintAfter'))}</span>`;
      const f = h.filter ? ` data-act="hintfilter" data-f="${esc(JSON.stringify(h.filter))}" title="${esc(T('hintLookup'))}"` : '';
      const tag = h.filter ? 'button' : 'span';
      return `<${tag} class="hint fresh${h.filter ? ' can' : ''}"${f}><small>${esc(I18N.cat(h.k))}</small>${esc(h.v)}${h.filter ? '<i class="mag">🔎</i>' : ''}</${tag}>`;
    }).join('');

    // Teststreifen
    const testWord = r => r === 'strong' ? T('testStrong') : r === 'weak' ? T('testWeak') : T('testNone');
    $('testList').innerHTML = tests.map(a => `<span class="tchip ${a.r}">${esc(V(a.s))} · ${esc(testWord(a.r))}</span>`).join('');
    fillTestSelect(tests.map(a => a.s));

    // Tabelle
    const rows = run.actions.filter(a => a.k === 'g');
    $('gridEmpty').hidden = rows.length > 0;
    const fresh = rows.length > lastRowCount;
    $('gridBody').innerHTML = rows.slice().reverse().map((a, i) => row(G.byId[a.id], t, fresh && i === 0)).join('');
    lastRowCount = rows.length;
  }

  const cells = n => Array.from({ length: CFG.INTEGRITY }, (_, i) => `<i class="${i < n ? 'ok' : 'gone'}"></i>`).join('');

  function row(g, t, animate) {
    const c = G.compare(g, t);
    const tds = COLS.map((k, i) => {
      let v = g[VAL[k]];
      if (k === 'temp' && c.temp.dir) v += c.temp.dir === 'up' ? ' ↑' : ' ↓';
      return `<td class="c ${c[k].s}${animate ? ' flip' : ''}" style="${animate ? `animation-delay:${i * 90}ms` : ''}">${esc(v)}</td>`;
    }).join('');
    return `<tr><th scope="row"><b>${esc(g.name)}</b><small>${esc(g.de)}</small></th>${tds}</tr>`;
  }

  function fillTestSelect(used) {
    const sel = $('testSel');
    const prev = sel.value;
    const groups = {};
    Object.entries(D.SUBSTRATES).forEach(([s, grp]) => (groups[grp] = groups[grp] || []).push(s));
    sel.innerHTML = Object.entries(groups).map(([grp, list]) =>
      `<optgroup label="${esc(V(grp))}">${list.map(s => `<option value="${esc(s)}"${used.includes(s) ? ' disabled' : ''}>${esc(V(s))}${used.includes(s) ? ' ✓' : ''}</option>`).join('')}</optgroup>`).join('');
    if (prev && !used.includes(prev)) sel.value = prev;
    if (sel.selectedOptions[0] && sel.selectedOptions[0].disabled) {
      const first = [...sel.options].find(o => !o.disabled); if (first) sel.value = first.value;
    }
  }

  /* ---------------- Ruhe-Panel (Start / Countdown) ---------------- */
  function renderIdle(run) {
    const idle = $('idle');
    if (G.current()) { idle.hidden = true; return; }
    idle.hidden = false;
    const left = G.samplesLeft(), tokens = G.S.tokens;
    const day = G.ensureDay();
    let html = '';
    const de = I18N.get() === 'de';
    if (left > 0) {
      html += `<div class="idle-cta"><h2>${esc(day.runs.length ? T('nextReady') : T('welcome'))}</h2>
        <p>${T('samplesLeft', left, CFG.SAMPLES_PER_DAY)}</p>
        <button class="btn primary big" data-act="start">${T('takeSample', day.runs.length + 1)}</button></div>`;
    } else if (tokens > 0) {
      const plural = tokens > 1 ? (de ? 'n' : 's') : '';
      html += `<div class="idle-cta"><h2>${esc(T('allUsed'))}</h2>
        <p>${T('haveTokens', tokens, plural)}</p>
        <button class="btn gold big" data-act="start">${T('useToken')}</button></div>`;
    } else {
      const rest = CFG.TOKEN_EVERY - G.S.meter;
      const suffix = rest === 1 ? (de ? '' : 'y') : (de ? 'en' : 'ies');
      html += `<div class="idle-cta"><h2>${esc(T('labClosed'))}</h2>
        <p>${esc(T('newSamplesIn'))}</p><div class="countdown" id="countdown">--:--:--</div>
        <p class="muted">${T('meterInfo', G.S.meter, CFG.TOKEN_EVERY, rest, suffix)}</p></div>`;
    }
    if (day.runs.some(r => r.status !== 'active')) {
      html += `<div class="idle-actions"><button class="btn" data-act="share">${T('shareBtn')}</button><button class="btn" data-act="codex">${T('codexBtn')}</button></div>`;
    }
    if (DEV) html += `<div class="idle-actions dev"><button class="btn" data-act="dev-day">Dev: neuer Tag</button><button class="btn" data-act="dev-token">Dev: +Gratis</button><button class="btn" data-act="dev-reset">Dev: Reset</button></div>`;
    idle.innerHTML = html;
    tickCountdown();
  }

  function tickCountdown() {
    const el = $('countdown');
    if (!el) return;
    const ms = G.msToMidnight();
    const h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60;
    el.textContent = [h, m, s].map(v => String(v).padStart(2, '0')).join(':');
    if (ms < 1500) setTimeout(render, 1600);
  }

  /* ---------------- Aktionen ---------------- */
  function start() {
    Sfx.unlock();
    const r = G.startSample();
    if (!r) return;
    Sfx.drip();
    lastRowCount = 0;
    render();
    $('dishWrap').classList.remove('pop'); void $('dishWrap').offsetWidth; $('dishWrap').classList.add('pop');
    setTimeout(() => $('guessInput').focus(), 50);
  }

  function doGuess(id) {
    Sfx.unlock();
    const res = G.guess(id);
    if (!res) return;
    if (res.dup) { toast(T('guessDup')); return; }
    closeSuggest();
    $('guessInput').value = '';
    after(res);
  }

  function doTest() {
    Sfx.unlock();
    const s = $('testSel').value;
    const res = G.test(s);
    if (!res) return;
    if (res.dup) { toast(T('testDup')); return; }
    if (res.result === 'strong') Sfx.near(6); else if (res.result === 'weak') Sfx.near(2); else Sfx.wrong();
    after(res);
  }

  function after(res) {
    render();
    if (res.cmp && !res.won) {
      const hits = COLS.filter(k => res.cmp[k].s === 'hit').length;
      COLS.forEach((k, i) => setTimeout(() => res.cmp[k].s === 'hit' ? Sfx.near(i) : res.cmp[k].s === 'near' ? Sfx.click() : null, i * 90));
      if (hits >= 5) toast(T('soNear'));
    }
    if (res.wrong || res.result) {
      Dish.bump(res.won === false ? 30 : 6);
      setTimeout(() => Sfx.grow(), 200);
      const run = viewRun();
      if (run && run.status === 'active' && run.integ <= 3) { setTimeout(() => Sfx.crack(), 350); document.body.classList.add('shake'); setTimeout(() => document.body.classList.remove('shake'), 400); }
      if (run && run.status === 'active' && run.integ === 1) toast(T('lastAction'), 'warn');
    }
    if (res.won === true) setTimeout(() => winSheet(res), 700);
    if (res.won === false) setTimeout(() => hazard(res), 500);
    if (res.achv && res.achv.length) announce(res.achv, res.won === false ? 2600 : 2000);
  }

  /* Freigeschaltete Errungenschaften nacheinander einblenden */
  function announce(list, delay) {
    list.forEach((a, i) => setTimeout(() => {
      const tier = Achievements.TIERS[a.tier];
      const el = document.createElement('div');
      el.className = 'toast achv';
      el.style.setProperty('--tc', tier.color);
      el.innerHTML = `<span class="ac-ico">${a.i}</span><span><small>${esc(T('achvToast', Achievements.tierName(a.tier)))}</small><b>${esc(Achievements.title(a))}</b></span>`;
      $('toasts').appendChild(el);
      Sfx.coin();
      setTimeout(() => el.classList.add('out'), 3200);
      setTimeout(() => el.remove(), 3700);
    }, delay + i * 900));
  }

  /* ---------------- Gewinn ---------------- */
  function winSheet(res) {
    const t = res.target, rar = D.RARITY[t.rarity];
    Sfx.win(t.rarity);
    confetti(t.rarity >= 4 ? 220 : 90, rar.color);
    const rewards = res.rewards.map(r =>
      r.kind === 'token' ? `<li class="rw token">${T('rwToken', esc(why(r.why)))}</li>`
      : r.kind === 'guild' ? `<li class="rw">${T('rwGuild', esc(V(r.name)), r.xp)}</li>`
      : `<li class="rw big">${T('rwGroup', esc(V(r.name)), r.xp)}</li>`).join('');
    openModal(`
      <div class="card rar${t.rarity}" style="--rar:${rar.color}">
        <div class="card-top"><span class="tag">${esc(res.isNew ? T('newFind') : T('againFind'))}</span><span class="rar-name">${'★'.repeat(t.rarity)} ${esc(V(rar.name))}</span></div>
        <canvas class="micro" id="microCv" width="160" height="160"></canvas>
        <h2 class="latin">${esc(t.name)}</h2>
        <p class="de">${esc(t.de)}</p>
        ${attrs(t)}
        <p class="fact">💡 ${esc(t.fact)}</p>
        ${res.perfect ? `<p class="perfect">${esc(T('perfectHit'))}</p>` : ''}
        <div class="xp-gain">+<span id="xpCount">0</span> XP</div>
        ${rewards ? `<ul class="rewards">${rewards}</ul>` : ''}
      </div>
      <div class="sheet-actions"><button class="btn" data-act="codex">${T('codexBtn')}</button><button class="btn primary" data-act="close">${esc(T('next'))}</button></div>`, 'win');
    Micro.draw($('microCv'), t, colorOf(t));
    countUp($('xpCount'), res.xp);
    if (res.rewards.some(r => r.kind === 'token')) setTimeout(() => Sfx.coin(), 600);
    if (res.levelUp) setTimeout(() => { Sfx.level(); toast(T('levelUp', res.levelUp.n, res.levelUp.title), 'gold'); }, 1100);
    renderTop();
  }

  /* Belohnungsgrund kommt aus game.js als deutscher Rohtext */
  function why(w) {
    const m = /^(\d+)\s+Entdeckungen$/.exec(w);
    if (m) return T('whyDiscoveries', m[1]);
    const s = /^(\d+)\s+Tage in Folge$/.exec(w);
    if (s) return T('whyStreak', s[1]);
    return w;
  }

  function attrs(t) {
    const rows = [[T('attrType'), esc(t.type)], [T('attrGuild'), `${esc(t.guild)} <small>(${esc(t.guildGroup)})</small>`],
      [T('attrSubstrate'), esc(t.substrate)], [T('attrOxygen'), esc(t.oxygen === '—' ? T('hostDepShort') : t.oxygen)],
      [T('attrTemp'), esc(t.temp)], [T('attrHabitat'), esc(t.habitat)], [T('attrForm'), esc(t.form)]];
    return `<dl class="attrs">${rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
  }

  function countUp(el, to) {
    const t0 = performance.now();
    const step = now => { const f = Math.min(1, (now - t0) / 900); el.textContent = Math.round(to * (1 - Math.pow(1 - f, 3))); if (f < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }

  /* ---------------- Biohazard (Game Over) ---------------- */
  function hazard(res) {
    const t = res.target;
    Sfx.crack();
    Sfx.siren();
    if (navigator.vibrate) navigator.vibrate([200, 100, 200, 100, 400]);
    $('hzReveal').innerHTML = `<p>${esc(T('hzEscaped'))}</p><b>${esc(t.name)}</b><small>${esc(t.de)} · ${esc(t.guild)}</small>
      ${res.rewards.length ? `<p class="hz-rw">${res.rewards.map(r => T('hzReward', esc(why(r.why)))).join('<br>')}</p>` : ''}
      <p class="hz-note">${esc(T('hzNote'))}</p>`;
    $('hazard').classList.add('on');
    $('hazard').setAttribute('aria-hidden', 'false');
    document.body.classList.add('alarm');
    setTimeout(() => $('hzBtn').focus(), 100);
  }
  function endHazard() {
    Sfx.stopSiren();
    $('hazard').classList.remove('on');
    $('hazard').setAttribute('aria-hidden', 'true');
    document.body.classList.remove('alarm');
    render();
  }

  /* ---------------- Codex ---------------- */
  function codex() {
    const S = G.S;
    const groups = {};
    D.MICROBES.forEach(m => (groups[m.deGuildGroup] = groups[m.deGuildGroup] || []).push(m));
    const total = D.MICROBES.length, found = Object.keys(S.discovered).length;
    const body = Object.entries(groups).map(([grp, list]) => {
      const got = list.filter(m => S.discovered[m.id]).length;
      const tiles = list.map(m => {
        if (S.discovered[m.id]) return `<button class="tile rar${m.rarity}" data-act="detail" data-id="${m.id}" style="--rar:${D.RARITY[m.rarity].color}"><b>${esc(m.name)}</b><small>${esc(m.guild)}</small></button>`;
        return `<div class="tile locked${S.escaped[m.id] ? ' escaped' : ''}" title="${esc(S.escaped[m.id] ? T('tileEscaped') : T('tileUnknown'))}"><b>${S.escaped[m.id] ? '☣ ' : ''}???</b><small>${esc(m.guild)}</small></div>`;
      }).join('');
      return `<section class="cx-group" style="--gc:${D.GROUP_COLORS[grp]}">
        <h3><i></i>${esc(V(grp))}<span>${got}/${list.length}${S.groupsDone[grp] ? ' 🏆' : ''}</span></h3>
        <div class="cx-bar"><i style="width:${(got / list.length * 100).toFixed(1)}%"></i></div>
        <div class="tiles">${tiles}</div></section>`;
    }).join('');
    openModal(`<h2>${T('codexHead', found, total, (found / total * 100).toFixed(1))}</h2>
      <p class="muted">${esc(T('codexIntro'))}</p>
      <div class="cx-bar main"><i style="width:${(found / total * 100).toFixed(1)}%"></i></div>
      <div class="codex">${body}</div>
      <div class="sheet-actions"><button class="btn" data-act="book">${T('bookBtn')}</button><button class="btn" data-act="achv">${T('achvBtn')}</button><button class="btn primary" data-act="close">${esc(T('close'))}</button></div>`, 'wide');
  }

  const dateStr = d => (I18N.get() === 'de' ? String(d).split('-').reverse().join('.') : String(d));

  function detail(id) {
    const m = G.byId[id], rar = D.RARITY[m.rarity], d = G.S.discovered[id];
    openModal(`<div class="card rar${m.rarity}" style="--rar:${rar.color}">
        <div class="card-top"><span class="tag">${esc(T('foundOn', dateStr(d.d)))}</span><span class="rar-name">${'★'.repeat(m.rarity)} ${esc(V(rar.name))}</span></div>
        <canvas class="micro" id="microCv" width="160" height="160"></canvas>
        <h2 class="latin">${esc(m.name)}</h2><p class="de">${esc(m.de)}</p>
        ${attrs(m)}<p class="fact">💡 ${esc(m.fact)}</p></div>
      <div class="sheet-actions"><button class="btn" data-act="codex">${T('back')}</button><button class="btn primary" data-act="close">${esc(T('close'))}</button></div>`, 'win');
    Micro.draw($('microCv'), m, colorOf(m));
  }

  /* ---------------- Errungenschaften ---------------- */
  function achievements() {
    const S = G.S, p = Achievements.progress(S);
    const byTier = { 1: [], 2: [], 3: [], 4: [] };
    Achievements.LIST.forEach(a => byTier[a.tier].push(a));
    const body = [4, 3, 2, 1].map(tier => {
      const tr = Achievements.TIERS[tier];
      const items = byTier[tier].map(a => {
        const st = Achievements.state(a, S);
        const when = S.achv && S.achv[a.id];
        const hide = a.secret && !st.cur;   // geheime Errungenschaft erst nach dem Fund zeigen
        return `<li class="ac ${st.done ? 'done' : ''}${hide ? ' hidden-ac' : ''}" style="--tc:${tr.color}">
          <span class="ac-ico">${st.done ? a.i : hide ? '❔' : '🔒'}</span>
          <span class="ac-txt"><b>${esc(hide ? T('secretAchv') : Achievements.title(a))}</b><small>${esc(hide ? T('secretAchvD') : Achievements.desc(a))}</small>
            <span class="ac-bar"><i style="width:${(st.frac * 100).toFixed(1)}%"></i></span></span>
          <span class="ac-num">${st.done ? (when ? esc(dateStr(when)) : '✓') : hide ? '???' : `${st.cur}/${a.goal}`}</span>
        </li>`;
      }).join('');
      const done = byTier[tier].filter(a => S.achv && S.achv[a.id]).length;
      return `<section class="ac-group"><h3 style="--tc:${tr.color}"><i></i>${esc(Achievements.tierName(tier))}<span>${done}/${byTier[tier].length}</span></h3><ul class="ac-list">${items}</ul></section>`;
    }).join('');
    openModal(`<h2>${T('achvHead', p.done, p.total)}</h2>
      <div class="cx-bar main"><i style="width:${(p.done / p.total * 100).toFixed(1)}%"></i></div>
      ${body}
      <div class="sheet-actions"><button class="btn" data-act="book">${T('bookBtn')}</button><button class="btn primary" data-act="close">${esc(T('close'))}</button></div>`, 'wide');
  }

  /* ---------------- Anleitung & Statistik ---------------- */
  function help() {
    const swatches = Object.entries(D.GROUP_COLORS).map(([k, c]) => `<span class="sw"><i style="background:${c}"></i>${esc(V(k))}</span>`).join('');
    openModal(`<h2>${esc(T('helpHead'))}</h2>
      <ol class="howto">
        <li>${T('help1', CFG.SAMPLES_PER_DAY)}</li>
        <li>${T('help2')}</li>
        <li>${T('help3')}</li>
        <li>${T('help4')}</li>
        <li>${T('help5')}</li>
      </ol>
      <p class="muted">${esc(T('helpGroups'))}</p>
      <div class="swatches">${swatches}</div>
      <ul class="howto plain">
        <li>${T('helpToken', CFG.TOKEN_EVERY, CFG.STREAK_TOKEN_EVERY, CFG.TOKEN_MAX)}</li>
        <li>${T('helpXp')}</li>
        <li>${T('helpSets')}</li>
        <li>${T('helpGoal', D.MICROBES.length)}</li>
        <li>${T('helpBook', D.MICROBES.length)}</li>
        <li>${T('helpAchv', Achievements.LIST.length)}</li>
      </ul>
      <div class="sheet-actions"><button class="btn primary" data-act="close">${esc(T('helpGo'))}</button></div>`);
  }

  function stats() {
    const S = G.S, s = S.stats;
    openModal(`<h2>${esc(T('statsHead'))}</h2>
      <div class="stats">
        <div><b>${S.streak}</b><small>${esc(T('statStreak'))}</small></div>
        <div><b>${S.best}</b><small>${esc(T('statBest'))}</small></div>
        <div><b>${s.wins}</b><small>${esc(T('statWins'))}</small></div>
        <div><b>${s.losses}</b><small>${esc(T('statLosses'))}</small></div>
        <div><b>${s.perfect}</b><small>${esc(T('statPerfect'))}</small></div>
        <div><b>${S.xp}</b><small>${esc(T('statXp'))}</small></div>
      </div>
      <div class="sheet-actions"><button class="btn primary" data-act="close">${esc(T('close'))}</button></div>`);
  }

  /* ---------------- Modal / Toast / Konfetti ---------------- */
  function openModal(html, cls = '') {
    $('sheet').className = 'sheet ' + cls;
    $('sheet').innerHTML = html;
    $('modal').classList.add('on');
    $('modal').setAttribute('aria-hidden', 'false');
  }
  function closeModal() {
    $('modal').classList.remove('on');
    $('modal').setAttribute('aria-hidden', 'true');
    render();
  }

  function toast(msg, kind = '') {
    const el = document.createElement('div');
    el.className = 'toast ' + kind;
    el.textContent = msg;
    $('toasts').appendChild(el);
    setTimeout(() => el.classList.add('out'), 2400);
    setTimeout(() => el.remove(), 2900);
  }

  const fx = $('fx'), fg = fx.getContext('2d');
  let parts = [], fxOn = false;
  function confetti(n, color) {
    fx.width = innerWidth; fx.height = innerHeight;
    const cols = [color, '#5ff2a0', '#ffe15a', '#ff6b8a', '#6ad0ff', '#ffffff'];
    for (let i = 0; i < n; i++) parts.push({
      x: innerWidth / 2, y: innerHeight * 0.4, vx: (Math.random() - 0.5) * 16, vy: -Math.random() * 15 - 3,
      r: 3 + Math.random() * 5, c: cols[i % cols.length], a: Math.random() * 6, va: (Math.random() - 0.5) * 0.4, life: 1,
      round: Math.random() < 0.4,
    });
    if (!fxOn) { fxOn = true; requestAnimationFrame(fxLoop); }
  }
  function fxLoop() {
    fg.clearRect(0, 0, fx.width, fx.height);
    parts = parts.filter(p => p.life > 0);
    parts.forEach(p => {
      p.vy += 0.35; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.a += p.va; p.life -= 0.008;
      fg.save(); fg.globalAlpha = Math.max(0, p.life); fg.translate(p.x, p.y); fg.rotate(p.a); fg.fillStyle = p.c;
      if (p.round) { fg.beginPath(); fg.arc(0, 0, p.r * 0.7, 0, 7); fg.fill(); } else fg.fillRect(-p.r, -p.r / 2, p.r * 2, p.r);
      fg.restore();
    });
    if (parts.length) requestAnimationFrame(fxLoop); else { fxOn = false; fg.clearRect(0, 0, fx.width, fx.height); }
  }

  async function share() {
    const txt = G.shareText();
    try { await navigator.clipboard.writeText(txt); toast(T('copied')); }
    catch (e) { openModal(`<h2>${esc(T('result'))}</h2><textarea class="share" readonly>${esc(txt)}</textarea><div class="sheet-actions"><button class="btn primary" data-act="close">${esc(T('close'))}</button></div>`); }
  }

  /* ---------------- Vorschläge (Autocomplete) ---------------- */
  function updateSuggest() {
    const run = G.current();
    const q = $('guessInput').value;
    const used = new Set(run ? run.actions.filter(a => a.k === 'g').map(a => a.id) : []);
    suggestions = G.search(q, used);
    selIdx = 0;
    const ul = $('suggest');
    if (!suggestions.length) { ul.classList.remove('on'); ul.innerHTML = q.trim() ? `<li class="none">${esc(T('noMatch'))}</li>` : ''; if (q.trim()) ul.classList.add('on'); return; }
    ul.innerHTML = suggestions.map((m, i) => `<li role="option" data-id="${m.id}" class="${i === 0 ? 'sel' : ''}">
      <b>${esc(m.name)}</b><small>${esc(m.de)} · ${esc(m.type)}</small>${G.S.discovered[m.id] ? '<em>✓</em>' : ''}</li>`).join('');
    ul.classList.add('on');
  }
  function moveSel(d) {
    if (!suggestions.length) return;
    selIdx = (selIdx + d + suggestions.length) % suggestions.length;
    [...$('suggest').children].forEach((li, i) => li.classList.toggle('sel', i === selIdx));
  }
  function closeSuggest() { $('suggest').classList.remove('on'); }

  /* ---------------- Ereignisse ---------------- */
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const act = b.dataset.act;
    if (act !== 'close') Sfx.click();
    if (act === 'start') start();
    else if (act === 'share') share();
    else if (act === 'codex') codex();
    else if (act === 'book') Book.open(G.S);
    else if (act === 'hintfilter') { try { Book.openWith(G.S, JSON.parse(b.dataset.f)); } catch (err) { Book.open(G.S); } }
    else if (act === 'achv') achievements();
    else if (act === 'detail') detail(b.dataset.id);
    else if (act === 'close') closeModal();
    else if (act === 'dev-day') { G.dev.newDay(); render(); }
    else if (act === 'dev-token') { G.dev.give(1); render(); }
    else if (act === 'dev-reset') { if (confirm('Spielstand wirklich löschen?')) { G.dev.reset(); render(); } }
  });

  $('guessInput').addEventListener('input', updateSuggest);
  $('guessInput').addEventListener('focus', () => { if ($('guessInput').value) updateSuggest(); });
  $('guessInput').addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); moveSel(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); moveSel(-1); }
    else if (e.key === 'Enter') { e.preventDefault(); if (suggestions[selIdx]) doGuess(suggestions[selIdx].id); }
    else if (e.key === 'Escape') closeSuggest();
  });
  $('suggest').addEventListener('mousedown', e => {
    const li = e.target.closest('li[data-id]');
    if (li) { e.preventDefault(); doGuess(li.dataset.id); }
  });
  $('guessInput').addEventListener('blur', () => setTimeout(closeSuggest, 120));
  $('guessBtn').addEventListener('click', () => { if (suggestions[selIdx]) doGuess(suggestions[selIdx].id); else { updateSuggest(); toast(T('guessPick')); } });
  $('testBtn').addEventListener('click', doTest);
  $('hzBtn').addEventListener('click', endHazard);
  $('modal').addEventListener('click', e => { if (e.target === $('modal')) closeModal(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && $('modal').classList.contains('on')) closeModal();
    if (e.key === 'Escape' && $('hazard').classList.contains('on')) endHazard();
  });

  /* ---------------- Geheimer Knopf ----------------
     Versteckt im Fußzeilen-Punkt; Tastencode "agar" tut dasselbe. */
  function secretPress() {
    Sfx.unlock();
    const res = G.secret();
    if (!res.ok) { toast(T('secretUsed')); Sfx.wrong(); return; }
    Sfx.coin(); confetti(60, '#ffd23f');
    toast(res.first ? T('secretFound') : T('secretAgain'), 'gold');
    if (res.achv && res.achv.length) announce(res.achv, 1400);
    render();
    if (!G.current()) setTimeout(start, 700);
  }
  $('secret').addEventListener('click', secretPress);
  let code = '';
  document.addEventListener('keydown', e => {
    const el = e.target;
    if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey) return;
    if (el instanceof Element && el.closest('input, textarea, select')) return;
    code = (code + e.key.toLowerCase()).slice(-4);
    if (code === 'agar') { code = ''; secretPress(); }
  });

  $('btnHelp').addEventListener('click', help);
  $('btnBook').addEventListener('click', () => Book.open(G.S));
  $('pillAchv').addEventListener('click', achievements);
  $('pillCodex').addEventListener('click', codex);
  $('pillStreak').addEventListener('click', stats);
  $('pillLevel').addEventListener('click', stats);
  $('pillTokens').addEventListener('click', () => toast(T('tokenToast', G.S.tokens, G.S.meter, CFG.TOKEN_EVERY)));
  $('btnSound').addEventListener('click', () => { G.S.sound = !G.S.sound; Sfx.on = G.S.sound; G.save(); renderTop(); });
  $('brand').addEventListener('click', e => { e.preventDefault(); });

  let shownDay = G.dayKey();
  setInterval(() => {
    tickCountdown();
    if (G.dayKey() !== shownDay) { shownDay = G.dayKey(); render(); toast(T('newDay'), 'gold'); }
  }, 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) render(); });

  /* ---------------- Sprache ----------------
     Alles, was fest im HTML steht, wird hier gesetzt; der Rest kommt aus render(). */
  function applyStatic() {
    const lang = I18N.get();
    document.documentElement.lang = lang;
    document.title = 'Germle – ' + (lang === 'de' ? 'Das tägliche Mikroben-Labor' : 'The Daily Microbe Lab');
    const md = document.querySelector('meta[name=description]');
    if (md) md.setAttribute('content', T('metaDesc'));
    $('tagline').textContent = T('tagline');
    $('pillLevel').setAttribute('title', T('lvlTitle'));
    $('pillStreak').title = T('streakTitle');
    $('pillTokens').title = T('tokensTitle');
    $('pillCodex').title = T('codexTitle');
    $('pillAchv').title = T('achvTitle');
    $('btnBook').title = $('btnBook').ariaLabel = T('bookTitle');
    $('btnHelp').title = $('btnHelp').ariaLabel = T('helpTitle');
    $('btnSound').title = T('soundTitle');
    $('btnLang').title = T('langTitle');
    $('langNow').textContent = lang.toUpperCase();
    $('langOther').textContent = lang === 'de' ? 'EN' : 'DE';
    $('meterLbl').textContent = T('freeSample');
    $('meterBox').title = T('freeHint');
    $('intLbl').textContent = T('integrity');
    $('integrityBox').setAttribute('aria-label', T('integrity'));
    $('dish').setAttribute('aria-label', T('dishLabel'));
    $('testLabel').textContent = T('testLabel');
    $('testBtn').innerHTML = `${esc(T('testApply'))} <small>−1</small>`;
    $('guessInput').placeholder = T('guessPlaceholder');
    $('guessInput').setAttribute('aria-label', T('guessAria'));
    $('guessBtn').textContent = T('guessBtn');
    $('gridHead').innerHTML = [T('colMicrobe'), T('colType'), T('colGuild'), T('colSubstrate'),
      T('colOxygen'), T('colTemp'), T('colHabitat'), T('colForm')].map(h => `<th>${esc(h)}</th>`).join('');
    $('gridEmpty').textContent = T('gridEmpty');
    $('legend').innerHTML = `<span><i class="c hit"></i>${esc(T('legHit'))}</span>
      <span><i class="c near"></i>${esc(T('legNear'))}</span>
      <span><i class="c miss"></i>${esc(T('legMiss'))}</span>
      <span>${esc(T('legTemp'))}</span>`;
    $('playleLink').innerHTML = T('morePlayle');
    $('disclaimer').textContent = T('disclaimer');
    $('secret').setAttribute('aria-label', T('secretAria'));
    $('hzTitle').textContent = T('hzTitle');
    $('hzSub').textContent = T('hzSub');
    $('hzBtn').textContent = T('hzBtn');
  }

  function switchLang() {
    I18N.toggle();
    Book.reset();                 // Filterwerte sind sprachabhängig
    lastRowCount = 0;             // Tabelle ohne Aufdeck-Animation neu zeichnen
    applyStatic();
    if ($('modal').classList.contains('on')) closeModal();
    render();
    Sfx.click();
  }
  $('btnLang').addEventListener('click', switchLang);

  /* ---------------- Start ---------------- */
  Sfx.on = G.S.sound;
  applyStatic();
  Book.init(openModal);
  Dish.init($('dish'));
  // Nachrüsten: Errungenschaften, die ein alter Spielstand schon erfüllt
  const pending = Achievements.check(G.S);
  if (pending.length) G.save();
  render();
  if (pending.length && G.S.seenHelp) announce(pending, 900);
  if (!G.S.seenHelp) { G.S.seenHelp = true; G.save(); help(); }
  if (DEV) window.germle = G;
})();
