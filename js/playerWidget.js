const WIDGET_API_BASE = (typeof API_BASE_URL !== "undefined" ? API_BASE_URL : "") + "/api";
const STORAGE_PLAYER_KEY = "apex_pinned_player";

function tr(key, fallback) {
  return typeof window.t === "function" ? window.t(key) : fallback;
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
    btnProfile.classList.add("active");
    btnAction.classList.remove("active");
  } else {
    profileEl.style.display = "none";
    actionEl.style.display = "block";
    btnProfile.classList.remove("active");
    btnAction.classList.add("active");
  }
};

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

function renderPinForm() {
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
    <div id="pw-error-msg" style="color: #ef4444; font-size: 0.72rem; margin-top: 0.35rem;"></div>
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
      localStorage.removeItem(STORAGE_PLAYER_KEY);
      renderPinForm();
      const errEl = document.getElementById("pw-error-msg");
      if (errEl) errEl.textContent = data.error || "Player not found.";
      return;
    }

    localStorage.setItem(STORAGE_PLAYER_KEY, data.global.name);

    const rankText = data.rank?.rankName
      ? `${data.rank.rankName} ${data.rank.rankDiv || ""} (${Number(data.rank.rankScore || 0).toLocaleString()} RP)`
      : "Unranked";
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
          <strong style="color: #fff; font-size: 0.92rem;">${escapeHtml(data.global.name)}</strong>
          <span style="font-size: 0.68rem; color: #ff6b00; border: 1px solid rgba(255,107,0,0.4); padding: 0.1rem 0.4rem; border-radius: 3px;">${escapeHtml(data.platform || "PC")}</span>
        </div>
        <div style="color: #facc15; font-weight: 600; margin-top: 0.2rem;">🏆 ${escapeHtml(rankText)}</div>
        <div style="color: #cbd5e1; font-size: 0.76rem; margin-top: 0.15rem;">
          Legend: <strong style="color: #fff;">${escapeHtml(legendName)}</strong> • ${escapeHtml(topTracker)}
        </div>
      </div>

      <div id="pw-action-view" style="display: none; font-size: 0.78rem;">
        <p style="color: #cbd5e1; margin: 0 0 0.5rem;">${escapeHtml(tr("pw.actions_desc", "Jump directly to your live telemetry tools:"))}</p>
        <div style="display: flex; gap: 0.45rem;">
          <a href="analyze.html?player=${encodeURIComponent(data.global.name)}" class="mini-tab-btn active" style="text-decoration: none; flex: 1; text-align: center;">
            ${escapeHtml(tr("pw.go_tracker", "Live Session Tracker →"))}
          </a>
          <a href="meta.html" class="mini-tab-btn" style="text-decoration: none; flex: 1; text-align: center;">
            ${escapeHtml(tr("pw.go_builder", "Loadout Builder →"))}
          </a>
        </div>
      </div>
    `;

    document.getElementById("pw-change-btn")?.addEventListener("click", () => {
      localStorage.removeItem(STORAGE_PLAYER_KEY);
      renderPinForm();
    });
  } catch (err) {
    console.error("Player widget error:", err);
    renderPinForm();
  }
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = String(str ?? "");
  return div.innerHTML;
}