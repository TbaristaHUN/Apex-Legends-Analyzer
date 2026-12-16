const BASE_URL = (
    window.ApexAnalyzer?.baseUrl ||
    (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1"
        ? "http://localhost:3000"
        : "https://apex-legends-analyzer-1.onrender.com")
);

let cachedFeaturedWeapon = null;
let cachedMapData = null;

function trHome(key, fallback) {
    return typeof window.t === "function" ? window.t(key) : fallback;
}

function getHomeLang() {
    return typeof window.getCurrentLang === "function" ? window.getCurrentLang() : "en";
}

function renderFeaturedWeaponCard(weapon) {
    const container = document.getElementById("featured-weapon-content");
    if (!container || !weapon) return;

    const bodyDamage = Number(weapon.damage?.body) || 0;
    const rpm = Number(weapon.rpm) || 0;
    const dps = Math.round((bodyDamage * rpm) / 60);

    container.innerHTML = `
        <div class="featured-title">
            ${trHome("home.weapon_title", "FEATURED WEAPON")}
        </div>

        <div class="featured-subtitle">
            ${trHome("home.weapon_sub", "TODAY'S META PICK")}
        </div>

        <div class="featured-name">
            ${weapon.name}
        </div>

        <div class="featured-class">
            ${weapon.class}
        </div>

        <div class="featured-stars">
            ${weapon.metaScore.stars}
        </div>

        <div class="featured-tier">
            ${weapon.metaScore.tier} ${trHome("home.tier", "TIER")}
        </div>

        <div class="featured-divider"></div>

        <div class="featured-stat">
            <span>DPS</span>
            <strong>${dps}</strong>
        </div>

        <div class="featured-stat">
            <span>${trHome("home.body_damage", "BODY DAMAGE")}</span>
            <strong>${bodyDamage}</strong>
        </div>

        <div class="featured-stat">
            <span>RPM</span>
            <strong>${weapon.rpm}</strong>
        </div>

        <div class="featured-stat">
            <span>${trHome("home.meta_score", "META SCORE")}</span>
            <strong>${weapon.metaScore.score}/10</strong>
        </div>
    `;
}

async function loadFeaturedWeapon() {
    const container = document.getElementById("featured-weapon-content");
    if (!container) return;

    try {
        const response = await fetch(`${BASE_URL}/api/featured-weapon`);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);

        cachedFeaturedWeapon = await response.json();
        renderFeaturedWeaponCard(cachedFeaturedWeapon);
    } catch (error) {
        console.error("Featured weapon error:", error);
        container.innerHTML = `
            <p class="featured-weapon-error">
                Featured weapon unavailable.
            </p>
        `;
    }
}

const SEASON_32_LAUNCH = new Date("2027-02-09T19:00:00+01:00");

function getHomepageMode() {
    return new Date() < SEASON_32_LAUNCH ? "countdown" : "season";
}

function initCountdown() {
    if (getHomepageMode() === "season") {
        renderSeasonLaunchCard();
        return;
    }

    const targetDate = SEASON_32_LAUNCH.getTime();

    const updateTimer = () => {
        const now = new Date().getTime();
        const diff = targetDate - now;

        const daysElem = document.getElementById("cd-days");
        const hoursElem = document.getElementById("cd-hours");
        const minsElem = document.getElementById("cd-mins");
        const secsElem = document.getElementById("cd-secs");

        if (!daysElem || !hoursElem || !minsElem || !secsElem) return;

        if (diff <= 0) {
            daysElem.innerText = "00";
            hoursElem.innerText = "00";
            minsElem.innerText = "00";
            secsElem.innerText = "00";
            return;
        }

        const d = Math.floor(diff / (1000 * 60 * 60 * 24));
        const h = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const s = Math.floor((diff % (1000 * 60)) / 1000);

        daysElem.innerText = String(d).padStart(2, "0");
        hoursElem.innerText = String(h).padStart(2, "0");
        minsElem.innerText = String(m).padStart(2, "0");
        secsElem.innerText = String(s).padStart(2, "0");
    };

    updateTimer();
    setInterval(updateTimer, 1000);
}

