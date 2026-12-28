const WIDGET_API_BASE = (window.ApexAnalyzer?.baseUrl || "") + "/api";
const STORAGE_PLAYER_KEY = "apex_pinned_player";
const STORAGE_RANK_CACHE_PREFIX = "apex_last_rank_";

function tr(key, fallback) {
  return typeof window.t === "function" ? window.t(key) : fallback;
}

function getWidgetLang() {
  return typeof window.getCurrentLang === "function" ? window.getCurrentLang() : "en";
}

document.addEventListener("DOMContentLoaded", () => {
  initPlayerWidget();
});

window.addEventListener("languageChanged", () => {
  initPlayerWidget();
});

window.switchPlayerWidgetTab = function (tab) {
  const profileEl = document.getElementById("pw-profile-view");
  const actionEl = document.getElementById("pw-action-view");
  const btnProfile = document.getElementById("pw-tab-profile");
  const btnAction = document.getElementById("pw-tab-action");

  if (!profileEl || !actionEl) return;

  if (tab === "profile") {
    profileEl.style.display = "block";
    actionEl.style.display = "none";
    btnProfile?.classList.add("active");
    btnAction?.classList.remove("active");
  } else {
    profileEl.style.display = "none";
    actionEl.style.display = "block";
    btnProfile?.classList.remove("active");
    btnAction?.classList.add("active");
  }
};

window.copyPlayerShareLink = function (playerName, platform = "PC") {
  const url = `${window.location.origin}/player.html?name=${encodeURIComponent(playerName)}&platform=${encodeURIComponent(platform || "PC")}`;
  navigator.clipboard?.writeText(url).then(() => {
    const btn = document.getElementById("pw-share-btn");
    if (btn) {
      const orig = btn.textContent;
      btn.textContent = getWidgetLang() === "hu" ? "✔ Link másolva!" : "✔ Link copied!";
      setTimeout(() => { btn.textContent = orig; }, 2000);
    }
  });
};

function calculateRankProgress(rankObj) {
  const score = Number(rankObj?.rankScore || 0);
  const name = String(rankObj?.rankName || "Unranked");
  const div = rankObj?.rankDiv ? ` ${rankObj.rankDiv}` : "";

  if (!score || name.toLowerCase() === "unranked") {
    return null;
  }

  const step = score < 3000 ? 750 : 1000;
  const nextThreshold = Number(rankObj?.nextRankScore) > score
    ? Number(rankObj.nextRankScore)
    : (Math.floor(score / step) + 1) * step;
  const prevThreshold = Math.max(0, nextThreshold - step);
  const gainedInDiv = Math.max(0, score - prevThreshold);
  const neededForNext = Math.max(0, nextThreshold - score);
  const percent = Math.min(100, Math.max(4, Math.round((gainedInDiv / step) * 100)));

  return {
    title: `${name}${div}`,
    score,
    neededForNext,
    percent
  };
}

function initPlayerWidget() {
  const container = document.getElementById("player-quick-widget");
  if (!container) return;

  const savedName = localStorage.getItem(STORAGE_PLAYER_KEY);
  if (savedName) {
    loadPinnedPlayer(savedName);
  } else {
    renderPinForm();
  }
}

