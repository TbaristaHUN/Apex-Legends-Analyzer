const BASE_URL = window.ApexAnalyzer.baseUrl;

let lastCalculatedWeapon = null;
let selectedShieldHp = 200;

function trDash(key, fallback) {
    return typeof window.t === "function" ? window.t(key) : fallback;
}

function getDashLang() {
    return typeof window.getCurrentLang === "function" ? window.getCurrentLang() : "en";
}

async function populateWeaponSelect() {
    const weaponSelect = document.getElementById("weapon-select");
    const compareSelect1 = document.getElementById("compare-weapon-1");
    const compareSelect2 = document.getElementById("compare-weapon-2");

    if (!weaponSelect && !compareSelect1 && !compareSelect2) return;

    try {
        const response = await fetch(`${BASE_URL}/api/weapons`);
        if (!response.ok) throw new Error("Failed to fetch weapons from database");

        const weapons = await response.json();

        if (weaponSelect) weaponSelect.innerHTML = '<option value="">Select a weapon...</option>';
        if (compareSelect1) compareSelect1.innerHTML = '<option value="">Select Weapon 1...</option>';
        if (compareSelect2) compareSelect2.innerHTML = '<option value="">Select Weapon 2...</option>';

        weapons.forEach(weapon => {
            const option1 = document.createElement("option");
            option1.value = weapon.id;
            option1.textContent = `${weapon.name} (${weapon.class})`;

            const option2 = option1.cloneNode(true);
            const option3 = option1.cloneNode(true);

            if (weaponSelect) weaponSelect.appendChild(option1);
            if (compareSelect1) compareSelect1.appendChild(option2);
            if (compareSelect2) compareSelect2.appendChild(option3);
        });
    } catch (error) {
        console.error("Error loading weapons:", error);
    }
}