function renderSeasonLaunchCard() {
    const countdownCard = document.querySelector(".countdown-card");
    if (!countdownCard) return;

    countdownCard.innerHTML = `
        <h2 style="color:#00ff9d; font-family:'Orbitron',sans-serif; letter-spacing:2px; margin-bottom:18px;">
            🟢 SEASON 31 IS LIVE
        </h2>
        <p style="color:#ffffff; line-height:1.7; margin-bottom:22px; font-size:.92rem;">
            Welcome to the newest Apex Legends season.<br>
            Explore the latest weapon meta, ranked changes, map rotation and balance updates.
        </p>
        <button class="supplybin-button" onclick="window.open('https://www.ea.com/games/apex-legends/news','_blank')">
            READ PATCH NOTES
        </button>
    `;
}

function getMapLoadoutAdvice(mapName, lang) {
    const normalized = String(mapName || "").toLowerCase();

    if (normalized.includes("storm point") || normalized.includes("broken moon")) {
        return {
            combo: "30-30 Repeater + Volt SMG",
            reason: lang === "hu"
                ? "Nyílt terepekhez erős távolsági nyomás és stabil közelharci fedezet."
                : "High mid-to-long range poke for open sightlines + reliable close-range backup."
        };
    }

    if (normalized.includes("e-district") || normalized.includes("kings canyon")) {
        return {
            combo: "Nemesis Burst AR + Peacekeeper",
            reason: lang === "hu"
                ? "Sűrű épületekhez és gyors közelharcokhoz optimalizált burst kombó."
                : "Fast CQC burst combo built for tight buildings and rapid third-parties."
        };
    }

    if (normalized.includes("world") || normalized.includes("olympus")) {
        return {
            combo: "VK-47 Flatline + R-99 SMG",
            reason: lang === "hu"
                ? "Kiegyensúlyozott közép- és közelharci meta minden zónához."
                : "Versatile mid-range beam paired with rapid close-quarters TTK."
        };
    }

    return {
        combo: "R-301 Carbine + C.A.R. SMG",
        reason: lang === "hu"
            ? "Univerzális, megbízható párosítás bármilyen rotációhoz."
            : "All-round adaptable loadout for dynamic zone rotations."
    };
}

let mapTimerInterval = null;