function renderPinForm(errorMessage = "") {
  const container = document.getElementById("player-quick-widget");
  if (!container) return;

  container.innerHTML = `
    <div style="font-size: 0.72rem; color: #ff6b00; font-weight: 700; margin-bottom: 0.4rem;">
      ${escapeHtml(tr("pw.hub_title", "👤 PERSONAL PLAYER HUB"))}
    </div>
    <p style="font-size: 0.78rem; color: #cbd5e1; margin: 0 0 0.55rem;">
      ${escapeHtml(tr("pw.hub_desc", "Pin your Apex ID to view your live Rank, RP & active Legend right here."))}
    </p>
    <div style="display: flex; gap: 0.4rem;">
      <input type="text" id="pw-name-input" placeholder="${escapeHtml(tr("pw.placeholder", "Enter EA / Apex ID..."))}"
        style="flex: 1; padding: 0.4rem 0.6rem; background: rgba(0,0,0,0.45); border: 1px solid rgba(255,107,0,0.45); border-radius: 4px; color: #fff; font-size: 0.8rem;" />
      <button type="button" id="pw-pin-btn" class="mini-tab-btn active" style="padding: 0.4rem 0.75rem;">
        ${escapeHtml(tr("pw.pin_btn", "PIN"))}
      </button>
    </div>
    <div id="pw-error-msg" style="color: #ef4444; font-size: 0.72rem; margin-top: 0.35rem;">${escapeHtml(errorMessage)}</div>
  `;

  document.getElementById("pw-pin-btn")?.addEventListener("click", handlePinSubmit);
  document.getElementById("pw-name-input")?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") handlePinSubmit();
  });
}

async function handlePinSubmit() {
  const input = document.getElementById("pw-name-input");
  const name = String(input?.value || "").trim();
  if (!name) return;

  await loadPinnedPlayer(name);
}

