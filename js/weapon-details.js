const BASE_URL = window.ApexAnalyzer?.baseUrl
    || (
        window.location.hostname === "localhost"
        || window.location.hostname === "127.0.0.1"
            ? "http://localhost:3000"
            : "https://apex-legends-analyzer-1.onrender.com"
    );

const loadingElement = document.getElementById("weapon-details-loading");
const errorElement = document.getElementById("weapon-details-error");
const contentElement = document.getElementById("weapon-details-content");

let cachedWeaponDetail = null;

function getLang() {
    return typeof window.getCurrentLang === "function" ? window.getCurrentLang() : "en";
}

async function loadWeaponDetails() {
    const weaponId = getWeaponIdFromUrl();

    if (!weaponId) {
        showError(getLang() === "hu" ? "Hiányzó fegyver azonosító." : "Missing weapon identifier.");
        return;
    }

    try {
        const response = await fetch(
            `${BASE_URL}/api/weapons/${encodeURIComponent(weaponId)}`
        );

        if (response.status === 404) {
            throw new Error(getLang() === "hu" ? "A fegyver nem található." : "Weapon not found.");
        }

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        cachedWeaponDetail = await response.json();
        renderWeaponDetails(cachedWeaponDetail);

    } catch (error) {
        console.error("Weapon details error:", error);
        showError(error.message || "Weapon details are unavailable.");
    }
}

function getWeaponIdFromUrl() {
    const parameters = new URLSearchParams(window.location.search);
    return parameters.get("id");
}

function renderWeaponDetails(weapon) {
    if (!weapon) return;
    const lang = getLang();

    const damage = weapon.damage || {};
    const magazines = weapon.mag_sizes || {};

    const headDamage = Number(damage.head) || 0;
    const bodyDamage = Number(damage.body) || 0;
    const legDamage = Number(damage.leg) || 0;

    const rpm = Number(weapon.rpm) || 0;

    const dps = Number.isFinite(Number(weapon.dps))
        ? Number(weapon.dps)
        : Math.round((bodyDamage * rpm) / 60);

    const metaScore = Number(weapon.metaScore) || 0;
    const tier = String(weapon.tier || "C").toUpperCase();
    const stars = weapon.stars || "☆☆☆☆☆";

    const headshotMultiplier = bodyDamage > 0
        ? (headDamage / bodyDamage).toFixed(2)
        : "0.00";

    setText("weapon-detail-name", weapon.name || "Unknown Weapon");
    setText("weapon-detail-class", weapon.class || "Unknown Class");

    const tierLabel = lang === "hu" ? `${tier} KATEGÓRIA` : `${tier} TIER`;
    setText("weapon-detail-tier", tierLabel);
    setText("weapon-detail-stars", stars);
    setText("weapon-detail-meta-score", `${metaScore} / 10`);

    const tierElement = document.getElementById("weapon-detail-tier");
    if (tierElement) {
        tierElement.dataset.tier = tier;
    }

    setText("weapon-detail-dps", dps);
    setText("weapon-detail-rpm", rpm);
    setText("weapon-detail-body", bodyDamage);
    setText("weapon-detail-head", headDamage);
    setText("weapon-detail-leg", legDamage);
    setText("weapon-detail-head-multiplier", `${headshotMultiplier}×`);

    setText("weapon-mag-base", getMagazineValue(magazines.base));
    setText("weapon-mag-level1", getMagazineValue(magazines.level1));
    setText("weapon-mag-level2", getMagazineValue(magazines.level2));
    setText("weapon-mag-level3", getMagazineValue(magazines.level3));

    const combatProfile = createWeaponCombatProfile({
        weapon,
        bodyDamage,
        rpm,
        dps,
        metaScore,
        lang
    });

    renderCombatList("weapon-strengths", combatProfile.strengths, "strength");
    renderCombatList("weapon-weaknesses", combatProfile.weaknesses, "weakness");
    setText("weapon-playstyle", combatProfile.playstyle);

    const analysisElement = document.getElementById("weapon-analysis-text");
    if (analysisElement) {
        analysisElement.innerHTML = generateWeaponAnalysis({
            weapon,
            bodyDamage,
            rpm,
            dps,
            metaScore,
            tier,
            lang
        });
    }

    document.title = `${weapon.name || "Weapon"} | Apex//Analyzer`;

    hideLoading();
    showContent();
}