function renderMapRotationCard(data) {
    const mapContainer = document.getElementById("map-info");
    if (!mapContainer || !data?.battle_royale || !data?.ranked) return;

    const br = data.battle_royale;
    const ranked = data.ranked;
    const lang = getHomeLang();

    let brSecs = br.current.remainingSecs || 0;
    if (!brSecs && br.current.remainingTimer) {
        const parts = br.current.remainingTimer.split(":").map(Number);
        if (parts.length === 3) brSecs = parts[0] * 3600 + parts[1] * 60 + parts[2];
        else if (parts.length === 2) brSecs = parts[0] * 60 + parts[1];
    }

    let rankedSecs = ranked.current.remainingSecs || 0;
    if (!rankedSecs && ranked.current.remainingTimer) {
        const parts = ranked.current.remainingTimer.split(":").map(Number);
        if (parts.length === 3) rankedSecs = parts[0] * 3600 + parts[1] * 60 + parts[2];
        else if (parts.length === 2) rankedSecs = parts[0] * 60 + parts[1];
    }

    const advice = getMapLoadoutAdvice(ranked.current.map || br.current.map, lang);
    const advisorTitle = lang === "hu"
        ? `🎯 PÁLYA-ALAPÚ LOADOUT (${ranked.current.map})`
        : `🎯 MAP LOADOUT ADVISOR (${ranked.current.map})`;
    const advisorBtn = lang === "hu" ? "Tesztelés a Builderben →" : "Test in Loadout Builder →";

    mapContainer.innerHTML = `
        <div style="border-bottom: 1px solid rgba(255, 255, 255, 0.1); padding-bottom: 8px; margin-bottom: 8px;">
            <span style="font-size: 0.7rem; color: #ffbc0d; letter-spacing: 1px;">PUB / BATTLE ROYALE</span>
            <h4 style="color: #fff; font-size: 1.1rem; margin: 2px 0;">${br.current.map}</h4>
            <p style="font-size: 0.85rem; margin: 2px 0;">
                ${trHome("home.remaining", "Remaining:")} <strong id="br-live-timer" style="color: #da291c; font-family: 'Orbitron', sans-serif;">${br.current.remainingTimer || "--:--"}</strong>
            </p>
            <small style="opacity: 0.6; font-size: 0.7rem;">${trHome("home.next", "NEXT:")} ${br.next ? br.next.map : "Unknown"}</small>
        </div>
        <div style="border-bottom: 1px solid rgba(255, 255, 255, 0.1); padding-bottom: 8px; margin-bottom: 8px;">
            <span style="font-size: 0.7rem; color: #ffbc0d; letter-spacing: 1px;">${trHome("home.ranked_rot", "RANKED ROTATION")}</span>
            <h4 style="color: #fff; font-size: 1.1rem; margin: 2px 0;">${ranked.current.map}</h4>
            <p style="font-size: 0.85rem; margin: 2px 0;">
                ${trHome("home.remaining", "Remaining:")} <strong id="ranked-live-timer" style="color: #da291c; font-family: 'Orbitron', sans-serif;">${ranked.current.remainingTimer || "--:--"}</strong>
            </p>
            <small style="opacity: 0.6; font-size: 0.7rem;">${trHome("home.next", "NEXT:")} ${ranked.next ? ranked.next.map : "Unknown"}</small>
        </div>
        <div style="background: rgba(255, 107, 0, 0.08); border: 1px solid rgba(255, 107, 0, 0.35); border-radius: 6px; padding: 0.55rem 0.65rem; text-align: left;">
            <div style="font-size: 0.66rem; color: #ff6b00; font-weight: 700; letter-spacing: 0.5px;">
                ${escapeNewsHtml(advisorTitle)}
            </div>
            <div style="font-size: 0.84rem; font-weight: 700; color: #fff; margin: 0.2rem 0;">
                ${escapeNewsHtml(advice.combo)}
            </div>
            <div style="font-size: 0.71rem; color: #cbd5e1; line-height: 1.35; margin-bottom: 0.4rem;">
                ${escapeNewsHtml(advice.reason)}
            </div>
            <a href="meta.html" style="font-size: 0.7rem; color: #ffbc0d; font-weight: 700; text-decoration: none;">
                ${escapeNewsHtml(advisorBtn)}
            </a>
        </div>
    `;

    const formatSeconds = (totalSecs) => {
        if (totalSecs <= 0) return "ROTATING...";
        const h = Math.floor(totalSecs / 3600);
        const m = Math.floor((totalSecs % 3600) / 60);
        const s = totalSecs % 60;
        return h > 0
            ? `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
            : `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    };

    if (mapTimerInterval) clearInterval(mapTimerInterval);

    if (brSecs > 0 || rankedSecs > 0) {
        mapTimerInterval = setInterval(() => {
            const brElem = document.getElementById("br-live-timer");
            const rankedElem = document.getElementById("ranked-live-timer");

            if (brElem && brSecs > 0) {
                brElem.innerText = formatSeconds(brSecs);
                brSecs--;
            }
            if (rankedElem && rankedSecs > 0) {
                rankedElem.innerText = formatSeconds(rankedSecs);
                rankedSecs--;
            }

            if (brSecs <= 0 || rankedSecs <= 0) {
                clearInterval(mapTimerInterval);
                setTimeout(fetchMapRotation, 4000);
            }
        }, 1000);
    }
}

async function fetchMapRotation() {
    const mapContainer = document.getElementById("map-info");
    if (!mapContainer) return;

    try {
        const response = await fetch(`${BASE_URL}/api/maprotation`);
        if (!response.ok) throw new Error("Map API response not OK");

        cachedMapData = await response.json();
        renderMapRotationCard(cachedMapData);
    } catch (err) {
        console.error("Map rotation fetch error:", err);
        mapContainer.innerHTML = "<p style='color: #da291c; font-size: 0.8rem;'>Live map data currently unavailable</p>";
    }
}

