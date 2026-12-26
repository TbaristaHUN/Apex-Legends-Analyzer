const TRANSLATIONS = {
  en: {
    // Navigáció & Fejléc
    "nav.home": "Home",
    "nav.meta": "Pro Meta Radar",
    "nav.dashboard": "Enter Dashboard",
    "nav.dashboard_short": "Dashboard",
    "nav.main": "Main Page",
    "nav.return_main": "Return to the main page",
    "nav.weapons": "Weapon Database",
    "nav.tierlist": "Tier List",
    "nav.tierlist_full": "Weapon Tier List",
    "hero.subtitle": "No more guesswork. Just pure stats.",
    "meta.subtitle": "ALGS Pro Meta Radar & Loadout Builder",
    "weapons.subtitle": "Weapon Analytics Database",
    "tierlist.subtitle": "Weapon Analytics",
    "wdetails.subtitle": "Weapon Analysis",

    // Live Info Banner
    "banner.server": "EU SERVER:",
    "banner.algs": "ALGS Official Competitive Schedule",
    "banner.patch": "Latest Apex News & Patch Notes",

    // Főoldal Kártyák
    "home.season_live": "SEASON 31 IS LIVE",
    "home.season_sub": "TIME REMAINING UNTIL NEXT SEASON",
    "home.days": "DAYS",
    "home.hours": "HOURS",
    "home.mins": "MINS",
    "home.secs": "SECS",
    "home.map_title": "LIVE MAP ROTATION",
    "home.map_sub": "CURRENT BATTLE ROYALE MAP",
    "home.ranked_rot": "RANKED ROTATION",
    "home.remaining": "Remaining:",
    "home.next": "NEXT:",
    "home.weapon_title": "FEATURED WEAPON",
    "home.weapon_sub": "TODAY'S META PICK",
    "home.body_damage": "BODY DAMAGE",
    "home.meta_score": "META SCORE",
    "home.tier": "TIER",

    // Player Quick Widget
    "pw.hub_title": "👤 PERSONAL PLAYER HUB",
    "pw.hub_desc": "Pin your Apex ID to view your live Rank, RP & active Legend right here.",
    "pw.placeholder": "Enter EA / Apex ID...",
    "pw.pin_btn": "PIN",
    "pw.tab_stats": "👤 MY STATS",
    "pw.tab_actions": "⚡ ACTIONS",
    "pw.change_id": "Change ID",
    "pw.actions_desc": "Jump directly to your live telemetry tools:",
    "pw.go_tracker": "Live Session Tracker →",
    "pw.go_builder": "Loadout Builder →",

    // Meta Radar (meta.html)
    "meta.radar_title": "ALGS COMPETITIVE RADAR & LIVE MAP ROTATION",
    "meta.radar_sub": "Live server rotation data & competitive tournament meta",
    "meta.stream_btn": "Watch Official ALGS Stream ↗",
    "meta.builder_title": "Loadout Synergy Builder",
    "meta.primary_lbl": "Primary Weapon:",
    "meta.secondary_lbl": "Secondary Weapon:",
    "meta.analyze_btn": "Analyze Loadout Synergy",
    "meta.synergy_rating": "SYNERGY RATING",
    "meta.close_range": "Close Range",
    "meta.mid_range": "Mid Range",
    "meta.long_range": "Long Range",
    "meta.pro_loadouts": "ALGS Pro Meta Loadouts",
    "meta.pro_comps": "Top ALGS Legend Comps",
    "meta.method_title": "DATA SOURCES & SYNERGY METHODOLOGY",
    "meta.method_body": "Live Map Rotation is fetched in real time from the Mozambique API. The Loadout Synergy Model is calculated by our backend heuristic engine combining weapon base Meta Scores, theoretical body DPS, weapon-class role coverage (Close / Mid / Long range), and ammo pool diversity.",
    "meta.method_note": "Transparency note: Synergy percentages represent an analytical rule-based model rather than official Respawn telemetry. ALGS Pro Meta presets and Legend compositions reflect curated competitive split benchmarks.",
    "meta.avg_dps": "Avg Loadout DPS:",
    "meta.ends_in": "Ends in:",
    "meta.next_map": "Next:",
    "meta.load_builder": "Load into Builder",
    "meta.pick_rate": "Pick:",
    "weapons.loading": "Loading weapon database...",
    "weapons.load_error": "Failed to load weapon database.",
    "weapons.empty_title": "No weapons found",
    "weapons.empty_desc": "Try changing the search or filter options.",
    "weapons.card_damage": "Damage",
    "weapons.card_meta": "Meta Score",
    "weapons.view_details": "VIEW DETAILS →",

    // Dashboard & Session Tracker (analyze.html)
    "dash.tracker_title": "Player Tracker",
    "dash.player_lbl": "Player Name:",
    "dash.player_placeholder": "Enter player name...",
    "dash.search_btn": "Search player",
    "dash.main_legend": "Main Legend:",
    "dash.level": "Level:",
    "dash.rank": "Rank:",
    "dash.platform": "Platform:",
    "dash.compare_title": "Weapon Comparison",
    "dash.weapon1": "Weapon 1:",
    "dash.weapon2": "Weapon 2:",
    "dash.compare_btn": "Compare",
    "dash.compare_placeholder": "Select two weapons to compare",
    "dash.calc_title": "DPS Calculator",
    "dash.weapon_lbl": "Weapon:",
    "dash.hitzone_lbl": "Hit Zone:",
    "dash.mag_lbl": "Magazine:",
    "dash.calc_btn": "Calculate",
    "dash.calc_placeholder": "Select weapon and press Calculate",
    "dash.session_title": "Live Session & Match Tracker",
    "dash.session_sub": "Tracks Kills, Damage & RP delta per match via database snapshots",
    "dash.session_idle": "Search a player in Player Tracker, then start a live session to track match-by-match progress.",
    "dash.start_session": "Start Live Session",
    "dash.matches": "Matches",
    "dash.kills": "Kills",
    "dash.damage": "Damage",
    "dash.net_rp": "Net RP",
    "dash.sync_session": "Sync Now",
    "dash.end_session": "End Session",
    "session.method_title": "HOW LIVE SESSION TRACKING WORKS",
    "session.method_body": "When you start a session, the backend captures a baseline snapshot of your career statistics from the official Mozambique API and stores it in PostgreSQL. Every 60 seconds (or upon manual sync), a new snapshot is compared against the previous state to calculate match-by-match deltas:",
    "session.method_note": "Accuracy note: The external API only exposes stats equipped on your active Legend's banner trackers. For exact per-match Kills and Damage tracking, equip both trackers in-game before starting a session.",

    // Weapons Database (weapons.html)
    "weapons.title": "WEAPON DATABASE",
    "weapons.desc": "Browse, search and filter the weapons stored in the Apex//Analyzer PostgreSQL database.",
    "weapons.search_lbl": "Search",
    "weapons.search_placeholder": "Search by weapon name...",
    "weapons.class_lbl": "Weapon Class",
    "weapons.all_classes": "All Classes",
    "weapons.sort_lbl": "Sort By",
    "weapons.reset_btn": "Reset Filters",
    "weapons.about_title": "ABOUT THE WEAPON DATABASE",
    "weapons.about_p1": "Weapon statistics are loaded dynamically from the Apex//Analyzer PostgreSQL database. Damage values, fire rate and magazine capacity are used by the custom scoring model to calculate statistical weapon ratings.",
    "weapons.about_p2": "The current Meta Score is an experimental analytical value and does not represent an official Electronic Arts or Respawn Entertainment ranking.",

    // Tier List (tierlist.html)
    "tierlist.title": "WEAPON TIER LIST",
    "tierlist.stat_weapons": "WEAPONS",
    "tierlist.stat_dps": "AVERAGE DPS",
    "tierlist.stat_top": "TOP META",
    "tierlist.stat_classes": "WEAPON CLASSES",
    "tierlist.desc": "Statistical ranking generated from the current weapon database.",
    "tierlist.method_eyebrow": "METHODOLOGY",
    "tierlist.method_title": "HOW THE TIER LIST IS GENERATED",
    "tierlist.m1_title": "STATISTICAL MODEL",
    "tierlist.m1_body": "Every weapon receives a custom Analyzer Score based on selected attributes stored in the Apex//Analyzer database.",
    "tierlist.m2_title": "SCORE INPUTS",
    "tierlist.m2_body": "The current model evaluates body damage, rounds per minute and Level III magazine capacity.",
    "tierlist.m3_title": "TIER THRESHOLDS",
    "tierlist.m4_title": "MODEL LIMITATIONS",
    "tierlist.m4_body": "The current score does not yet account for recoil, reload time, projectile speed, attachments, range, accuracy or weapon-class-specific behavior.",
    "tierlist.notice": "The Analyzer Tier List is an experimental statistical model. It is not an official Electronic Arts or Respawn Entertainment ranking.",
    "tierlist.empty_tier": "No weapons currently meet the requirements for this tier.",

    // Weapon Details (weapon.html)
    "wd.perf_profile": "PERFORMANCE PROFILE",
    "wd.core_stats": "CORE STATISTICS",
    "wd.dps_desc": "Theoretical body-shot damage per second",
    "wd.rpm_desc": "Rounds fired per minute",
    "wd.body_desc": "Damage caused by a body hit",
    "wd.head_lbl": "HEAD DAMAGE",
    "wd.head_desc": "Damage caused by a headshot",
    "wd.leg_lbl": "LEG DAMAGE",
    "wd.leg_desc": "Damage caused by a leg hit",
    "wd.hs_mult": "HEADSHOT MULTIPLIER",
    "wd.hs_desc": "Head damage divided by body damage",
    "wd.combat_profile": "COMBAT PROFILE",
    "wd.strengths": "Strengths",
    "wd.weaknesses": "Weaknesses",
    "wd.playstyle": "Recommended Playstyle",
    "wd.ammo_cap": "AMMUNITION CAPACITY",
    "wd.mag_sizes": "MAGAZINE SIZES",
    "wd.base": "BASE",
    "wd.stat_interp": "STATISTICAL INTERPRETATION",
    "wd.summary": "ANALYZER SUMMARY",
    "wd.how_works": "HOW THE ANALYZER WORKS",
    "wd.back_btn": "← Back to Weapon Database",
    "wd.m_meta_body": "The Meta Score is a custom statistical rating developed for Apex//Analyzer. The current model evaluates body damage, fire rate and Level III magazine capacity.",
    "wd.m_dps_title": "DPS CALCULATION",
    "wd.m_dps_body": "Theoretical DPS is calculated from body damage and rounds per minute using the following formula:",
    "wd.m_tier_title": "TIER CLASSIFICATION",
    "wd.m_tier_body": "Weapons are grouped according to their Analyzer Score:",
    "wd.points": "points",

    // Lábléc
    "footer.modules": "APEX//ANALYZER MODULES",
    "footer.tracker": "Player Tracker",
    "footer.weapons": "Weapon Database",
    "footer.comparison": "Weapon Comparison",
    "footer.tierlist": "Weapon Tier List",
    "footer.thesis": "Full-Stack Web Application developed as a Bachelor's Thesis Project",
    "footer.uni": "Gábor Dénes University",
    "footer.dev": "Developed by Tibor Jenei"
  },

  hu: {
    // Navigáció & Fejléc
    "nav.home": "Kezdőlap",
    "nav.meta": "Pro Meta Radar",
    "nav.dashboard": "Vezérlőpult",
    "nav.dashboard_short": "Vezérlőpult",
    "nav.main": "Főoldal",
    "nav.return_main": "Vissza a főoldalra",
    "nav.weapons": "Fegyver Adatbázis",
    "nav.tierlist": "Tier Lista",
    "nav.tierlist_full": "Fegyver Tier Lista",
    "hero.subtitle": "Nincs több találgatás. Csak tiszta statok.",
    "meta.subtitle": "ALGS Pro Meta Radar & Felszerelés Tervező",
    "weapons.subtitle": "Fegyver Analitikai Adatbázis",
    "tierlist.subtitle": "Fegyver Analitika",
    "wdetails.subtitle": "Fegyver Elemzés",

    // Live Info Banner
    "banner.server": "EU SZERVER:",
    "banner.algs": "ALGS Hivatalos Versenynaptár",
    "banner.patch": "Legújabb Apex Hírek & Frissítések",

    // Főoldal Kártyák
    "home.season_live": "31. SZEZON ÉLŐBEN",
    "home.season_sub": "HÁTRALÉVŐ IDŐ A KÖVETKEZŐ SZEZONIG",
    "home.days": "NAP",
    "home.hours": "ÓRA",
    "home.mins": "PERC",
    "home.secs": "MP",
    "home.map_title": "ÉLŐ PÁLYA ROTÁCIÓ",
    "home.map_sub": "AKTUÁLIS BATTLE ROYALE PÁLYA",
    "home.ranked_rot": "RANGSOROLT ROTÁCIÓ",
    "home.remaining": "Hátralévő:",
    "home.next": "KÖVETKEZŐ:",
    "home.weapon_title": "KIEMELT FEGYVER",
    "home.weapon_sub": "A MAI META AJÁNLAT",
    "home.body_damage": "TEST SEBZÉS",
    "home.meta_score": "META PONTSZÁM",
    "home.tier": "KATEGÓRIA",

    // Player Quick Widget
    "pw.hub_title": "👤 SZEMÉLYES JÁTÉKOS KÖZPONT",
    "pw.hub_desc": "Tűzd ki az Apex azonosítód, hogy itt lásd az élő Rangod, RP-d és aktív Legendád.",
    "pw.placeholder": "Add meg az EA / Apex ID-d...",
    "pw.pin_btn": "KITŰZÉS",
    "pw.tab_stats": "👤 STATISZTIKA",
    "pw.tab_actions": "⚡ MŰVELETEK",
    "pw.change_id": "ID cseréje",
    "pw.actions_desc": "Ugorj közvetlenül az élő elemző eszközeidhez:",
    "pw.go_tracker": "Élő Session Követő →",
    "pw.go_builder": "Loadout Tervező →",

    // Meta Radar (meta.html)
    "meta.radar_title": "ALGS VERSENY RADAR & ÉLŐ PÁLYA ROTÁCIÓ",
    "meta.radar_sub": "Élő szerver rotációs adatok és versenysport meta",
    "meta.stream_btn": "Hivatalos ALGS Közvetítés ↗",
    "meta.builder_title": "Felszerelés Szinergia Tervező",
    "meta.primary_lbl": "Elsődleges fegyver:",
    "meta.secondary_lbl": "Másodlagos fegyver:",
    "meta.analyze_btn": "Szinergia Elemzése",
    "meta.synergy_rating": "SZINERGIA ÉRTÉKELÉS",
    "meta.close_range": "Közelharc",
    "meta.mid_range": "Középtáv",
    "meta.long_range": "Távolsági",
    "meta.pro_loadouts": "ALGS Pro Meta Felszerelések",
    "meta.pro_comps": "Top ALGS Legenda Összeállítások",
    "meta.method_title": "ADATFORRÁSOK & SZINERGIA MÓDSZERTAN",
    "meta.method_body": "Az élő pálya rotáció valós időben a Mozambique API-ból érkezik. A Loadout Szinergia Modellt a backend heurisztikus motorunk számítja a fegyverek Meta pontszáma, elméleti DPS-e, lőtáv-lefedettsége (Közel / Közép / Távol) és lőszer-diverzitása alapján.",
    "meta.method_note": "Átláthatósági megjegyzés: A szinergia százalékok egy szabályalapú analitikai modellt tükröznek, nem hivatalos Respawn telemetriát. Az ALGS ajánlások kurált versenysport adatokon alapulnak.",
    "meta.avg_dps": "Átlagos Loadout DPS:",
    "meta.ends_in": "Hátralévő idő:",
    "meta.next_map": "Következő:",
    "meta.load_builder": "Betöltés a Tervezőbe",
    "meta.pick_rate": "Választás:",
    "weapons.loading": "Fegyver adatbázis betöltése...",
    "weapons.load_error": "Nem sikerült betölteni a fegyver adatbázist.",
    "weapons.empty_title": "Nincs találat",
    "weapons.empty_desc": "Próbáld meg módosítani a keresési vagy szűrési feltételeket.",
    "weapons.card_damage": "Sebzés",
    "weapons.card_meta": "Meta Pont",
    "weapons.view_details": "RÉSZLETEK →",


    // Dashboard & Session Tracker (analyze.html)
    "dash.tracker_title": "Játékos Kereső",
    "dash.player_lbl": "Játékos neve:",
    "dash.player_placeholder": "Add meg a játékos nevét...",
    "dash.search_btn": "Játékos keresése",
    "dash.main_legend": "Fő Legenda:",
    "dash.level": "Szint:",
    "dash.rank": "Rang:",
    "dash.platform": "Platform:",
    "dash.compare_title": "Fegyver Összehasonlítás",
    "dash.weapon1": "1. Fegyver:",
    "dash.weapon2": "2. Fegyver:",
    "dash.compare_btn": "Összehasonlítás",
    "dash.compare_placeholder": "Válassz két fegyvert az összehasonlításhoz",
    "dash.calc_title": "DPS Kalkulátor",
    "dash.weapon_lbl": "Fegyver:",
    "dash.hitzone_lbl": "Találati zóna:",
    "dash.mag_lbl": "Tár mérete:",
    "dash.calc_btn": "Számítás",
    "dash.calc_placeholder": "Válassz fegyvert és nyomd meg a Számítás gombot",
    "dash.session_title": "Élő Session & Meccs Követő",
    "dash.session_sub": "Meccsenkénti Kill, Sebzés és RP változást követ adatbázis pillanatképekkel",
    "dash.session_idle": "Keress rá egy játékosra a Játékos Keresőben, majd indíts élő sessiont a meccsenkénti haladás követéséhez.",
    "dash.start_session": "Élő Session Indítása",
    "dash.matches": "Meccsek",
    "dash.kills": "Ölések",
    "dash.damage": "Sebzés",
    "dash.net_rp": "Nettó RP",
    "dash.sync_session": "Szinkronizálás Most",
    "dash.end_session": "Session Lezárása",
    "session.method_title": "HOGYAN MŰKÖDIK AZ ÉLŐ SESSION KÖVETÉS?",
    "session.method_body": "Munkamenet indításakor a backend rögzít egy kiindulási pillanatképet a statisztikáidról a Mozambique API-ból a PostgreSQL adatbázisba. 60 másodpercenként (vagy kézi szinkronizáláskor) az új állapotot összeveti az előzővel a meccsenkénti változásokhoz:",
    "session.method_note": "Pontossági megjegyzés: A külső API csak az aktív Legendád bannerére felszerelt trackereket látja. A pontos meccsenkénti Kill és Damage méréshez szereld fel mindkettőt a játékban indítás előtt.",

    // Weapons Database (weapons.html)
    "weapons.title": "FEGYVER ADATBÁZIS",
    "weapons.desc": "Böngéssz, keress és szűrj az Apex//Analyzer PostgreSQL adatbázisában tárolt fegyverek között.",
    "weapons.search_lbl": "Keresés",
    "weapons.search_placeholder": "Keresés fegyver neve alapján...",
    "weapons.class_lbl": "Fegyver kategória",
    "weapons.all_classes": "Összes kategória",
    "weapons.sort_lbl": "Rendezés",
    "weapons.reset_btn": "Szűrők törlése",
    "weapons.about_title": "A FEGYVER ADATBÁZISRÓL",
    "weapons.about_p1": "A fegyverstatisztikák dinamikusan töltődnek be az Apex//Analyzer PostgreSQL adatbázisából. A sebzési értékek, a tűzgyorsaság és a tárkapacitás alapján az egyedi pontozó modellünk számítja ki a statisztikai értékeléseket.",
    "weapons.about_p2": "A jelenlegi Meta Pontszám egy kísérleti analitikai érték, nem pedig az Electronic Arts vagy a Respawn Entertainment hivatalos rangsora.",

    // Tier List (tierlist.html)
    "tierlist.title": "FEGYVER TIER LISTA",
    "tierlist.stat_weapons": "FEGYVEREK",
    "tierlist.stat_dps": "ÁTLAGOS DPS",
    "tierlist.stat_top": "TOP META",
    "tierlist.stat_classes": "KATEGÓRIÁK",
    "tierlist.desc": "Az aktuális fegyveradatbázisból generált statisztikai rangsor.",
    "tierlist.method_eyebrow": "MÓDSZERTAN",
    "tierlist.method_title": "HOGYAN KÉSZÜL A TIER LISTA?",
    "tierlist.m1_title": "STATISZTIKAI MODELL",
    "tierlist.m1_body": "Minden fegyver egyedi Analyzer Pontszámot kap az Apex//Analyzer adatbázisban tárolt tulajdonságai alapján.",
    "tierlist.m2_title": "BEMENETI ADATOK",
    "tierlist.m2_body": "A jelenlegi modell a test sebzést, a percenkénti lövésszámot (RPM) és a 3-as szintű tárkapacitást értékeli.",
    "tierlist.m3_title": "TIER HATÁRÉRTÉKEK",
    "tierlist.m4_title": "MODELL KORLÁTAI",
    "tierlist.m4_body": "A jelenlegi pontszám még nem veszi figyelembe a visszarúgást, az újratöltési időt, a lövedék sebességét, a kiegészítőket, a hatótávot és a pontosságot.",
    "tierlist.notice": "Az Analyzer Tier Lista egy kísérleti statisztikai modell. Nem hivatalos Electronic Arts vagy Respawn Entertainment rangsor.",
    "tierlist.empty_tier": "Jelenleg egyetlen fegyver sem éri el ennek a kategóriának a követelményeit.",

    // Weapon Details (weapon.html)
    "wd.perf_profile": "TELJESÍTMÉNY PROFIL",
    "wd.core_stats": "ALAP STATISZTIKÁK",
    "wd.dps_desc": "Elméleti test-sebzés másodpercenként",
    "wd.rpm_desc": "Percenként leadott lövések száma",
    "wd.body_desc": "Testtalálat által okozott sebzés",
    "wd.head_lbl": "FEJ SEBZÉS",
    "wd.head_desc": "Fejlövés által okozott sebzés",
    "wd.leg_lbl": "LÁB SEBZÉS",
    "wd.leg_desc": "Lábtalálat által okozott sebzés",
    "wd.hs_mult": "FEJLÖVÉS SZORZÓ",
    "wd.hs_desc": "Fejsebzés osztva a testsebzéssel",
    "wd.combat_profile": "HARCI PROFIL",
    "wd.strengths": "Erősségek",
    "wd.weaknesses": "Gyengeségek",
    "wd.playstyle": "Ajánlott játékstílus",
    "wd.ammo_cap": "LŐSZER KAPACITÁS",
    "wd.mag_sizes": "TÁR MÉRETEK",
    "wd.base": "ALAP",
    "wd.stat_interp": "STATISZTIKAI ÉRTELMEZÉS",
    "wd.summary": "ANALYZER ÖSSZEFOGLALÓ",
    "wd.how_works": "HOGYAN MŰKÖDIK AZ ANALYZER?",
    "wd.back_btn": "← Vissza a Fegyver Adatbázishoz",
    "wd.m_meta_body": "A Meta Pontszám egy az Apex//Analyzerhez fejlesztett egyedi statisztikai értékelés. A jelenlegi modell a testsebzést, a tűzgyorsaságot és a 3-as szintű tárkapacitást értékeli.",
    "wd.m_dps_title": "DPS SZÁMÍTÁS",
    "wd.m_dps_body": "Az elméleti DPS-t a testsebzésből és a percenkénti lövésszámból (RPM) számítjuk az alábbi képlettel:",
    "wd.m_tier_title": "TIER BESOROLÁS",
    "wd.m_tier_body": "A fegyvereket az Analyzer Pontszámuk alapján soroljuk kategóriákba:",
    "wd.points": "pont",

    // Lábléc
    "footer.modules": "APEX//ANALYZER MODULOK",
    "footer.tracker": "Játékos Kereső",
    "footer.weapons": "Fegyver Adatbázis",
    "footer.comparison": "Fegyver Összehasonlítás",
    "footer.tierlist": "Fegyver Tier Lista",
    "footer.thesis": "Szakdolgozati projektként fejlesztett Full-Stack webalkalmazás",
    "footer.uni": "Gábor Dénes Egyetem",
    "footer.dev": "Fejlesztette: Jenei Tibor"
  }
};

