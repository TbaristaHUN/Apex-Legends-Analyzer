/* Apex//Analyzer - Weapon Tier List */

const BASE_URL = window.ApexAnalyzer?.baseUrl
    || (
        window.location.hostname === "localhost"
        || window.location.hostname === "127.0.0.1"
            ? "http://localhost:3000"
            : "https://apex-legends-analyzer-1.onrender.com"
    );

const TIER_ORDER = ["S", "A", "B", "C"];
let cachedTierWeapons = [];

function trTier(key, fallback) {
    return typeof window.t === "function" ? window.t(key) : fallback;
}

function renderTierListContent(weapons) {
    const container = document.getElementById("tier-list-container");
    if (!container) return;

    if (!weapons || weapons.length === 0) {
        container.innerHTML = `
            <p class="tier-list-error">
                ${trTier("tierlist.no_data", "No weapon data is currently available.")}
            </p>
        `;
        return;
    }

    const groupedWeapons = groupWeaponsByTier(weapons);

    container.innerHTML = TIER_ORDER
        .map((tier) => renderTierSection(tier, groupedWeapons[tier] || []))
        .join("");
}

async function loadTierList() {
    const container = document.getElementById("tier-list-container");
    if (!container) return;

    try {
        const response = await fetch(`${BASE_URL}/api/weapons/top-meta?limit=50`);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);

        const data = await response.json();
        cachedTierWeapons = Array.isArray(data.weapons) ? data.weapons : [];
        renderTierListContent(cachedTierWeapons);
    } catch (error) {
        console.error("Tier list error:", error);
        container.innerHTML = `
            <p class="tier-list-error">
                ${trTier("tierlist.unavailable", "Weapon rankings are currently unavailable.")}
            </p>
        `;
    }
}

function groupWeaponsByTier(weapons) {
    return weapons.reduce((groups, weapon) => {
        const tier = weapon.tier || "C";
        if (!groups[tier]) groups[tier] = [];
        groups[tier].push(weapon);
        return groups;
    }, {});
}

function renderTierSection(tier, weapons) {
    const emptyMsg = trTier(
        "tierlist.empty_tier",
        "No weapons currently meet the requirements for this tier."
    );

    return `
        <section class="tier-section tier-${tier.toLowerCase()}">

            <div class="tier-label">
                <span class="tier-letter">${tier}</span>

                <div>
                    <h2>${tier} ${trTier("home.tier", "TIER")}</h2>
                    <p>${getTierDescription(tier)}</p>
                </div>
            </div>

            <div class="tier-weapons">
                ${
                    weapons.length > 0
                        ? weapons.map(renderWeaponCard).join("")
                        : `<p class="empty-tier">${emptyMsg}</p>`
                }
            </div>

        </section>
    `;
}

function renderWeaponCard(weapon) {
    const detailUrl = weapon.id ? `weapon.html?id=${encodeURIComponent(weapon.id)}` : "weapons.html";
    const inspectLabel = trTier("weapons.view_details", "VIEW DETAILS →");

    return `
        <a href="${detailUrl}" class="tier-weapon-card" style="text-decoration: none; color: inherit; display: flex; flex-direction: column; justify-content: space-between; transition: transform 0.18s ease, border-color 0.18s ease;"
           onmouseover="this.style.transform='translateY(-3px)'; this.style.borderColor='#ff6b00';"
           onmouseout="this.style.transform='translateY(0)'; this.style.borderColor='';">

            <div>
                <h3>${weapon.name}</h3>
                <p>${weapon.class}</p>
            </div>

            <div class="tier-weapon-rating">
                <span class="tier-stars">
                    ${weapon.stars || "☆☆☆☆☆"}
                </span>

                <strong>
                    ${weapon.metaScore ?? "N/A"} / 10
                </strong>
            </div>

            <div class="tier-weapon-stats">
                <span>DPS: ${weapon.dps ?? 0}</span>
                <span>RPM: ${weapon.rpm ?? 0}</span>
            </div>

            <div style="margin-top: 0.55rem; font-size: 0.68rem; color: #ff6b00; font-weight: 700; letter-spacing: 0.5px; text-align: right;">
                ${inspectLabel}
            </div>

        </a>
    `;
}

function getTierDescription(tier) {
    const lang = typeof window.getCurrentLang === "function" ? window.getCurrentLang() : "en";

    const descriptions = {
        en: {
            S: "Highest statistical performance",
            A: "Strong overall performance",
            B: "Balanced or situational performance",
            C: "Lower score under the current model"
        },
        hu: {
            S: "Legmagasabb statisztikai teljesítmény",
            A: "Erős általános teljesítmény",
            B: "Kiegyensúlyozott vagy szituációs teljesítmény",
            C: "Alacsonyabb pontszám a jelenlegi modellben"
        }
    };

    return descriptions[lang]?.[tier] || descriptions.en[tier] || "";
}

async function loadTierStatistics() {
    try {
        const response = await fetch(`${BASE_URL}/api/weapons/top-meta?limit=100`);
        if (!response.ok) throw new Error();

        const data = await response.json();
        const weapons = Array.isArray(data.weapons) ? data.weapons : [];
        if (weapons.length === 0) return;

        document.getElementById("tier-weapon-count").textContent = weapons.length;

        const averageDps =
            weapons.reduce((sum, weapon) => sum + weapon.dps, 0) / weapons.length;
        document.getElementById("tier-average-dps").textContent = Math.round(averageDps);

        const topWeapon = weapons[0];
        document.getElementById("tier-top-weapon").textContent = topWeapon.name;

        const classCount = new Set(weapons.map((weapon) => weapon.class)).size;
        document.getElementById("tier-class-count").textContent = classCount;
    } catch (error) {
        console.error("Tier statistics error:", error);
    }
}

window.addEventListener("languageChanged", () => {
    if (cachedTierWeapons.length > 0) {
        renderTierListContent(cachedTierWeapons);
    }
});

document.addEventListener("DOMContentLoaded", () => {
    loadTierList();
    loadTierStatistics();
});