function generateWeaponAnalysis({
    weapon,
    bodyDamage,
    rpm,
    dps,
    metaScore,
    tier,
    lang
}) {
    const weaponName = weapon.name || (lang === "hu" ? "Ez a fegyver" : "This weapon");
    const weaponClass = weapon.class || (lang === "hu" ? "fegyver" : "weapon");

    if (lang === "hu") {
        let damageDesc = bodyDamage >= 35
            ? "magas lövésenkénti sebzést"
            : bodyDamage >= 18
                ? "kiegyensúlyozott lövésenkénti sebzést"
                : "alacsonyabb lövésenkénti sebzést";

        let fireRateDesc = rpm >= 700
            ? "nagyon magas tűzgyorsasággal"
            : rpm >= 450
                ? "kiegyensúlyozott tűzgyorsasággal"
                : "lassabb tűzgyorsasággal";

        let tierDesc;
        switch (tier) {
            case "S":
                tierDesc = "A jelenlegi Analyzer modell a csúcsteljesítményű kategóriába sorolja.";
                break;
            case "A":
                tierDesc = "A jelenlegi Analyzer modell erős, megbízható választásként értékeli.";
                break;
            case "B":
                tierDesc = "A jelenlegi Analyzer modell kiegyensúlyozott vagy szituációs opcióként értékeli.";
                break;
            default:
                tierDesc = "A jelenlegi Analyzer modell alacsonyabb statisztikai pontszámot ad neki, bár a valós hatékonysága nagyban függ a pontosságtól, a helyezkedéstől és a játékstílustól.";
        }

        return `
            A(z) <strong>${weaponName}</strong> a(z) <strong>${weaponClass}</strong> kategóriába tartozik.
            Ötvözi a ${damageDesc} a ${fireRateDesc}, ami elméleti <strong>${dps} test-DPS</strong> értéket eredményez.
            Jelenlegi Analyzer Meta Pontszáma: <strong>${metaScore}/10</strong>.
            ${tierDesc}
        `;
    }

    let damageDescription = bodyDamage >= 35
        ? "high per-shot damage"
        : bodyDamage >= 18
            ? "solid per-shot damage"
            : "lower per-shot damage";

    let fireRateDescription = rpm >= 700
        ? "a very high fire rate"
        : rpm >= 450
            ? "a balanced fire rate"
            : "a slower fire rate";

    let tierDescription;
    switch (tier) {
        case "S":
            tierDescription = "The current Analyzer model classifies it as a top-performing option.";
            break;
        case "A":
            tierDescription = "The current Analyzer model classifies it as a strong overall option.";
            break;
        case "B":
            tierDescription = "The current Analyzer model classifies it as a balanced or situational option.";
            break;
        default:
            tierDescription = "The current Analyzer model gives it a lower statistical rating, although real effectiveness still depends on accuracy, positioning and play style.";
    }

    return `
        ${weaponName} is classified as a ${weaponClass}.
        It combines ${damageDescription} with ${fireRateDescription},
        producing a theoretical body-shot DPS of ${dps}.
        Its current Analyzer Meta Score is ${metaScore}/10.
        ${tierDescription}
    `;
}

