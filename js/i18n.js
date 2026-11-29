/* ==========================================================================
   Germle – Zweisprachigkeit / Bilingual (DE · EN)
   T('key', arg0, arg1 …)  →  Text in der aktiven Sprache, {0} wird ersetzt.
   V('Begriff')            →  Fachbegriff aus der Datenbank übersetzt.
   ========================================================================== */
'use strict';

const I18N = (() => {
  const KEY = 'germle_lang';
  let lang = (() => {
    try { const s = localStorage.getItem(KEY); if (s === 'de' || s === 'en') return s; } catch (e) { }
    return (navigator.language || 'de').toLowerCase().startsWith('de') ? 'de' : 'en';
  })();

  /* ---------- Fachbegriffe der Datenbank ---------- */
  const VOC = {
    // Reiche
    'Bakterium': 'Bacterium', 'Archaeon': 'Archaeon', 'Pilz': 'Fungus', 'Virus': 'Virus',
    'Bakterien': 'Bacteria', 'Archaeen': 'Archaea', 'Pilze': 'Fungi', 'Viren': 'Viruses',
    // Gildengruppen
    'Stickstoff': 'Nitrogen', 'Schwefel': 'Sulfur', 'Eisen & Metalle': 'Iron & metals',
    'Methan & Gase': 'Methane & gases', 'Licht': 'Light', 'Abbau': 'Decomposition',
    'Gärung': 'Fermentation', 'Symbiose': 'Symbiosis', 'Parasiten': 'Parasites',
    'Extremophile': 'Extremophiles', 'Holz & Fäule': 'Wood & rot',
    // Gilden
    'Ammoniakoxidierer': 'Ammonia oxidisers', 'Nitritoxidierer': 'Nitrite oxidisers',
    'Comammox': 'Comammox', 'Anammox': 'Anammox', 'Denitrifizierer': 'Denitrifiers',
    'Stickstofffixierer': 'Nitrogen fixers', 'Sulfatreduzierer': 'Sulfate reducers',
    'Schwefeloxidierer': 'Sulfur oxidisers', 'Kabelbakterien': 'Cable bacteria',
    'Eisenoxidierer': 'Iron oxidisers', 'Eisenreduzierer': 'Iron reducers',
    'Manganoxidierer': 'Manganese oxidisers', 'Magnetotaktische': 'Magnetotactic bacteria',
    'Methanogene': 'Methanogens', 'Methanotrophe': 'Methanotrophs', 'Methylotrophe': 'Methylotrophs',
    'Wasserstoffoxidierer': 'Hydrogen oxidisers', 'Cyanobakterien': 'Cyanobacteria',
    'Purpurbakterien': 'Purple bacteria', 'Grüne Schwefelbakterien': 'Green sulfur bacteria',
    'Grüne Nichtschwefelbakterien': 'Green non-sulfur bacteria', 'Heliobakterien': 'Heliobacteria',
    'Zersetzer': 'Decomposers', 'Schadstoffabbauer': 'Pollutant degraders',
    'Antibiotikabildner': 'Antibiotic producers', 'Räuber': 'Predators',
    'Heterotrophe': 'Heterotrophs', 'Phosphatspeicherer': 'Phosphate accumulators',
    'Milchsäurebakterien': 'Lactic acid bacteria', 'Essigsäurebakterien': 'Acetic acid bacteria',
    'Gärer': 'Fermenters', 'Gärhefen': 'Fermenting yeasts', 'Darmflora': 'Gut flora',
    'Hautflora': 'Skin flora', 'Mundflora': 'Oral flora', 'Endosymbionten': 'Endosymbionts',
    'Leuchtsymbionten': 'Bioluminescent symbionts', 'Mykorrhiza': 'Mycorrhiza',
    'Flechtenpilze': 'Lichen fungi', 'Humanpathogene': 'Human pathogens',
    'Pflanzenpathogene': 'Plant pathogens', 'Insektenpathogene': 'Insect pathogens',
    'Nematodenfänger': 'Nematode trappers', 'Hautpilze': 'Skin fungi',
    'Tierpathogene': 'Animal pathogens', 'Halophile': 'Halophiles', 'Thermophile': 'Thermophiles',
    'Psychrophile': 'Psychrophiles', 'Acidophile': 'Acidophiles',
    'Strahlenresistente': 'Radiation-resistant', 'Asgard-Archaeen': 'Asgard archaea',
    'Weißfäulepilze': 'White-rot fungi', 'Braunfäulepilze': 'Brown-rot fungi',
    'Saprotrophe': 'Saprotrophs', 'Schimmelpilze': 'Moulds', 'Schleimpilze': 'Slime moulds',
    'Bakteriophagen': 'Bacteriophages', 'Archaeenviren': 'Archaeal viruses',
    'Pflanzenviren': 'Plant viruses', 'Humanviren': 'Human viruses', 'Tierviren': 'Animal viruses',
    'Riesenviren': 'Giant viruses', 'Virophagen': 'Virophages', 'Algenviren': 'Algal viruses',
    'Pilzviren': 'Fungal viruses', 'Insektenviren': 'Insect viruses', 'Viroide': 'Viroids',
    // Nährböden
    'Ammonium': 'Ammonium', 'Nitrit': 'Nitrite', 'Nitrat': 'Nitrate',
    'Luftstickstoff': 'Atmospheric nitrogen', 'Harnstoff': 'Urea', 'Sulfat': 'Sulfate',
    'Sulfid': 'Sulfide', 'Eisen(II)': 'Iron(II)', 'Eisen(III)': 'Iron(III)', 'Mangan': 'Manganese',
    'Methan': 'Methane', 'Methanol': 'Methanol', 'CO₂ + H₂': 'CO₂ + H₂', 'Wasserstoff': 'Hydrogen',
    'Acetat': 'Acetate', 'Zucker': 'Sugar', 'Laktose': 'Lactose', 'Stärke': 'Starch',
    'Ethanol': 'Ethanol', 'Laktat': 'Lactate', 'Aminosäuren': 'Amino acids', 'Oxalat': 'Oxalate',
    'Mucin': 'Mucin', 'Ballaststoffe': 'Dietary fibre', 'Gelöste Organik': 'Dissolved organics',
    'Fette': 'Fats', 'Cellulose': 'Cellulose', 'Chitin': 'Chitin', 'Lignin': 'Lignin',
    'Holz': 'Wood', 'Keratin': 'Keratin', 'Humus': 'Humus', 'Talg': 'Sebum', 'Dung': 'Dung',
    'Pflanzensaft': 'Plant sap', 'Wurzelexsudate': 'Root exudates', 'Wirtsgewebe': 'Host tissue',
    'Insekten': 'Insects', 'Fadenwürmer': 'Nematodes', 'Beutebakterien': 'Prey bacteria',
    'Kohlenwasserstoffe': 'Hydrocarbons', 'Plastik (PET)': 'Plastic (PET)',
    'Chlorverbindungen': 'Chlorinated compounds', 'Salzlake': 'Brine', 'Phosphat': 'Phosphate',
    'Wirt: Bakterium': 'Host: bacterium', 'Wirt: Archaeon': 'Host: archaeon',
    'Wirt: Pflanze': 'Host: plant', 'Wirt: Tier': 'Host: animal', 'Wirt: Mensch': 'Host: human',
    'Wirt: Amöbe': 'Host: amoeba', 'Wirt: Alge': 'Host: alga', 'Wirt: Pilz': 'Host: fungus',
    'Wirt: Insekt': 'Host: insect', 'Wirt: Riesenvirus': 'Host: giant virus',
    'Wirt: Archaeon-Zelle': 'Host: archaeal cell',
    // Nährbodengruppen
    'Metalle': 'Metals', 'Gase & C1': 'Gases & C1', 'Biomasse': 'Biomass',
    'Lebender Wirt': 'Living host', 'Schadstoffe': 'Pollutants', 'Mineralien': 'Minerals',
    'Virenwirt': 'Viral host',
    // Lebensräume
    'Meer': 'Sea', 'Süßwasser': 'Freshwater', 'Sediment': 'Sediment',
    'Kläranlage': 'Sewage plant', 'Darm': 'Gut', 'Magen': 'Stomach', 'Haut': 'Skin',
    'Mund': 'Mouth', 'Atemwege': 'Airways', 'Blut': 'Blood', 'Boden': 'Soil', 'Pflanze': 'Plant',
    'Kompost': 'Compost', 'Höhle': 'Cave', 'Wüste': 'Desert', 'Felsen': 'Rock',
    'Heiße Quelle': 'Hot spring', 'Tiefsee-Schlot': 'Deep-sea vent', 'Salzsee': 'Salt lake',
    'Eis': 'Ice', 'Saures Grubenwasser': 'Acid mine water', 'Tiefengestein': 'Deep rock',
    'Reaktor': 'Reactor', 'Lebensmittel': 'Food', 'Haushalt': 'Household',
    'Gliederfüßer': 'Arthropod', 'Tier': 'Animal',
    // Lebensraumgruppen
    'Wasser': 'Water', 'Körper': 'Body', 'Land': 'Land', 'Extrem': 'Extreme',
    'Zivilisation': 'Civilisation', 'Tierwirt': 'Animal host',
    // Formen
    'Kokke': 'Coccus', 'Stäbchen': 'Rod', 'Spirille': 'Spirillum', 'Filament': 'Filament',
    'Quadrat': 'Square', 'Hefe': 'Yeast', 'Hyphe': 'Hypha', 'Fruchtkörper': 'Fruiting body',
    'Spore': 'Spore', 'Flechte': 'Lichen', 'Plasmodium': 'Plasmodium',
    'Kopf-Schwanz': 'Head-tail', 'Ikosaeder': 'Icosahedron', 'Helikal': 'Helical',
    'Hülle': 'Enveloped', 'Faden': 'Filamentous', 'Spindel': 'Spindle', 'Amphore': 'Amphora',
    'Riesenkapsid': 'Giant capsid', 'Flasche': 'Bottle', 'Kapsidlos': 'Capsidless',
    'Projektil': 'Bullet', 'Stabkapsid': 'Rod capsid',
    'Prokaryot': 'Prokaryote', 'Virion': 'Virion',
    // Sauerstoff & Temperatur
    'aerob': 'aerobic', 'mikroaerophil': 'microaerophilic', 'fakultativ': 'facultative',
    'aerotolerant': 'aerotolerant', 'anaerob': 'anaerobic',
    'psychrophil': 'psychrophilic', 'mesophil': 'mesophilic', 'thermophil': 'thermophilic',
    'hyperthermophil': 'hyperthermophilic',
    // Seltenheit
    'Häufig': 'Common', 'Ungewöhnlich': 'Uncommon', 'Selten': 'Rare', 'Episch': 'Epic',
    'Legendär': 'Legendary',
  };

  /* ---------- Oberflächentexte ---------- */
  const S = {
    // Kopf
    tagline: ['Mikroben-Labor', 'Microbe Lab'],
    lvlTitle: ['Laborlevel', 'Lab level'],
    streakTitle: ['Tage in Folge', 'Day streak'],
    tokensTitle: ['Gratisproben', 'Free samples'],
    codexTitle: ['Codex', 'Codex'],
    achvTitle: ['Errungenschaften', 'Achievements'],
    bookTitle: ['Das Große Lexikon der Keime', 'The Great Encyclopedia of Germs'],
    helpTitle: ['Anleitung', 'How to play'],
    soundTitle: ['Ton', 'Sound'],
    langTitle: ['Sprache wechseln', 'Switch language'],
    xpLeft: ['{0} XP · noch {1} XP bis Level {2}', '{0} XP · {1} XP to level {2}'],
    // Level
    levels: [
      ['Praktikant:in', 'Laborant:in', 'Assistent:in', 'Mikrobiolog:in', 'Virolog:in', 'Mykolog:in',
        'Doktorand:in', 'Postdoc', 'Laborleitung', 'Professor:in', 'Institutsleitung', 'Nobelpreisträger:in'],
      ['Intern', 'Lab Technician', 'Assistant', 'Microbiologist', 'Virologist', 'Mycologist',
        'PhD Student', 'Postdoc', 'Lab Manager', 'Professor', 'Institute Director', 'Nobel Laureate'],
    ],
    // Tagesleiste
    samplesToday: ['Proben heute', 'Samples today'],
    freeSample: ['Gratisprobe', 'Free sample'],
    freeHint: ['Mit jeder Entdeckung füllt sich der Gratis-Meter', 'Every discovery fills the free-sample meter'],
    pipFree: ['Verfügbar', 'Available'],
    pipWon: ['Entdeckt', 'Identified'],
    pipLost: ['Biohazard', 'Biohazard'],
    pipActive: ['Läuft', 'Running'],
    // Petrischale
    integrity: ['Integrität', 'Integrity'],
    dishNone: ['Keine Probe', 'No sample'],
    dishUnknown: ['Probe {0}{1} · unbekannt', 'Sample {0}{1} · unknown'],
    dishBonus: [' · Gratis', ' · free'],
    dishWon: ['✓ {0}', '✓ {0}'],
    dishLost: ['☣ Entkommen: {0}', '☣ Escaped: {0}'],
    dishLabel: ['Petrischale', 'Petri dish'],
    // Tipps
    hintsHead: ['💡 Tipps <b>{0}</b>/{1}', '💡 Hints <b>{0}</b>/{1}'],
    hintNext: ['Nächster Tipp', 'Next hint'],
    hintAfter: ['nach der nächsten Aktion', 'after the next action'],
    hintLookup: ['Im Lexikon nachschlagen', 'Look it up in the encyclopedia'],
    hostDependent: ['wirtsabhängig (Virus)', 'host-dependent (virus)'],
    hostDepShort: ['wirtsabhängig', 'host-dependent'],
    cat: {
      'Typ': ['Typ', 'Kingdom'], 'Gildengruppe': ['Gildengruppe', 'Guild group'],
      'Gilde': ['Gilde', 'Guild'], 'Nährbodengruppe': ['Nährbodengruppe', 'Substrate group'],
      'Nährboden': ['Nährboden', 'Substrate'], 'Lebensraum': ['Lebensraum', 'Habitat type'],
      'Fundort': ['Fundort', 'Found in'], 'Sauerstoff': ['Sauerstoff', 'Oxygen'],
      'Temperatur': ['Temperatur', 'Temperature'], 'Form': ['Form', 'Shape'],
      'Seltenheit': ['Seltenheit', 'Rarity'], 'Anfangsbuchstabe': ['Anfangsbuchstabe', 'First letter'],
    },
    // Nährboden-Test
    testLabel: ['Nährboden-Test', 'Substrate test'],
    testApply: ['Auftragen', 'Apply'],
    testStrong: ['starkes Wachstum', 'strong growth'],
    testWeak: ['schwaches Wachstum', 'weak growth'],
    testNone: ['kein Wachstum', 'no growth'],
    testDup: ['Dieser Nährboden wurde schon getestet.', 'That substrate has already been tested.'],
    // Bestimmen
    guessPlaceholder: ['Mikrobe bestimmen … (lateinisch oder deutsch)', 'Identify the microbe … (Latin or English)'],
    guessBtn: ['Bestimmen', 'Identify'],
    guessAria: ['Mikrobe raten', 'Guess microbe'],
    guessDup: ['Schon bestimmt.', 'Already guessed.'],
    guessPick: ['Wähle eine Mikrobe aus der Liste.', 'Pick a microbe from the list.'],
    noMatch: ['Keine Mikrobe gefunden', 'No microbe found'],
    colMicrobe: ['Mikrobe', 'Microbe'],
    colType: ['Typ', 'Kingdom'],
    colGuild: ['Gilde', 'Guild'],
    colSubstrate: ['Nährboden', 'Substrate'],
    colOxygen: ['O₂', 'O₂'],
    colTemp: ['Temp.', 'Temp.'],
    colHabitat: ['Habitat', 'Habitat'],
    colForm: ['Form', 'Shape'],
    gridEmpty: ['Noch keine Bestimmung. Rate eine Mikrobe oder setze einen Nährboden-Test.',
      'No attempt yet. Guess a microbe or run a substrate test.'],
    legHit: ['Treffer', 'Match'],
    legNear: ['Nah dran (gleiche Gruppe / Nachbarstufe)', 'Close (same group / adjacent step)'],
    legMiss: ['Falsch', 'Wrong'],
    legTemp: ['↑↓ Temperatur höher/tiefer', '↑↓ temperature higher/lower'],
    soNear: ['So nah! 🔬', 'So close! 🔬'],
    lastAction: ['⚠ Die Schale hält nur noch eine Aktion!', '⚠ The dish survives one more action!'],
    // Ruhe-Panel
    welcome: ['Willkommen im Labor', 'Welcome to the lab'],
    nextReady: ['Nächste Probe bereit', 'Next sample ready'],
    samplesLeft: ['Noch <b>{0}</b> von {1} Proben heute. Unentdeckte Mikroben warten …',
      '<b>{0}</b> of {1} samples left today. Undiscovered microbes are waiting …'],
    takeSample: ['🧫 Probe {0} entnehmen', '🧫 Take sample {0}'],
    allUsed: ['Alle Tagesproben verbraucht', 'All daily samples used'],
    haveTokens: ['Du hast <b>{0}</b> Gratisprobe{1}.', 'You have <b>{0}</b> free sample{1}.'],
    useToken: ['🎟️ Gratisprobe einlösen', '🎟️ Use free sample'],
    labClosed: ['Labor geschlossen', 'Lab closed'],
    newSamplesIn: ['Neue Proben in', 'New samples in'],
    meterInfo: ['Gratis-Meter: {0}/{1} – {2} Entdeckung{3} bis zur nächsten Gratisprobe.',
      'Free meter: {0}/{1} – {2} discover{3} until the next free sample.'],
    shareBtn: ['📋 Ergebnis teilen', '📋 Share result'],
    codexBtn: ['📖 Codex', '📖 Codex'],
    bookBtn: ['📚 Lexikon', '📚 Encyclopedia'],
    achvBtn: ['🏅 Errungenschaften', '🏅 Achievements'],
    newDay: ['🌅 Neuer Tag – 3 frische Proben!', '🌅 New day – 3 fresh samples!'],
    copied: ['Ergebnis kopiert 📋', 'Result copied 📋'],
    result: ['Ergebnis', 'Result'],
    close: ['Schließen', 'Close'],
    next: ['Weiter', 'Continue'],
    back: ['◀ Codex', '◀ Codex'],
    // Gewinnkarte
    newFind: ['✨ NEU ENTDECKT', '✨ NEWLY DISCOVERED'],
    againFind: ['Erneut bestimmt', 'Identified again'],
    perfectHit: ['🎯 VOLLTREFFER – beim ersten Versuch! XP ×2', '🎯 PERFECT – first try! XP ×2'],
    attrType: ['Typ', 'Kingdom'],
    attrGuild: ['Gilde', 'Guild'],
    attrSubstrate: ['Nährboden', 'Substrate'],
    attrOxygen: ['Sauerstoff', 'Oxygen'],
    attrTemp: ['Temperatur', 'Temperature'],
    attrHabitat: ['Habitat', 'Habitat'],
    attrForm: ['Form', 'Shape'],
    rwToken: ['🎟️ Gratisprobe erhalten! <small>{0}</small>', '🎟️ Free sample earned! <small>{0}</small>'],
    rwGuild: ['🏅 Gilde komplett: <b>{0}</b> <small>+{1} XP</small>', '🏅 Guild complete: <b>{0}</b> <small>+{1} XP</small>'],
    rwGroup: ['🏆 Gildengruppe komplett: <b>{0}</b> <small>+{1} XP</small>', '🏆 Guild group complete: <b>{0}</b> <small>+{1} XP</small>'],
    whyDiscoveries: ['{0} Entdeckungen', '{0} discoveries'],
    whyStreak: ['{0} Tage in Folge', '{0} days in a row'],
    levelUp: ['⬆ Level {0}: {1}', '⬆ Level {0}: {1}'],
    foundOn: ['Entdeckt am {0}', 'Discovered on {0}'],
    // Biohazard
    hzTitle: ['BIOHAZARD ALARM', 'BIOHAZARD ALARM'],
    hzSub: ['Petrischale kompromittiert · Kontamination im Labor', 'Petri dish breached · lab contaminated'],
    hzEscaped: ['Entkommene Mikrobe:', 'Escaped microbe:'],
    hzNote: ['Sie bleibt unentdeckt und kann wieder auftauchen.', 'It stays undiscovered and can show up again.'],
    hzBtn: ['Labor dekontaminieren', 'Decontaminate lab'],
    hzReward: ['🎟️ {0}: Gratisprobe', '🎟️ {0}: free sample'],
    // Codex
    codexHead: ['📖 Codex <small>{0}/{1} · {2} %</small>', '📖 Codex <small>{0}/{1} · {2}%</small>'],
    codexIntro: ['Jede Kachel ist eine Mikrobe. Die Gilde ist sichtbar – die Art musst du in der Petrischale entdecken.',
      'Every tile is a microbe. The guild is visible – the species is yours to discover in the dish.'],
    tileEscaped: ['Entkommen', 'Escaped'],
    tileUnknown: ['Unentdeckt', 'Undiscovered'],
    // Errungenschaften
    achvHead: ['🏅 Errungenschaften <small>{0}/{1}</small>', '🏅 Achievements <small>{0}/{1}</small>'],
    tierBronze: ['Bronze', 'Bronze'],
    tierSilver: ['Silber', 'Silver'],
    tierGold: ['Gold', 'Gold'],
    tierPlatinum: ['Platin', 'Platinum'],
    secretAchv: ['Geheime Errungenschaft', 'Secret achievement'],
    secretAchvD: ['Im Labor versteckt – finde sie selbst.', 'Hidden in the lab – find it yourself.'],
    achvToast: ['Errungenschaft · {0}', 'Achievement · {0}'],
    // Lexikon
    bookHead: ['📚 Das Große Lexikon der Keime <small>{0} Einträge · {1} entdeckt</small>',
      '📚 The Great Encyclopedia of Germs <small>{0} entries · {1} discovered</small>'],
    bookIntro: ['Jede Mikrobe des Spiels mit Gilde, Nährboden, Ansprüchen und Fundort. Der <b>Codex</b> ist deine Sammlung – das Lexikon ist dein Nachschlagewerk beim Bestimmen. Jeder Filter kann auch <b>ausschließen</b> („nicht Pilze“) – ideal für alles, was eine ⬛-Spalte schon widerlegt hat. In der Suche schließt ein Minus ein Wort aus: <code>sediment -virus</code>.',
      'Every microbe in the game with guild, substrate, requirements and habitat. The <b>codex</b> is your collection – the encyclopedia is your reference while identifying. Every filter can also <b>exclude</b> ("not fungi") – perfect for whatever a ⬛ column has already ruled out. In the search, a minus excludes a word: <code>sediment -virus</code>.'],
    bookSearch: ['Suchen: Name, Gilde, Nährboden, Fakt … (−wort schließt aus)',
      'Search: name, guild, substrate, fact … (−word excludes)'],
    isLabel: ['ist', 'is'],
    isNotLabel: ['ist nicht', 'is not'],
    notPrefix: ['nicht ', 'not '],
    allKingdoms: ['Alle Reiche', 'All kingdoms'],
    allGuildGroups: ['Alle Gildengruppen', 'All guild groups'],
    allGuilds: ['Alle Gilden', 'All guilds'],
    allSubstrates: ['Alle Nährböden', 'All substrates'],
    allHabitats: ['Alle Lebensräume', 'All habitats'],
    allForms: ['Alle Formen', 'All shapes'],
    anyOxygen: ['O₂ egal', 'Any O₂'],
    anyTemp: ['Temp. egal', 'Any temp.'],
    anyRarity: ['Jede Seltenheit', 'Any rarity'],
    allEntries: ['Alle Einträge', 'All entries'],
    onlyFound: ['Nur entdeckte', 'Discovered only'],
    onlyMissing: ['Nur fehlende', 'Missing only'],
    onlyEscaped: ['Nur entkommene', 'Escaped only'],
    sortName: ['A–Z (lateinisch)', 'A–Z (Latin)'],
    sortDe: ['A–Z (deutsch)', 'A–Z (English)'],
    sortGuild: ['nach Gilde', 'by guild'],
    sortSubstrate: ['nach Nährboden', 'by substrate'],
    sortHabitat: ['nach Lebensraum', 'by habitat'],
    sortRarity: ['nach Seltenheit', 'by rarity'],
    resetFilters: ['Filter zurücksetzen', 'Reset filters'],
    entryCount: ['{0} von {1} Einträgen', '{0} of {1} entries'],
    noEntry: ['Kein Eintrag passt zu diesen Filtern.', 'No entry matches these filters.'],
    bkFound: ['✓ entdeckt', '✓ discovered'],
    bkEscaped: ['☣ entkommen', '☣ escaped'],
    // Anleitung
    helpHead: ['🧫 So funktioniert Germle', '🧫 How Germle works'],
    help1: ['<b>{0} Proben pro Tag.</b> Jede enthält eine unbekannte Mikrobe – Bakterium, Archaeon, Pilz oder Virus.',
      '<b>{0} samples per day.</b> Each holds one unknown microbe – bacterium, archaeon, fungus or virus.'],
    help2: ['<b>Bestimmen:</b> Rate eine Art. Sieben Spalten zeigen, wie nah du bist: 🟩 Treffer, 🟨 gleiche Gruppe oder Nachbarstufe, ⬛ falsch.',
      '<b>Identify:</b> Guess a species. Seven columns show how close you are: 🟩 match, 🟨 same group or adjacent step, ⬛ wrong.'],
    help3: ['<b>Nährboden-Test:</b> Trage ein Plättchen auf (z. B. Nitrat, Eisen(II), Sulfat, Licht). Starkes Wachstum = genau ihr Nährboden, schwach = gleiche Stoffgruppe. Viren wachsen nur auf ihrem Wirt.',
      '<b>Substrate test:</b> Apply a disc (e.g. nitrate, iron(II), sulfate, light). Strong growth = exactly its substrate, weak = same group. Viruses only grow on their host.'],
    help4: ['<b>Achtung:</b> Jede falsche Bestimmung und jeder Test kostet 1 Integrität. Bei 0 sprengt die Kolonie die Schale – <b>☣ BIOHAZARD ALARM</b>, die Probe ist verloren.',
      '<b>Careful:</b> Every wrong guess and every test costs 1 integrity. At 0 the colony bursts the dish – <b>☣ BIOHAZARD ALARM</b>, the sample is lost.'],
    help5: ['<b>Tipps:</b> Der erste ist gratis, jede weitere Aktion deckt einen weiteren auf. Welche Kategorie du bekommst, ist Zufall – Typ, Gilde, Nährboden, Lebensraum, Form, Temperatur, Seltenheit oder Anfangsbuchstabe. Ein Klick auf den Tipp öffnet das <b>Lexikon</b>, schon danach gefiltert.',
      '<b>Hints:</b> The first one is free, every further action reveals another. Which category you get is random – kingdom, guild, substrate, habitat, shape, temperature, rarity or first letter. Clicking a hint opens the <b>encyclopedia</b>, already filtered by it.'],
    helpGroups: ['Die Gildengruppen und ihre Farben im Codex:', 'The guild groups and their colours in the codex:'],
    helpToken: ['🎟️ <b>Gratisprobe:</b> Alle {0} Entdeckungen und alle {1} Tage Streak – max. {2} lagerbar.',
      '🎟️ <b>Free sample:</b> Every {0} discoveries and every {1}-day streak – up to {2} stored.'],
    helpXp: ['⭐ Seltene Mikroben bringen mehr XP. Restintegrität gibt Bonus, ein Volltreffer verdoppelt.',
      '⭐ Rare microbes give more XP. Leftover integrity adds a bonus, a perfect guess doubles it.'],
    helpSets: ['🏅 Komplette Gilden und Gildengruppen geben Extra-XP.', '🏅 Complete guilds and guild groups give extra XP.'],
    helpGoal: ['🎯 Ziel: den Codex mit allen {0} Mikroben füllen.', '🎯 Goal: fill the codex with all {0} microbes.'],
    helpBook: ['📚 <b>Lexikon:</b> Nachschlagewerk aller {0} Keime – such und filtere beim Bestimmen nach Gilde, Nährboden oder Lebensraum.',
      '📚 <b>Encyclopedia:</b> reference for all {0} germs – search and filter by guild, substrate or habitat while identifying.'],
    helpAchv: ['🏅 <b>Errungenschaften:</b> {0} Auszeichnungen von Bronze bis Platin.',
      '🏅 <b>Achievements:</b> {0} awards from bronze to platinum.'],
    helpGo: ["Los geht's", "Let's go"],
    // Statistik
    statsHead: ['📊 Laborbuch', '📊 Lab journal'],
    statStreak: ['Tage in Folge', 'Day streak'],
    statBest: ['Bester Streak', 'Best streak'],
    statWins: ['Bestimmt', 'Identified'],
    statLosses: ['Biohazards', 'Biohazards'],
    statPerfect: ['Volltreffer', 'Perfect'],
    statXp: ['XP gesamt', 'Total XP'],
    tokenToast: ['🎟️ {0} Gratisprobe(n). Gratis-Meter {1}/{2}.', '🎟️ {0} free sample(s). Free meter {1}/{2}.'],
    // Geheimnis
    secretFound: ['🕳️ Geheimfach entdeckt: Schwarzmarkt-Agarplatte!', '🕳️ Hidden stash found: black-market agar plate!'],
    secretAgain: ['🕳️ Schwarzmarkt-Agarplatte: +1 Probe', '🕳️ Black-market agar plate: +1 sample'],
    secretUsed: ['🔒 Der Schrank ist heute schon geplündert. Morgen wieder.', '🔒 The cabinet is already raided today. Try again tomorrow.'],
    secretAria: ['Verschlossener Laborschrank', 'Locked lab cabinet'],
    // Fußzeile
    morePlayle: ['◀ Mehr Spiele auf <b>playle.io</b>', '◀ More games on <b>playle.io</b>'],
    disclaimer: ['Germle · Alle Angaben ohne Gewähr – keine Laboranleitung.',
      'Germle · No guarantee of accuracy – not a lab manual.'],
    metaDesc: ['Germle – identifiziere jeden Tag 3 unbekannte Mikroben in der Petrischale.',
      'Germle – identify three unknown microbes in the petri dish every day.'],
    // Teilen
    shareSample: ['Probe', 'Sample'],
    shareHazard: ['Biohazard', 'Biohazard'],
  };

  const idx = () => (lang === 'de' ? 0 : 1);

  function T(key, ...args) {
    const e = S[key];
    let s = Array.isArray(e) ? (e[idx()] !== undefined ? e[idx()] : e[0]) : key;
    args.forEach((a, i) => { s = s.split('{' + i + '}').join(a); });
    return s;
  }
  const V = term => (lang === 'en' && VOC[term]) ? VOC[term] : term;
  const cat = name => (S.cat[name] ? S.cat[name][idx()] : name);
  const levelTitle = n => S.levels[idx()][Math.min(n - 1, S.levels[0].length - 1)];

  function set(l) {
    lang = (l === 'en') ? 'en' : 'de';
    try { localStorage.setItem(KEY, lang); } catch (e) { }
    document.documentElement.lang = lang;
    return lang;
  }
  const get = () => lang;
  const toggle = () => set(lang === 'de' ? 'en' : 'de');

  return { T, V, cat, levelTitle, set, get, toggle, VOC, S };
})();

const T = I18N.T, V = I18N.V;