async function loadPinnedPlayer(playerName) {
  const container = document.getElementById("player-quick-widget");
  if (!container) return;

  container.innerHTML = `<div style="font-size: 0.8rem; color: #94a3b8;">Loading: <strong>${escapeHtml(playerName)}</strong>...</div>`;

  try {
    const res = await fetch(`${WIDGET_API_BASE}/player?player=${encodeURIComponent(playerName)}`);
    const data = await res.json();

    if (!res.ok) {
      if (res.status === 404) {
        localStorage.removeItem(STORAGE_PLAYER_KEY);
      }
      renderPinForm(data.error || "Player not found or API busy.");
      return;
    }

    const cleanName = data.global.name;
    const platform = data.platform || "PC";
    localStorage.setItem(STORAGE_PLAYER_KEY, cleanName);

    const cacheKey = `${STORAGE_RANK_CACHE_PREFIX}${cleanName.toLowerCase()}`;
    let liveProgress = calculateRankProgress(data.rank);

    if (liveProgress) {
      localStorage.setItem(cacheKey, JSON.stringify(liveProgress));
    } else {
      try {
        const cached = JSON.parse(localStorage.getItem(cacheKey) || "null");
        if (cached) {
          liveProgress = { ...cached, isSplitReset: true };
        }
      } catch (_) {}
    }

    const lang = getWidgetLang();
    let rankBlockHtml = "";

    if (liveProgress) {
      const rpSubtext = liveProgress.isSplitReset
        ? (lang === "hu"
            ? `Split Reset • Utolsó rang: ${liveProgress.title} (${liveProgress.score.toLocaleString()} RP)`
            : `Split Reset • Previous: ${liveProgress.title} (${liveProgress.score.toLocaleString()} RP)`)
        : (lang === "hu"
            ? `Még ${liveProgress.neededForNext.toLocaleString()} RP a következő divízióig`
            : `${liveProgress.neededForNext.toLocaleString()} RP to next division`);

      rankBlockHtml = `
        <div style="color: #facc15; font-weight: 600; margin-top: 0.25rem; display: flex; justify-content: space-between; align-items: center;">
          <span>🏆 ${escapeHtml(liveProgress.title)} (${liveProgress.score.toLocaleString()} RP)</span>
          <span style="font-size: 0.68rem; color: #94a3b8;">${liveProgress.percent}%</span>
        </div>
        <div style="width: 100%; height: 5px; background: rgba(255,255,255,0.12); border-radius: 99px; overflow: hidden; margin: 0.25rem 0 0.2rem;">
          <div style="width: ${liveProgress.percent}%; height: 100%; background: linear-gradient(90deg, #ff6b00, #facc15); border-radius: 99px;"></div>
        </div>
        <div style="font-size: 0.68rem; color: #94a3b8; margin-bottom: 0.2rem;">${escapeHtml(rpSubtext)}</div>
      `;
    } else {
      const resetNote = lang === "hu"
        ? "Unranked (0 RP) — játssz 1 Ranked meccset a frissítéshez"
        : "Unranked (0 RP) — play 1 Ranked match to sync";
      rankBlockHtml = `<div style="color: #facc15; font-weight: 600; margin-top: 0.2rem; font-size: 0.76rem;">🏆 ${escapeHtml(resetNote)}</div>`;
    }

    const legendName = data.legend?.LegendName || "Unknown";
    const topTracker = data.trackers?.[0]
      ? `${data.trackers[0].name}: ${data.trackers[0].value}`
      : `Level ${data.global?.level || "-"}`;

    container.innerHTML = `
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem; border-bottom: 1px solid rgba(255,255,255,0.1); padding-bottom: 0.4rem;">
        <div style="display: flex; gap: 0.35rem;">
          <button type="button" id="pw-tab-profile" class="mini-tab-btn active" onclick="switchPlayerWidgetTab('profile')">
            ${escapeHtml(tr("pw.tab_stats", "👤 MY STATS"))}
          </button>
          <button type="button" id="pw-tab-action" class="mini-tab-btn" onclick="switchPlayerWidgetTab('action')">
            ${escapeHtml(tr("pw.tab_actions", "⚡ ACTIONS"))}
          </button>
        </div>
        <button type="button" id="pw-change-btn" style="background: none; border: none; color: #94a3b8; font-size: 0.68rem; cursor: pointer; text-decoration: underline;">
          ${escapeHtml(tr("pw.change_id", "Change ID"))}
        </button>
      </div>

      <div id="pw-profile-view" style="font-size: 0.8rem; line-height: 1.45;">
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <strong style="color: #fff; font-size: 0.92rem;">${escapeHtml(cleanName)}</strong>
          <span style="font-size: 0.68rem; color: #ff6b00; border: 1px solid rgba(255,107,0,0.4); padding: 0.1rem 0.4rem; border-radius: 3px;">${escapeHtml(platform)}</span>
        </div>
        ${rankBlockHtml}
        <div style="color: #cbd5e1; font-size: 0.76rem; margin-top: 0.15rem;">
          Legend: <strong style="color: #fff;">${escapeHtml(legendName)}</strong> • ${escapeHtml(topTracker)}
        </div>
      </div>

      <div id="pw-action-view" style="display: none; font-size: 0.78rem;">
        <p style="color: #cbd5e1; margin: 0 0 0.5rem;">${escapeHtml(tr("pw.actions_desc", "Jump directly to your live telemetry tools:"))}</p>
        <div style="display: flex; gap: 0.45rem; margin-bottom: 0.45rem;">
          <a href="analyze.html?player=${encodeURIComponent(cleanName)}" class="mini-tab-btn active" style="text-decoration: none; flex: 1; text-align: center;">
            ${escapeHtml(tr("pw.go_tracker", "Live Session Tracker →"))}
          </a>
          <a href="meta.html" class="mini-tab-btn" style="text-decoration: none; flex: 1; text-align: center;">
            ${escapeHtml(tr("pw.go_builder", "Loadout Builder →"))}
          </a>
        </div>
        <button type="button" id="pw-share-btn" onclick="copyPlayerShareLink('${escapeHtml(cleanName)}', '${escapeHtml(platform)}')"
          style="width: 100%; padding: 0.35rem; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.18); border-radius: 4px; color: #e2e8f0; font-size: 0.72rem; cursor: pointer;">
          ${lang === "hu" ? "📋 Megosztási link másolása (Discord / Twitch)" : "📋 Copy Shareable Profile Link"}
        </button>
      </div>
    `;

    document.getElementById("pw-change-btn")?.addEventListener("click", () => {
      localStorage.removeItem(STORAGE_PLAYER_KEY);
      renderPinForm();
    });
  } catch (err) {
    console.error("Player widget error:", err);
    renderPinForm("Network error while loading profile.");
  }
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = String(str ?? "");
  return div.innerHTML;
}