function createWeaponCombatProfile({
    weapon,
    bodyDamage,
    rpm,
    dps,
    metaScore,
    lang
}) {
    const strengths = [];
    const weaknesses = [];

    const magazines = weapon.mag_sizes || {};
    const levelThreeMagazine = Number(magazines.level3) || 0;
    const weaponClass = String(weapon.class || "").trim();

    if (lang === "hu") {
        if (bodyDamage >= 35) strengths.push("Magas sebzés sikeres testtalálat esetén.");
        else if (bodyDamage >= 18) strengths.push("Stabil lövésenkénti testsebzés.");
        else weaknesses.push("Alacsony egyedi lövésenkénti sebzés.");

        if (rpm >= 700) strengths.push("Nagyon magas tűzgyorsaság a folyamatos közelharci nyomáshoz.");
        else if (rpm >= 450) strengths.push("Kiegyensúlyozott tűzgyorsaság a folyamatos tűzharcokhoz.");
        else if (rpm <= 150) weaknesses.push("A lassabb tűzgyorsaság miatt a mellélövések jobban büntetnek.");

        if (dps >= 190) strengths.push("Kiemelkedő elméleti test-DPS.");
        else if (dps >= 150) strengths.push("Versenyképes elméleti sebzéskibocsátás.");
        else if (dps < 100) weaknesses.push("Korlátozott folyamatos sebzéskibocsátás.");

        if (levelThreeMagazine >= 28) strengths.push("Nagy 3-as szintű tárkapacitás.");
        else if (levelThreeMagazine > 0 && levelThreeMagazine <= 8) weaknesses.push("A kis tár pontos célzást igényel.");

        if (metaScore >= 8) strengths.push("Erős eredmény a jelenlegi Analyzer modellben.");
        else if (metaScore <= 4) weaknesses.push("Alacsonyabb statisztikai értékelés a jelenlegi Analyzer modellben.");

        const playstylesHu = {
            "Assault Rifle": "Leginkább sokoldalú középtávú harcokra alkalmas. Használj kontrollált sorozatokat és fedezéket a folyamatos nyomás fenntartásához.",
            "SMG": "Agresszív közelharci játékstílushoz ajánlott. Használd ki a mozgékonyságot és a gyors célkövetést a magas tűzgyorsaság mellett.",
            "Shotgun": "Közvetlen közelharcra tervezve. Harcolj ajtók, sarkok és fedezékek körül, ahol a nagy pillanatnyi sebzés érvényesül.",
            "Sniper": "Nagy távolságú precíziós lövésekhez ajánlott. Priorizáld a jó pozíciót, a tiszta rálátást és a pontos nyitólövéseket.",
            "Marksman": "Közép- és hosszútávon hatékony. Tartsd a távolságot, és gyakorolj kontrollált nyomást pontos követő lövésekkel.",
            "LMG": "Folyamatos tűzre és területkontrollra ideális. Használd a nagy tárat az ellenfelek visszaszorítására.",
            "Pistol": "Rugalmas másodlagos fegyverként a leghatékonyabb gyors fegyverváltáshoz és sérült ellenfelek befejezéséhez."
        };

        const playstyle = playstylesHu[weaponClass]
            || "Igazítsd a helyezkedést és a harci távolságot a fegyver sebzéséhez, tűzgyorsaságához és tárkapacitásához.";

        if (strengths.length === 0) strengths.push("Szituációs előnyt nyújt a saját szerepkörében használva.");
        if (weaknesses.length === 0) weaknesses.push("A teljesítmény nagyban függ a pontosságtól és a helyezkedéstől.");

        return { strengths, weaknesses, playstyle };
    }

    if (bodyDamage >= 35) strengths.push("High damage per successful body hit.");
    else if (bodyDamage >= 18) strengths.push("Solid per-shot body damage.");
    else weaknesses.push("Low damage per individual shot.");

    if (rpm >= 700) strengths.push("Very high fire rate for sustained close-range pressure.");
    else if (rpm >= 450) strengths.push("Balanced fire rate for continuous engagements.");
    else if (rpm <= 150) weaknesses.push("Slow fire rate makes missed shots more punishing.");

    if (dps >= 190) strengths.push("Excellent theoretical body-shot DPS.");
    else if (dps >= 150) strengths.push("Competitive theoretical damage output.");
    else if (dps < 100) weaknesses.push("Limited sustained damage output.");

    if (levelThreeMagazine >= 28) strengths.push("Large Level III magazine capacity.");
    else if (levelThreeMagazine > 0 && levelThreeMagazine <= 8) weaknesses.push("Small magazine requires accurate shot placement.");

    if (metaScore >= 8) strengths.push("Strong result in the current Analyzer model.");
    else if (metaScore <= 4) weaknesses.push("Lower statistical rating in the current Analyzer model.");

    const playstylesEn = {
        "Assault Rifle": "Best suited for adaptable medium-range engagements. Use controlled bursts and cover to maintain consistent pressure.",
        "SMG": "Recommended for aggressive close-range play. Use movement and fast target tracking to exploit its fire rate.",
        "Shotgun": "Designed for close-quarters combat. Fight around doors, corners and cover where burst damage is most effective.",
        "Sniper": "Recommended for long-range precision. Prioritize positioning, clear sight lines and accurate opening shots.",
        "Marksman": "Effective at medium and long range. Maintain distance and apply controlled pressure with accurate follow-up shots.",
        "LMG": "Best used for sustained fire and area control. Use the magazine capacity to pressure enemies and deny movement.",
        "Pistol": "Most effective as a flexible secondary weapon for quick swaps, finishing damaged opponents or conserving primary ammunition."
    };

    const playstyle = playstylesEn[weaponClass]
        || "Adapt positioning and engagement distance to the weapon's damage, fire rate and magazine capacity.";

    if (strengths.length === 0) strengths.push("Provides situational value when used within its intended role.");
    if (weaknesses.length === 0) weaknesses.push("Performance still depends on accuracy, positioning and player execution.");

    return { strengths, weaknesses, playstyle };
}

function getMagazineValue(value) {
    const numericValue = Number(value);
    return Number.isFinite(numericValue) ? numericValue : "N/A";
}

function renderCombatList(elementId, items, type) {
    const element = document.getElementById(elementId);
    if (!element) return;

    const symbol = type === "strength" ? "✔" : "✖";
    element.innerHTML = items
        .map(item => `
            <li class="weapon-combat-item ${type}">
                <span>${symbol}</span>
                <p>${item}</p>
            </li>
        `)
        .join("");
}

function setText(elementId, value) {
    const element = document.getElementById(elementId);
    if (element) element.textContent = value;
}

function hideLoading() {
    if (loadingElement) loadingElement.hidden = true;
}

function showContent() {
    if (contentElement) contentElement.hidden = false;
}

function showError(message) {
    hideLoading();
    if (contentElement) contentElement.hidden = true;
    if (errorElement) {
        errorElement.textContent = message;
        errorElement.hidden = false;
    }
}

window.addEventListener("languageChanged", () => {
    if (cachedWeaponDetail) {
        renderWeaponDetails(cachedWeaponDetail);
    }
});

document.addEventListener("DOMContentLoaded", loadWeaponDetails);