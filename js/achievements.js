/* ==========================================================================
   Germle – Errungenschaften / Achievements (DE · EN)
   Titel und Beschreibung je [de, en]; p(S) liefert den Fortschritt 0..goal.
   ========================================================================== */
'use strict';

const Achievements = (() => {
  const D = GERMLE_DATA;
  const M = D.MICROBES;

  const countType = (S, t) => M.filter(m => m.typeCode === t && S.discovered[m.id]).length;
  const countWhere = (S, f) => M.filter(m => f(m) && S.discovered[m.id]).length;
  const found = S => Object.keys(S.discovered).length;
  /* Gruppen über die deutschen Schlüssel zählen – sprachunabhängig */
  const inGroup = g => m => m.deGuildGroup === g;
  const nGroup = g => M.filter(inGroup(g)).length;
  /* Wie viele Karten der genannten Ausführungen insgesamt gezogen wurden */
  const countEd = (S, keys) => Object.values(S.cards || {}).reduce((s, c) => s + keys.reduce((t, k) => t + ((c.aus && c.aus[k]) || 0), 0), 0);

  /* tier: 1 Bronze, 2 Silber, 3 Gold, 4 Platin */
  const LIST = [
    // --- Einstieg ---
    { id: 'first', t: ['Erster Ausstrich', 'First Streak Plate'], d: ['Bestimme deine erste Mikrobe.', 'Identify your first microbe.'], i: '🧫', tier: 1, goal: 1, p: S => found(S) },
    { id: 'ten', t: ['Laborroutine', 'Lab Routine'], d: ['Entdecke 10 Mikroben.', 'Discover 10 microbes.'], i: '🔬', tier: 1, goal: 10, p: S => found(S) },
    { id: 'fifty', t: ['Sammlung im Aufbau', 'Growing Collection'], d: ['Entdecke 50 Mikroben.', 'Discover 50 microbes.'], i: '📚', tier: 2, goal: 50, p: S => found(S) },
    { id: 'hundred', t: ['Hundert Kulturen', 'A Hundred Cultures'], d: ['Entdecke 100 Mikroben.', 'Discover 100 microbes.'], i: '💯', tier: 2, goal: 100, p: S => found(S) },
    { id: 'half', t: ['Halbzeit', 'Halfway'], d: [`Entdecke die Hälfte aller ${M.length} Mikroben.`, `Discover half of all ${M.length} microbes.`], i: '🌓', tier: 3, goal: Math.ceil(M.length / 2), p: S => found(S) },
    { id: 'all', t: ['Vollständiges Lexikon', 'Complete Encyclopedia'], d: ['Entdecke jede einzelne Mikrobe.', 'Discover every single microbe.'], i: '🏆', tier: 4, goal: M.length, p: S => found(S) },

    // --- Reiche ---
    { id: 'bact25', t: ['Bakteriologie', 'Bacteriology'], d: ['Entdecke 25 Bakterien.', 'Discover 25 bacteria.'], i: '🦠', tier: 1, goal: 25, p: S => countType(S, 'B') },
    { id: 'bactall', t: ['Bakterienmeister:in', 'Master of Bacteria'], d: ['Entdecke alle Bakterien.', 'Discover every bacterium.'], i: '🦠', tier: 4, goal: M.filter(m => m.typeCode === 'B').length, p: S => countType(S, 'B') },
    { id: 'arch5', t: ['Urzeit-Jäger:in', 'Ancient Hunter'], d: ['Entdecke 5 Archaeen.', 'Discover 5 archaea.'], i: '🏺', tier: 1, goal: 5, p: S => countType(S, 'A') },
    { id: 'archall', t: ['Archaeologie', 'Archaeology'], d: ['Entdecke alle Archaeen.', 'Discover every archaeon.'], i: '🏺', tier: 3, goal: M.filter(m => m.typeCode === 'A').length, p: S => countType(S, 'A') },
    { id: 'fung15', t: ['Mykologie-Kurs', 'Mycology Course'], d: ['Entdecke 15 Pilze.', 'Discover 15 fungi.'], i: '🍄', tier: 1, goal: 15, p: S => countType(S, 'P') },
    { id: 'fungall', t: ['Pilzkenner:in', 'Fungus Expert'], d: ['Entdecke alle Pilze.', 'Discover every fungus.'], i: '🍄', tier: 4, goal: M.filter(m => m.typeCode === 'P').length, p: S => countType(S, 'P') },
    { id: 'vir15', t: ['Virologie-Praktikum', 'Virology Lab Course'], d: ['Entdecke 15 Viren.', 'Discover 15 viruses.'], i: '🧬', tier: 1, goal: 15, p: S => countType(S, 'V') },
    { id: 'virall', t: ['Virolog:in', 'Virologist'], d: ['Entdecke alle Viren.', 'Discover every virus.'], i: '🧬', tier: 4, goal: M.filter(m => m.typeCode === 'V').length, p: S => countType(S, 'V') },
    { id: 'quartet', t: ['Vier Reiche', 'Four Kingdoms'], d: ['Entdecke mindestens je ein Bakterium, Archaeon, einen Pilz und ein Virus.', 'Discover at least one bacterium, archaeon, fungus and virus.'], i: '🀄', tier: 2, goal: 4, p: S => ['B', 'A', 'P', 'V'].filter(t => countType(S, t) > 0).length },

    // --- Gilden & Kreisläufe ---
    { id: 'guild1', t: ['Erste Gilde', 'First Guild'], d: ['Vervollständige eine Gilde.', 'Complete one guild.'], i: '🏅', tier: 1, goal: 1, p: S => Object.keys(S.guildsDone).length },
    { id: 'guild10', t: ['Gildenrat', 'Guild Council'], d: ['Vervollständige 10 Gilden.', 'Complete 10 guilds.'], i: '🏅', tier: 2, goal: 10, p: S => Object.keys(S.guildsDone).length },
    { id: 'guildall', t: ['Gildenmeister:in', 'Guild Master'], d: ['Vervollständige alle Gilden.', 'Complete every guild.'], i: '🎖️', tier: 4, goal: new Set(M.map(m => m.deGuild)).size, p: S => Object.keys(S.guildsDone).length },
    { id: 'group1', t: ['Erster Kreislauf', 'First Cycle'], d: ['Vervollständige eine ganze Gildengruppe.', 'Complete a whole guild group.'], i: '♻️', tier: 2, goal: 1, p: S => Object.keys(S.groupsDone).length },
    { id: 'nitro', t: ['Stickstoffkreislauf', 'Nitrogen Cycle'], d: ['Entdecke alle Mikroben der Gruppe Stickstoff.', 'Discover every microbe in the nitrogen group.'], i: '💨', tier: 3, goal: nGroup('Stickstoff'), p: S => countWhere(S, inGroup('Stickstoff')) },
    { id: 'sulfur', t: ['Schwefelkreislauf', 'Sulfur Cycle'], d: ['Entdecke alle Mikroben der Gruppe Schwefel.', 'Discover every microbe in the sulfur group.'], i: '🌋', tier: 3, goal: nGroup('Schwefel'), p: S => countWhere(S, inGroup('Schwefel')) },
    { id: 'iron', t: ['Eisenzeit', 'Iron Age'], d: ['Entdecke alle Mikroben der Gruppe Eisen & Metalle.', 'Discover every microbe in the iron & metals group.'], i: '⛏️', tier: 3, goal: nGroup('Eisen & Metalle'), p: S => countWhere(S, inGroup('Eisen & Metalle')) },
    { id: 'methane', t: ['Sumpfgas', 'Swamp Gas'], d: ['Entdecke alle Mikroben der Gruppe Methan & Gase.', 'Discover every microbe in the methane & gases group.'], i: '🔥', tier: 3, goal: nGroup('Methan & Gase'), p: S => countWhere(S, inGroup('Methan & Gase')) },
    { id: 'light', t: ['Photosynthese', 'Photosynthesis'], d: ['Entdecke alle lichtnutzenden Mikroben.', 'Discover every light-using microbe.'], i: '☀️', tier: 3, goal: nGroup('Licht'), p: S => countWhere(S, inGroup('Licht')) },
    { id: 'ferment', t: ['Gärkeller', 'Fermentation Cellar'], d: ['Entdecke alle Mikroben der Gruppe Gärung.', 'Discover every microbe in the fermentation group.'], i: '🍺', tier: 3, goal: nGroup('Gärung'), p: S => countWhere(S, inGroup('Gärung')) },
    { id: 'symbio', t: ['Gute Nachbarn', 'Good Neighbours'], d: ['Entdecke alle Symbionten.', 'Discover every symbiont.'], i: '🤝', tier: 3, goal: nGroup('Symbiose'), p: S => countWhere(S, inGroup('Symbiose')) },
    { id: 'extremo', t: ['Grenzgänger:in', 'Edge Walker'], d: ['Entdecke alle Extremophilen.', 'Discover every extremophile.'], i: '🧊', tier: 3, goal: nGroup('Extremophile'), p: S => countWhere(S, inGroup('Extremophile')) },
    { id: 'wood', t: ['Totholz', 'Deadwood'], d: ['Entdecke alle Mikroben der Gruppe Holz & Fäule.', 'Discover every microbe in the wood & rot group.'], i: '🪵', tier: 3, goal: nGroup('Holz & Fäule'), p: S => countWhere(S, inGroup('Holz & Fäule')) },

    // --- Nährböden & Lebensräume ---
    { id: 'subs10', t: ['Nährbodenkunde', 'Substrate Studies'], d: ['Entdecke Mikroben mit 10 verschiedenen Nährböden.', 'Discover microbes using 10 different substrates.'], i: '🧪', tier: 2, goal: 10, p: S => new Set(M.filter(m => S.discovered[m.id]).map(m => m.deSubstrate)).size },
    { id: 'subsall', t: ['Alles verwertbar', 'Everything Is Food'], d: ['Entdecke zu jeder Nährbodengruppe mindestens eine Mikrobe.', 'Discover at least one microbe from every substrate group.'], i: '🥣', tier: 3, goal: new Set(Object.values(D.SUBSTRATES)).size, p: S => new Set(M.filter(m => S.discovered[m.id]).map(m => m.deSubstrateGroup)).size },
    { id: 'habitats', t: ['Weltreisende', 'World Traveller'], d: ['Entdecke Mikroben aus jedem Lebensraum-Typ.', 'Discover microbes from every habitat type.'], i: '🗺️', tier: 3, goal: new Set(Object.values(D.HABITATS)).size, p: S => new Set(M.filter(m => S.discovered[m.id]).map(m => m.deHabitatGroup)).size },
    { id: 'anaerob', t: ['Ohne Luft', 'Without Air'], d: ['Entdecke 20 anaerobe Mikroben.', 'Discover 20 anaerobic microbes.'], i: '🚫', tier: 2, goal: 20, p: S => countWhere(S, m => m.deOxygen === 'anaerob') },
    { id: 'hyper', t: ['Kochfest', 'Boil-Proof'], d: ['Entdecke 10 hyperthermophile Mikroben.', 'Discover 10 hyperthermophilic microbes.'], i: '♨️', tier: 2, goal: 10, p: S => countWhere(S, m => m.deTemp === 'hyperthermophil') },
    { id: 'psychro', t: ['Eiskalt', 'Ice Cold'], d: ['Entdecke 8 psychrophile Mikroben.', 'Discover 8 psychrophilic microbes.'], i: '❄️', tier: 2, goal: 8, p: S => countWhere(S, m => m.deTemp === 'psychrophil') },
    { id: 'sediment', t: ['Im Schlamm', 'In the Mud'], d: ['Entdecke 15 Mikroben aus Sediment.', 'Discover 15 microbes from sediment.'], i: '🪸', tier: 2, goal: 15, p: S => countWhere(S, m => m.deHabitat === 'Sediment') },
    { id: 'forms', t: ['Formenlehre', 'Morphology'], d: ['Entdecke 15 verschiedene Zell- oder Virionformen.', 'Discover 15 different cell or virion shapes.'], i: '🔷', tier: 2, goal: 15, p: S => new Set(M.filter(m => S.discovered[m.id]).map(m => m.deForm)).size },

    // --- Seltenheit ---
    { id: 'rare5', t: ['Glücksgriff', 'Lucky Find'], d: ['Entdecke 5 seltene Mikroben (★★★ oder besser).', 'Discover 5 rare microbes (★★★ or better).'], i: '💎', tier: 2, goal: 5, p: S => countWhere(S, m => m.rarity >= 3) },
    { id: 'epic5', t: ['Epische Kultur', 'Epic Culture'], d: ['Entdecke 5 epische Mikroben (★★★★).', 'Discover 5 epic microbes (★★★★).'], i: '🟣', tier: 3, goal: 5, p: S => countWhere(S, m => m.rarity === 4) },
    { id: 'legend1', t: ['Legende im Glas', 'Legend in a Jar'], d: ['Entdecke eine legendäre Mikrobe (★★★★★).', 'Discover a legendary microbe (★★★★★).'], i: '🌟', tier: 3, goal: 1, p: S => countWhere(S, m => m.rarity === 5) },
    { id: 'legend10', t: ['Legendäre Sammlung', 'Legendary Collection'], d: ['Entdecke 10 legendäre Mikroben.', 'Discover 10 legendary microbes.'], i: '👑', tier: 4, goal: 10, p: S => countWhere(S, m => m.rarity === 5) },

    // --- Spielweise ---
    { id: 'perfect1', t: ['Volltreffer', 'Bullseye'], d: ['Bestimme eine Mikrobe beim ersten Versuch.', 'Identify a microbe on the first try.'], i: '🎯', tier: 2, goal: 1, p: S => S.stats.perfect },
    { id: 'perfect10', t: ['Diagnostisches Auge', 'Diagnostic Eye'], d: ['Schaffe 10 Volltreffer.', 'Land 10 first-try identifications.'], i: '🎯', tier: 3, goal: 10, p: S => S.stats.perfect },
    { id: 'wins25', t: ['Fleißige Laborarbeit', 'Diligent Lab Work'], d: ['Bestimme 25 Proben erfolgreich.', 'Identify 25 samples successfully.'], i: '✅', tier: 2, goal: 25, p: S => S.stats.wins },
    { id: 'wins100', t: ['Institutslegende', 'Institute Legend'], d: ['Bestimme 100 Proben erfolgreich.', 'Identify 100 samples successfully.'], i: '✅', tier: 4, goal: 100, p: S => S.stats.wins },
    { id: 'hazard1', t: ['Erster Ausbruch', 'First Outbreak'], d: ['Erlebe deinen ersten Biohazard-Alarm.', 'Trigger your first biohazard alarm.'], i: '☣️', tier: 1, goal: 1, p: S => S.stats.losses },
    { id: 'hazard10', t: ['Dekontaminationsroutine', 'Decontamination Routine'], d: ['Überstehe 10 Biohazard-Alarme.', 'Survive 10 biohazard alarms.'], i: '🧯', tier: 2, goal: 10, p: S => S.stats.losses },
    { id: 'tests50', t: ['Plättchenleger:in', 'Disc Layer'], d: ['Trage 50 Nährboden-Plättchen auf.', 'Apply 50 substrate discs.'], i: '🧫', tier: 2, goal: 50, p: S => S.stats.tests || 0 },
    { id: 'clean10', t: ['Saubere Schale', 'Clean Dish'], d: ['Gewinne 10-mal mit mindestens 5 Integritätspunkten.', 'Win 10 times with at least 5 integrity left.'], i: '✨', tier: 3, goal: 10, p: S => S.stats.clean || 0 },

    // --- Treue ---
    { id: 'streak3', t: ['Drei Tage am Stück', 'Three Days Running'], d: ['Erreiche einen Streak von 3 Tagen.', 'Reach a 3-day streak.'], i: '🔥', tier: 1, goal: 3, p: S => S.best },
    { id: 'streak7', t: ['Laborwoche', 'Lab Week'], d: ['Erreiche einen Streak von 7 Tagen.', 'Reach a 7-day streak.'], i: '🔥', tier: 2, goal: 7, p: S => S.best },
    { id: 'streak30', t: ['Monat im Labor', 'A Month in the Lab'], d: ['Erreiche einen Streak von 30 Tagen.', 'Reach a 30-day streak.'], i: '🔥', tier: 4, goal: 30, p: S => S.best },
    { id: 'token3', t: ['Vorratskammer', 'Stockroom'], d: ['Horte 3 Gratisproben gleichzeitig.', 'Hold 3 free samples at once.'], i: '🎟️', tier: 2, goal: 3, p: S => S.stats.maxTokens || 0 },

    // --- Karten ---
    { id: 'shiny1', t: ['Erster Glanz', 'First Shine'], d: ['Ziehe deine erste Karte in einer besonderen Ausführung.', 'Draw your first card in a special edition.'], i: '✨', tier: 1, goal: 1, p: S => S.stats.shiny || 0 },
    { id: 'shiny10', t: ['Glanzsammlung', 'Shiny Collection'], d: ['Ziehe 10 Karten in besonderen Ausführungen.', 'Draw 10 cards in special editions.'], i: '💫', tier: 3, goal: 10, p: S => S.stats.shiny || 0 },
    { id: 'holo1', t: ['Regenbogen unterm Mikroskop', 'Rainbow Under the Lens'], d: ['Ziehe eine Holo-Karte oder besser.', 'Draw a Holo card or better.'], i: '🌈', tier: 3, goal: 1, p: S => countEd(S, ['holo', 'secret', 'ghost']) },
    { id: 'ghost1', t: ['Geist in der Schale', 'Ghost in the Dish'], d: ['Ziehe eine Ghost-Rare-Karte.', 'Draw a Ghost Rare card.'], i: '👻', tier: 4, goal: 1, p: S => countEd(S, ['ghost']) },

    // --- Geheim ---
    { id: 'secret1', t: ['Schwarzmarkt-Agar', 'Black-Market Agar'], d: ['Finde den geheimen Knopf im Labor.', 'Find the secret button in the lab.'], i: '🕳️', tier: 2, goal: 1, secret: true, p: S => S.stats.secrets || 0 },
    { id: 'secret7', t: ['Stammkunde', 'Regular Customer'], d: ['Nutze den geheimen Knopf an 7 Tagen.', 'Use the secret button on 7 days.'], i: '🗝️', tier: 3, goal: 7, secret: true, p: S => S.stats.secrets || 0 },

    { id: 'level5', t: ['Beförderung', 'Promotion'], d: ['Erreiche Laborlevel 5.', 'Reach lab level 5.'], i: '⬆️', tier: 2, goal: 5, p: () => Germle.level().n },
    { id: 'level10', t: ['Laborleitung', 'Lab Management'], d: ['Erreiche Laborlevel 10.', 'Reach lab level 10.'], i: '🎓', tier: 3, goal: 10, p: () => Germle.level().n },
    { id: 'level12', t: ['Nobelpreis', 'Nobel Prize'], d: ['Erreiche Laborlevel 12.', 'Reach lab level 12.'], i: '🥇', tier: 4, goal: 12, p: () => Germle.level().n },
  ];

  const TIERS = [null,
    { key: 'tierBronze', color: '#cd853f' },
    { key: 'tierSilver', color: '#c8d4d8' },
    { key: 'tierGold', color: '#ffc845' },
    { key: 'tierPlatinum', color: '#7bf0ff' },
  ];
  const tierName = tier => (typeof T === 'function' ? T(TIERS[tier].key) : TIERS[tier].key);
  const pick = pair => {
    const en = (typeof I18N !== 'undefined' && I18N.get() === 'en');
    return Array.isArray(pair) ? (en ? pair[1] : pair[0]) : pair;
  };
  const title = a => pick(a.t);
  const desc = a => pick(a.d);

  const byId = Object.fromEntries(LIST.map(a => [a.id, a]));

  function state(a, S) {
    const cur = Math.max(0, Math.min(a.goal, a.p(S, D) || 0));
    return { cur, done: cur >= a.goal, frac: cur / a.goal };
  }

  /* Prüft alles und liefert die neu freigeschalteten Errungenschaften */
  function check(S) {
    S.achv = S.achv || {};
    const fresh = [];
    LIST.forEach(a => {
      if (S.achv[a.id]) return;
      if (state(a, S).done) { S.achv[a.id] = Germle.dayKey(); fresh.push(a); }
    });
    return fresh;
  }

  const progress = S => ({ done: LIST.filter(a => S.achv && S.achv[a.id]).length, total: LIST.length });

  return { LIST, TIERS, byId, state, check, progress, title, desc, tierName };
})();