function renderNewsTicker(articles, fallbackTitle, fallbackLink) {
    const newsLink = document.getElementById("latest-news-link");
    if (!newsLink) return;

    if (!document.getElementById("news-ticker-styles")) {
        const style = document.createElement("style");
        style.id = "news-ticker-styles";
        style.textContent = `
            .news-ticker-viewport {
                display: inline-block;
                width: 260px;
                max-width: 34vw;
                overflow: hidden;
                vertical-align: middle;
                white-space: nowrap;
                mask-image: linear-gradient(to right, transparent, black 8%, black 92%, transparent);
                -webkit-mask-image: linear-gradient(to right, transparent, black 8%, black 92%, transparent);
            }
            .news-ticker-track {
                display: inline-flex;
                align-items: center;
                gap: 2.2rem;
                width: max-content;
                animation: apexNewsScroll 24s linear infinite;
            }
            .news-ticker-viewport:hover .news-ticker-track {
                animation-play-state: paused;
            }
            .news-ticker-item {
                color: #e2e8f0;
                text-decoration: none;
                font-size: 0.82rem;
                transition: color 0.2s ease;
            }
            .news-ticker-item:hover {
                color: #ffbc0d;
                text-decoration: underline;
            }
            .news-ticker-sep {
                color: #ff6b00;
                font-weight: 700;
                margin-left: 2.2rem;
            }
            @keyframes apexNewsScroll {
                0% { transform: translateX(0); }
                100% { transform: translateX(-50%); }
            }
        `;
        document.head.appendChild(style);
    }

    const items = Array.isArray(articles) && articles.length > 0
        ? articles
        : [{ title: fallbackTitle || "Latest News and Patch Notes", link: fallbackLink || "https://www.ea.com/games/apex-legends/news" }];

    const singleLoopHtml = items
        .map(
            (item) =>
                `<a href="${item.link}" target="_blank" rel="noopener" class="news-ticker-item">${escapeNewsHtml(item.title)}<span class="news-ticker-sep">•</span></a>`
        )
        .join("");

    const viewport = document.createElement("div");
    viewport.className = "news-ticker-viewport";
    viewport.innerHTML = `<div class="news-ticker-track">${singleLoopHtml}${singleLoopHtml}</div>`;

    newsLink.replaceWith(viewport);
}

function escapeNewsHtml(str) {
    const div = document.createElement("div");
    div.textContent = String(str ?? "");
    return div.innerHTML;
}

async function loadLiveBannerData() {
    try {
        const res = await fetch(`${BASE_URL}/api/server-status`, { cache: "no-store" });
        const data = await res.json();

        const statusText = document.getElementById("server-status-text");
        const dot = document.getElementById("server-dot");

        if (statusText && dot) {
            const status = String(data.status || "UNKNOWN").toUpperCase();
            statusText.innerText = data.latency ? `${status} (${data.latency} ms)` : status;

            if (status === "ONLINE" || status === "OPERATIONAL") {
                dot.className = "status-indicator dot-green";
            } else if (status === "UNKNOWN") {
                dot.className = "status-indicator dot-gray";
            } else {
                dot.className = "status-indicator dot-red";
            }
        }
    } catch (error) {
        const statusText = document.getElementById("server-status-text");
        const dot = document.getElementById("server-dot");
        if (statusText) statusText.innerText = "UNKNOWN";
        if (dot) dot.className = "status-indicator dot-gray";
    }

    try {
        const res = await fetch(`${BASE_URL}/api/algs-event`);
        if (res.ok) {
            const data = await res.json();
            const algsText = document.getElementById("algs-event-text");
            const algsLink = document.getElementById("algs-event-link");

            if (algsText && data.eventName) algsText.innerText = `${data.eventName} — ${data.date}`;
            if (algsLink && data.link) algsLink.href = data.link;
        }
    } catch (e) {
        console.warn("ALGS fallback active");
    }

    try {
        const res = await fetch(`${BASE_URL}/api/latest-news`);
        if (res.ok) {
            const data = await res.json();
            renderNewsTicker(data.recentArticles, data.title, data.link);
        }
    } catch (e) {
        console.warn("News fallback active");
    }
}