async function searchWeapon() {
    const w1Id = document.getElementById("compare-weapon-1")?.value;
    const w2Id = document.getElementById("compare-weapon-2")?.value;
    const resultDiv = document.getElementById("comparison-result");

    if (!resultDiv) return;

    if (!w1Id || !w2Id) {
        resultDiv.innerHTML = `
            <div class="warning-message">
                ⚠️ SELECT TWO WEAPONS TO COMPARE!
            </div>
        `;
        return;
    }

    if (w1Id === w2Id) {
        resultDiv.innerHTML = `
            <div class="warning-message">
                ⚠️ PLEASE CHOOSE TWO DIFFERENT WEAPONS!
            </div>
        `;
        return;
    }

    resultDiv.innerHTML = `<div class="comparison-loading">Loading comparison...</div>`;

    try {
        const [res1, res2] = await Promise.all([
            fetch(`${BASE_URL}/api/weapons/${encodeURIComponent(w1Id)}`),
            fetch(`${BASE_URL}/api/weapons/${encodeURIComponent(w2Id)}`)
        ]);

        if (!res1.ok || !res2.ok) {
            throw new Error(`Weapon request failed: ${res1.status} / ${res2.status}`);
        }

        const w1 = await res1.json();
        const w2 = await res2.json();

        const w1Dmg = Number(w1.damage?.body) || 0;
        const w2Dmg = Number(w2.damage?.body) || 0;
        const w1Rpm = Number(w1.rpm) || 0;
        const w2Rpm = Number(w2.rpm) || 0;

        const w1Dps = Number.isFinite(Number(w1.dps)) ? Number(w1.dps) : Math.round((w1Dmg * w1Rpm) / 60);
        const w2Dps = Number.isFinite(Number(w2.dps)) ? Number(w2.dps) : Math.round((w2Dmg * w2Rpm) / 60);

        const w1Meta = Number(w1.metaScore) || 0;
        const w2Meta = Number(w2.metaScore) || 0;

        const w1Tier = String(w1.tier || "C").toUpperCase();
        const w2Tier = String(w2.tier || "C").toUpperCase();

        const w1Stars = w1.stars || "☆☆☆☆☆";
        const w2Stars = w2.stars || "☆☆☆☆☆";

        const dpsClasses = getComparisonClasses(w1Dps, w2Dps);
        const damageClasses = getComparisonClasses(w1Dmg, w2Dmg);
        const rpmClasses = getComparisonClasses(w1Rpm, w2Rpm);
        const metaClasses = getComparisonClasses(w1Meta, w2Meta);

        const viewDetailsTxt = trDash("weapons.view_details", "View Details");

        resultDiv.innerHTML = `
            <div class="compare-grid">
                <article class="compare-column compare-column-left">
                    <div class="compare-weapon-header">
                        <h4 class="compare-weapon-title">${escapeComparisonHtml(w1.name || "Unknown Weapon")}</h4>
                        <p class="compare-weapon-class">${escapeComparisonHtml(w1.class || "Unknown Class")}</p>
                        <span class="compare-tier-badge" data-tier="${escapeComparisonHtml(w1Tier)}">${escapeComparisonHtml(w1Tier)} TIER</span>
                        <div class="compare-stars">${escapeComparisonHtml(w1Stars)}</div>
                    </div>

                    <div class="compare-stat-box ${dpsClasses.first}">
                        <small>DPS</small>
                        <strong>${w1Dps}</strong>
                    </div>
                    <div class="compare-stat-box ${damageClasses.first}">
                        <small>${trDash("home.body_damage", "BODY DAMAGE")}</small>
                        <strong>${w1Dmg}</strong>
                    </div>
                    <div class="compare-stat-box ${rpmClasses.first}">
                        <small>RPM</small>
                        <strong>${w1Rpm}</strong>
                    </div>
                    <div class="compare-stat-box ${metaClasses.first}">
                        <small>${trDash("home.meta_score", "META SCORE")}</small>
                        <strong>${w1Meta}/10</strong>
                    </div>

                    <a class="compare-details-link" href="weapon.html?id=${encodeURIComponent(w1.id)}">${viewDetailsTxt}</a>
                </article>

                <div class="vs-divider">VS</div>

                <article class="compare-column compare-column-right">
                    <div class="compare-weapon-header">
                        <h4 class="compare-weapon-title">${escapeComparisonHtml(w2.name || "Unknown Weapon")}</h4>
                        <p class="compare-weapon-class">${escapeComparisonHtml(w2.class || "Unknown Class")}</p>
                        <span class="compare-tier-badge" data-tier="${escapeComparisonHtml(w2Tier)}">${escapeComparisonHtml(w2Tier)} TIER</span>
                        <div class="compare-stars">${escapeComparisonHtml(w2Stars)}</div>
                    </div>

                    <div class="compare-stat-box ${dpsClasses.second}">
                        <small>DPS</small>
                        <strong>${w2Dps}</strong>
                    </div>
                    <div class="compare-stat-box ${damageClasses.second}">
                        <small>${trDash("home.body_damage", "BODY DAMAGE")}</small>
                        <strong>${w2Dmg}</strong>
                    </div>
                    <div class="compare-stat-box ${rpmClasses.second}">
                        <small>RPM</small>
                        <strong>${w2Rpm}</strong>
                    </div>
                    <div class="compare-stat-box ${metaClasses.second}">
                        <small>${trDash("home.meta_score", "META SCORE")}</small>
                        <strong>${w2Meta}/10</strong>
                    </div>

                    <a class="compare-details-link" href="weapon.html?id=${encodeURIComponent(w2.id)}">${viewDetailsTxt}</a>
                </article>
            </div>
        `;
    } catch (error) {
        console.error("Comparison error:", error);
        resultDiv.innerHTML = `<div class="warning-message">ERROR LOADING WEAPON DATA</div>`;
    }
}

function getComparisonClasses(firstValue, secondValue) {
    if (firstValue > secondValue) return { first: "winner-stat", second: "loser-stat" };
    if (secondValue > firstValue) return { first: "loser-stat", second: "winner-stat" };
    return { first: "equal-stat", second: "equal-stat" };
}

function escapeComparisonHtml(value) {
    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}

window.setTtkShield = function (hp) {
    selectedShieldHp = hp;
    if (lastCalculatedWeapon) {
        renderDpsAndTtkResult(lastCalculatedWeapon);
    }
};