const LANG_STORAGE_KEY = "apex_lang";

window.getCurrentLang = function () {
  return localStorage.getItem(LANG_STORAGE_KEY) || "en";
};

window.t = function (key) {
  const lang = window.getCurrentLang();
  return TRANSLATIONS[lang]?.[key] || TRANSLATIONS.en[key] || key;
};

window.setLanguage = function (lang) {
  if (!TRANSLATIONS[lang]) return;
  localStorage.setItem(LANG_STORAGE_KEY, lang);
  document.documentElement.lang = lang;
  applyTranslations();
  updateLangSwitcherUI();
  window.dispatchEvent(new CustomEvent("languageChanged", { detail: { lang } }));
};

function ensureLangSwitcherMounted() {
  if (document.querySelector(".lang-switcher")) return;

  const navList = document.querySelector("#main-header nav ul");
  if (!navList) return;

  if (!document.getElementById("i18n-auto-styles")) {
    const style = document.createElement("style");
    style.id = "i18n-auto-styles";
    style.textContent = `
      #main-header { position: relative; z-index: 9999; }
      #main-header nav ul { display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap; }
      .lang-switcher { display: inline-flex; align-items: center; border: 1px solid rgba(255, 107, 0, 0.45); border-radius: 4px; overflow: hidden; margin-left: 0.4rem; position: relative; z-index: 10000; }
      .lang-switch-btn { background: transparent; border: none; color: #94a3b8; font-size: 0.72rem; font-weight: 700; padding: 0.3rem 0.55rem; cursor: pointer; }
      .lang-switch-btn.active { background: #ff6b00; color: #0f172a; }
    `;
    document.head.appendChild(style);
  }

  const li = document.createElement("li");
  li.innerHTML = `
    <div class="lang-switcher" aria-label="Language Switcher">
      <button type="button" class="lang-switch-btn" data-lang="en" onclick="setLanguage('en')">EN</button>
      <button type="button" class="lang-switch-btn" data-lang="hu" onclick="setLanguage('hu')">HU</button>
    </div>
  `;
  navList.appendChild(li);
}

function applyTranslations() {
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    if (key) el.textContent = window.t(key);
  });

  document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    const key = el.getAttribute("data-i18n-placeholder");
    if (key) el.setAttribute("placeholder", window.t(key));
  });
}

function updateLangSwitcherUI() {
  const current = window.getCurrentLang();
  document.querySelectorAll(".lang-switch-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.lang === current);
  });
}

document.addEventListener("DOMContentLoaded", () => {
  ensureLangSwitcherMounted();
  document.documentElement.lang = window.getCurrentLang();
  applyTranslations();
  updateLangSwitcherUI();
});