async function loadRecentCommunityScans() {
    const chipsHtml = players.map(p => `
            <button type="button"
               onclick="if(typeof loadPinnedPlayer === 'function'){ loadPinnedPlayer('${escapeNewsHtml(p.player_name)}'); window.scrollTo({top: 0, behavior: 'smooth'}); }"
               style="display: inline-flex; align-items: center; gap: 0.4rem; padding: 0.32rem 0.65rem; background: rgba(255, 255, 255, 0.05); border: 1px solid rgba(255, 255, 255, 0.14); border-radius: 99px; color: #f8fafc; cursor: pointer; font-size: 0.75rem; font-family: inherit; transition: border-color 0.2s;">
                <span style="color: #ff6b00; font-weight: 700;">[${escapeNewsHtml(p.platform)}]</span>
                <strong>${escapeNewsHtml(p.player_name)}</strong>
                <span style="color: #facc15; font-size: 0.7rem;">• ${escapeNewsHtml(p.rank_display)}</span>
                <span style="color: #94a3b8; font-size: 0.68rem;">(${escapeNewsHtml(p.active_legend)})</span>
            </button>
        `).join("");

    try {
        const res = await fetch(`${BASE_URL}/api/recent-players`);
        if (!res.ok) return;
        const players = await res.json();
        if (!Array.isArray(players) || players.length === 0) return;

        let bar = document.getElementById("recent-community-bar");
        if (!bar) {
            bar = document.createElement("div");
            bar.id = "recent-community-bar";
            bar.style.cssText =
                "max-width: 1180px; margin: 1.2rem auto 0; padding: 0.75rem 1rem; background: rgba(15, 23, 42, 0.82); border: 1px solid rgba(255, 107, 0, 0.35); border-radius: 8px; backdrop-filter: blur(8px);";
            heroSection.insertAdjacentElement("afterend", bar);
        }

        const lang = getHomeLang();
        const titleText = lang === "hu"
            ? "🌐 KÖZÖSSÉGI TELEMETRIA — LEGUTÓBB ELEMZETT JÁTÉKOSOK:"
            : "🌐 COMMUNITY TELEMETRY — RECENTLY ANALYZED PLAYERS:";

        const chipsHtml = players.map(p => `
            <a href="analyze.html?player=${encodeURIComponent(p.player_name)}"
               style="display: inline-flex; align-items: center; gap: 0.4rem; padding: 0.32rem 0.65rem; background: rgba(255, 255, 255, 0.05); border: 1px solid rgba(255, 255, 255, 0.14); border-radius: 99px; color: #f8fafc; text-decoration: none; font-size: 0.75rem; transition: border-color 0.2s;">
                <span style="color: #ff6b00; font-weight: 700;">[${escapeNewsHtml(p.platform)}]</span>
                <strong>${escapeNewsHtml(p.player_name)}</strong>
                <span style="color: #facc15; font-size: 0.7rem;">• ${escapeNewsHtml(p.rank_display)}</span>
                <span style="color: #94a3b8; font-size: 0.68rem;">(${escapeNewsHtml(p.active_legend)})</span>
            </a>
        `).join("");

        bar.innerHTML = `
            <div style="font-size: 0.68rem; color: #ff6b00; font-weight: 700; letter-spacing: 0.6px; margin-bottom: 0.5rem;">
                ${titleText}
            </div>
            <div style="display: flex; flex-wrap: wrap; gap: 0.45rem;">
                ${chipsHtml}
            </div>
        `;
    } catch (err) {
        console.warn("Community bar unavailable:", err);
    }
}

window.addEventListener("languageChanged", () => {
    if (cachedFeaturedWeapon) renderFeaturedWeaponCard(cachedFeaturedWeapon);
    if (cachedMapData) renderMapRotationCard(cachedMapData);
    loadRecentCommunityScans();
});

document.addEventListener("DOMContentLoaded", () => {
    initCountdown();
    fetchMapRotation();
    loadFeaturedWeapon();
    loadLiveBannerData();
    loadRecentCommunityScans();
});