function renderDpsAndTtkResult(weapon) {
    const resultDiv = document.getElementById("calculator-result");
    if (!resultDiv || !weapon) return;

    const hitZone = document.getElementById("hit-zone")?.value || "body";
    const magLevel = document.getElementById("mag-level")?.value || "base";
    const lang = getDashLang();

    const damage = Number(weapon.damage?.[hitZone] || weapon.damage?.body || 0);
    const rpm = Number(weapon.rpm) || 0;
    const dps = rpm > 0 ? Math.round((damage * rpm) / 60) : 0;

    const shotsToKill = damage > 0 ? Math.ceil(selectedShieldHp / damage) : 0;
    const ttkSeconds = rpm > 0 && shotsToKill > 1 ? ((shotsToKill - 1) * 60) / rpm : 0;
    const ttkMs = Math.round(ttkSeconds * 1000);

    const magSize = Number(weapon.mag_sizes?.[magLevel] || weapon.mag_sizes?.base || 0);
    const oneClipPossible = magSize > 0 ? magSize >= shotsToKill : true;
    const totalMagDamage = magSize * damage;

    const shields = [
        { hp: 150, label: "White", color: "#e2e8f0" },
        { hp: 175, label: "Blue", color: "#38bdf8" },
        { hp: 200, label: "Purple", color: "#c084fc" },
        { hp: 225, label: "Red Evo", color: "#ef4444" }
    ];

    const shieldButtonsHtml = shields
        .map((s) => {
            const isActive = s.hp === selectedShieldHp;
            return `
                <button type="button" onclick="setTtkShield(${s.hp})"
                    style="flex: 1; padding: 0.35rem 0.25rem; font-size: 0.7rem; font-weight: 700; border-radius: 4px; cursor: pointer;
                    background: ${isActive ? s.color : "rgba(0,0,0,0.4)"};
                    color: ${isActive ? "#0f172a" : s.color};
                    border: 1px solid ${s.color};">
                    ${s.label}<br><span style="font-size: 0.65rem;">${s.hp} HP</span>
                </button>
            `;
        })
        .join("");

    const lblDps = lang === "hu" ? "Számított DPS" : "Calculated DPS";
    const lblTtk = lang === "hu" ? "Idő a kiiktatásig (TTK)" : "Time-to-Kill (TTK)";
    const lblShots = lang === "hu" ? "Szükséges találat" : "Shots to Kill";
    const lblMagCheck = magSize > 0
        ? (oneClipPossible
            ? (lang === "hu" ? `✔ Egy tárral kivitelezhető (${magSize} lőszer / ${totalMagDamage} max sebzés)` : `✔ One-clip possible (${magSize} rounds / ${totalMagDamage} max dmg)`)
            : (lang === "hu" ? `✖ Újratöltés szükséges (${magSize} lőszeres tár kevés)` : `✖ Reload required (${magSize}-round mag insufficient)`))
        : "";

    resultDiv.innerHTML = `
        <h4 style="color: #ffbc0d; margin-bottom: 0.4rem;">${escapeComparisonHtml(weapon.name)}</h4>
        <p style="margin: 0.25rem 0;">${lblDps} (${hitZone.toUpperCase()}): <span style="font-size: 1.4rem; font-weight: bold; color: #da291c; font-family: 'Orbitron', sans-serif;">${dps}</span></p>
        <p style="font-size: 0.82rem; color: #cbd5e1; margin: 0 0 0.75rem;">Damage: <strong>${damage}</strong> | RPM: <strong>${rpm}</strong></p>

        <div style="border-top: 1px solid rgba(255,255,255,0.12); padding-top: 0.75rem; margin-top: 0.5rem;">
            <div style="font-size: 0.72rem; color: #94a3b8; font-weight: 700; margin-bottom: 0.45rem; letter-spacing: 0.5px;">
                ${lang === "hu" ? "INTERAKTÍV TTK PAJZS-SZIMULÁTOR" : "INTERACTIVE TTK SHIELD SIMULATOR"}
            </div>
            <div style="display: flex; gap: 0.35rem; margin-bottom: 0.65rem;">
                ${shieldButtonsHtml}
            </div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem; background: rgba(0,0,0,0.35); padding: 0.6rem; border-radius: 5px; border: 1px solid rgba(255,107,0,0.3);">
                <div>
                    <div style="font-size: 0.68rem; color: #94a3b8;">${lblTtk}</div>
                    <strong style="font-family: 'Orbitron', sans-serif; font-size: 1.15rem; color: #00ff9d;">${ttkSeconds.toFixed(2)}s <span style="font-size: 0.75rem;">(${ttkMs} ms)</span></strong>
                </div>
                <div>
                    <div style="font-size: 0.68rem; color: #94a3b8;">${lblShots}</div>
                    <strong style="font-family: 'Orbitron', sans-serif; font-size: 1.15rem; color: #ffbc0d;">${shotsToKill} <span style="font-size: 0.75rem;">hits</span></strong>
                </div>
            </div>
            ${lblMagCheck ? `<div style="margin-top: 0.45rem; font-size: 0.75rem; color: ${oneClipPossible ? "#a7f3d0" : "#fecaca"};">${lblMagCheck}</div>` : ""}
        </div>
    `;
}

async function searchTriggered() {
    const weaponId = document.getElementById("weapon-select")?.value;
    if (!weaponId) {
        alert(getDashLang() === "hu" ? "Előbb válassz egy fegyvert!" : "Please select a weapon first!");
        return;
    }

    try {
        const response = await fetch(`${BASE_URL}/api/weapons/${encodeURIComponent(weaponId)}`);
        if (!response.ok) throw new Error("Weapon fetch failed");
        lastCalculatedWeapon = await response.json();
        renderDpsAndTtkResult(lastCalculatedWeapon);
    } catch (err) {
        console.error("DPS Calculation error:", err);
    }
}

async function searchPlayer() {
    const playerNameInput = document.getElementById("playerNameInput");
    const playerStatsDisplay = document.getElementById("playerStatsDisplay");

    if (!playerNameInput || !playerStatsDisplay) return;

    const playerName = playerNameInput.value.trim();
    if (!playerName) {
        alert(getDashLang() === "hu" ? "Add meg a játékos nevét!" : "Please enter a player name.");
        return;
    }

    try {
        const response = await fetch(`${BASE_URL}/api/player?player=${encodeURIComponent(playerName)}`);
        if (!response.ok) {
            alert(getDashLang() === "hu" ? "A játékos nem található vagy az API korlátozott." : "Player not found or Apex API rate limited.");
            return;
        }

        const data = await response.json();
        const globalData = data.global || {};
        const rankData = data.rank || {};
        const legendData = data.legend || {};

        // Dinamikus UID mentése a Weekly Wrapped számára
        if (globalData.uid) {
            localStorage.setItem("lastTrackedUid", String(globalData.uid));
            localStorage.setItem("lastTrackedPlayer", globalData.name || playerName);
        }

        const platformElement = document.getElementById("resPlayerPlatform");
        if (platformElement) {
            platformElement.textContent = data.platform || globalData.platform || "Unknown";
        }

        document.getElementById("resPlayerName").textContent = globalData.name || playerName;
        document.getElementById("resPlayerLevel").textContent = globalData.level !== undefined ? globalData.level : "N/A";

        if (rankData.rankName) {
            const rankDiv = rankData.rankDiv !== undefined ? rankData.rankDiv : "";
            document.getElementById("resPlayerRank").textContent = `${rankData.rankName} ${rankDiv}`.trim();
        } else {
            document.getElementById("resPlayerRank").textContent = "Unranked";
        }

        if (legendData.LegendName) {
            document.getElementById("resPlayerLegend").textContent = legendData.LegendName;
        }

        const trackersContainer = document.getElementById("bannerTrackersContainer");
        if (trackersContainer) {
            if (data.trackers && data.trackers.length > 0) {
                trackersContainer.innerHTML = data.trackers.map(t => `
                    <p class="stat-text" style="margin: 4px 0;">
                        <span style="color: #aaa;">${t.name}:</span> 
                        <span class="highlight-yellow" style="color: #ffbc0d; font-weight: bold; font-family: 'Orbitron', sans-serif;">${t.value}</span>
                    </p>
                `).join("");
            } else {
                trackersContainer.innerHTML = `<p style="color: #888; font-size: 0.85rem;">No Active Banner Trackers</p>`;
            }
        }

        const rankImg = document.getElementById("resRankImg");
        if (rankImg && rankData.rankImg) {
            rankImg.src = rankData.rankImg;
            rankImg.style.display = "inline-block";
        }

        const legendImg = document.getElementById("resLegendImg");
        if (legendImg) {
            const imgUrl = legendData.ImgAssets?.icon || legendData.ImgAssets?.banner;
            if (imgUrl) {
                legendImg.src = imgUrl;
                legendImg.style.display = "inline-block";
            } else {
                legendImg.style.display = "none";
            }
        }

        playerStatsDisplay.style.display = "block";
    } catch (error) {
        console.error("Error fetching player data:", error);
        alert("Error fetching player data. Check Node server status.");
    }
}

window.addEventListener("languageChanged", () => {
    if (lastCalculatedWeapon) renderDpsAndTtkResult(lastCalculatedWeapon);
});

document.addEventListener("DOMContentLoaded", () => {
    populateWeaponSelect();

    const params = new URLSearchParams(window.location.search);
    const prefillPlayer = params.get("player");
    const input = document.getElementById("playerNameInput");
    if (prefillPlayer && input) {
        input.value = prefillPlayer;
        searchPlayer();
    }
});
