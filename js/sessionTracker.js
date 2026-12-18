const SESSION_API_BASE = (
  typeof API_BASE_URL !== "undefined"
    ? API_BASE_URL
    : window.ApexAnalyzer?.baseUrl ||
      (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1"
        ? "http://localhost:3000"
        : "https://apex-legends-analyzer-1.onrender.com")
) + "/api";

class LiveSessionTracker {
  constructor() {
    this.session = null;
    this.countdownInterval = null;
    this.POLL_SECONDS = 60;
    this.secondsLeft = this.POLL_SECONDS;
    this.recordedMatches = [];
    this.chartInstance = null;

    this.cacheElements();
    this.ensureChartLibrary();
    this.bindEvents();
    this.restoreFromStorage();

    window.addEventListener("languageChanged", () => {
      if (this.session) {
        this.renderCoachPanel();
      }
    });
  }

  getLang() {
    return typeof window.getCurrentLang === "function" ? window.getCurrentLang() : "en";
  }

  ensureChartLibrary() {
    if (window.Chart || document.getElementById("chartjs-cdn-script")) return;
    const script = document.createElement("script");
    script.id = "chartjs-cdn-script";
    script.src = "https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js";
    script.onload = () => {
      if (this.recordedMatches.length > 0) this.renderSessionChart();
    };
    document.head.appendChild(script);
  }

  cacheElements() {
    this.startBtn = document.getElementById("start-session-btn");
    this.syncNowBtn = document.getElementById("sync-session-btn");
    this.endBtn = document.getElementById("end-session-btn");
    this.statusBadge = document.getElementById("session-status-badge");
    this.timerText = document.getElementById("session-sync-timer");

    this.activePanel = document.getElementById("session-active-panel");
    this.idlePanel = document.getElementById("session-idle-panel");

    this.kpiMatches = document.getElementById("session-matches");
    this.kpiKills = document.getElementById("session-kills");
    this.kpiDamage = document.getElementById("session-damage");
    this.kpiRp = document.getElementById("session-rp");
    this.matchList = document.getElementById("session-match-list");
  }

  bindEvents() {
    this.startBtn?.addEventListener("click", () => this.startSession());
    this.syncNowBtn?.addEventListener("click", () => this.syncNow(true));
    this.endBtn?.addEventListener("click", () => this.endSession());
  }

  getCurrentPlayerTarget() {
    const params = new URLSearchParams(window.location.search);
    const playerInput =
      document.getElementById("playerNameInput") ||
      document.getElementById("playerName") ||
      document.querySelector('input[type="text"]');

    const player = playerInput?.value.trim() || params.get("player");

    let platform = params.get("platform") || "PC";
    const bodyText = document.body.innerText;
    const platformMatch = bodyText.match(/Platform:\s*(PC|PS4|X1)/i);
    if (platformMatch) {
      platform = platformMatch[1].toUpperCase();
    }

    return { player, platform };
  }

  async restoreFromStorage() {
    const savedSessionId = localStorage.getItem("apex_active_session_id");
    const savedPlayer = localStorage.getItem("apex_active_session_player");
    const savedPlatform = localStorage.getItem("apex_active_session_platform");

    if (savedSessionId && savedPlayer && savedPlatform) {
      await this.startSession(savedPlayer, savedPlatform, true);
    }
  }

  async startSession(overridePlayer = null, overridePlatform = null, isRestore = false) {
    const target = overridePlayer
      ? { player: overridePlayer, platform: overridePlatform }
      : this.getCurrentPlayerTarget();

    if (!target.player) {
      alert("Előbb írj be egy nevet a PLAYER TRACKER mezőbe!");
      return;
    }

    if (this.startBtn) {
      this.startBtn.disabled = true;
      this.startBtn.textContent = "STARTING...";
    }

    try {
      const res = await fetch(`${SESSION_API_BASE}/session/start`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(target),
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error || "Hiba az indításkor.");

      this.session = data.session;
      localStorage.setItem("apex_active_session_id", this.session.id);
      localStorage.setItem("apex_active_session_player", target.player);
      localStorage.setItem("apex_active_session_platform", target.platform);

      this.switchToActiveUI();
      this.renderTotals(this.session);
      await this.loadHistory();
      this.startPolling();
    } catch (err) {
      console.error(err);
      if (!isRestore) alert(`Session hiba: ${err.message}`);
      this.clearStorage();
    } finally {
      if (this.startBtn) {
        this.startBtn.disabled = false;
        this.startBtn.textContent = "START LIVE SESSION";
      }
    }
  }

  startPolling() {
    this.stopPolling();
    this.secondsLeft = this.POLL_SECONDS;
    this.updateTimerUI();

    this.countdownInterval = setInterval(() => {
      this.secondsLeft--;
      if (this.secondsLeft <= 0) {
        this.secondsLeft = this.POLL_SECONDS;
        this.syncNow(false);
      }
      this.updateTimerUI();
    }, 1000);
  }

  stopPolling() {
    if (this.countdownInterval) clearInterval(this.countdownInterval);
    this.countdownInterval = null;
  }

  updateTimerUI() {
    if (this.timerText) {
      this.timerText.textContent = `NEXT AUTO-SYNC IN ${this.secondsLeft}S`;
    }
  }

  async syncNow(isManual = false) {
    if (!this.session) return;
    if (this.syncNowBtn) this.syncNowBtn.disabled = true;
    if (this.timerText) this.timerText.textContent = "SYNCING WITH API...";

    try {
      const res = await fetch(`${SESSION_API_BASE}/session/${this.session.id}/sync`, {
        method: "POST",
      });
      const data = await res.json();

      if (res.ok && data.updated) {
        this.session = data.session;
        this.renderTotals(this.session);
        this.recordedMatches.push(data.latestMatch);
        this.prependMatchCard(data.latestMatch, this.session.matches_played);
        this.renderCoachPanel();
        this.renderSessionChart();
      } else if (isManual && this.timerText) {
        this.timerText.textContent = "NO NEW MATCH DATA YET";
      }
    } catch (err) {
      console.error("Sync hiba:", err);
    } finally {
      if (this.syncNowBtn) this.syncNowBtn.disabled = false;
      this.secondsLeft = this.POLL_SECONDS;
    }
  }

  async loadHistory() {
    if (!this.session || !this.matchList) return;
    try {
      const res = await fetch(`${SESSION_API_BASE}/session/${this.session.id}/history`);
      const data = await res.json();
      this.matchList.innerHTML = "";
      this.recordedMatches = Array.isArray(data.matches) ? [...data.matches] : [];

      if (this.recordedMatches.length === 0) {
        this.matchList.innerHTML = `<p class="session-empty">No matches recorded yet. Play a match and click SYNC NOW or wait for auto-sync.</p>`;
        this.renderCoachPanel();
        this.renderSessionChart();
        return;
      }

      this.recordedMatches.forEach((match, index) => {
        this.prependMatchCard(match, index + 1);
      });
      this.renderCoachPanel();
      this.renderSessionChart();
    } catch (err) {
      console.error("History betöltési hiba:", err);
    }
  }

  renderCoachPanel() {
    if (!this.activePanel) return;

    let coachEl = document.getElementById("session-coach-panel");
    if (!coachEl) {
      coachEl = document.createElement("div");
      coachEl.id = "session-coach-panel";
      coachEl.style.cssText =
        "margin: 0.9rem 0; padding: 0.85rem 1rem; background: rgba(15, 23, 42, 0.72); border: 1px solid rgba(0, 255, 157, 0.28); border-left: 4px solid #00ff9d; border-radius: 6px;";
      const chartWrapper = document.getElementById("session-chart-wrapper");
      if (chartWrapper) {
        this.activePanel.insertBefore(coachEl, chartWrapper);
      } else {
        this.activePanel.insertBefore(coachEl, this.matchList);
      }
    }

    const lang = this.getLang();
    const count = this.recordedMatches.length;

    if (count === 0) {
      coachEl.innerHTML = `
        <div style="font-size: 0.7rem; color: #00ff9d; font-weight: 700; letter-spacing: 0.6px; margin-bottom: 0.3rem;">
          ${lang === "hu" ? "🎯 PERFORMANCE COACH & RANK-UP ELŐREJELZÉS" : "🎯 PERFORMANCE COACH & RANK-UP PREDICTOR"}
        </div>
        <div style="font-size: 0.78rem; color: #cbd5e1;">
          ${lang === "hu"
            ? "Játssz le legalább 1 meccset a szinkronizálás után, és automatikusan kiszámolom a meccsenkénti RP tempódat, a legjobb meccsrekordodat és a személyes edzői tippeket."
            : "Record at least 1 match to unlock your live RP pace, session bests, and tailored coaching insights."}
        </div>
      `;
      return;
    }

    const totalRp = this.recordedMatches.reduce((acc, m) => acc + Number(m.delta_rp || 0), 0);
    const totalKills = this.recordedMatches.reduce((acc, m) => acc + Number(m.delta_kills || 0), 0);
    const totalDmg = this.recordedMatches.reduce((acc, m) => acc + Number(m.delta_damage || 0), 0);

    const avgRp = totalRp / count;
    const avgKills = (totalKills / count).toFixed(1);
    const avgDmg = Math.round(totalDmg / count);

    const bestMatch = this.recordedMatches.reduce((best, m) =>
      Number(m.delta_damage || 0) > Number(best.delta_damage || 0) ? m : best
    , this.recordedMatches[0]);

    // Tilt / Hot Streak ellenőrzés
    const last3 = this.recordedMatches.slice(-3);
    const isTiltRisk = last3.length === 3 && last3.every((m) => Number(m.delta_rp || 0) < 0);
    const last2 = this.recordedMatches.slice(-2);
    const isHotStreak = last2.length === 2 && last2.every((m) => Number(m.delta_rp || 0) > 0);

    let insightText = "";
    let borderColor = "#00ff9d";

    if (isTiltRisk) {
      borderColor = "#ff4d4d";
      insightText = lang === "hu"
        ? "⚠️ Tilt figyelmeztetés: 3 egymást követő mínuszos meccs. Tarts egy 5–10 perces szünetet vagy válts komfort-fegyverre, mielőtt tovább grindolsz."
        : "⚠️ Tilt Alert: 3 negative RP matches in a row. Take a 5–10 minute reset or switch to a comfort loadout.";
    } else if (isHotStreak) {
      borderColor = "#00ff9d";
      insightText = lang === "hu"
        ? "🔥 Hot Streak! Sorozatban több pozitív RP-s meccsed van — jó a lendület, tartsd ezt a pozicionálást!"
        : "🔥 Hot Streak! Multiple positive RP matches in a row — keep playing smart around the zone.";
    } else if (avgDmg >= 600 && Number(avgKills) < 1.5) {
      borderColor = "#facc15";
      insightText = lang === "hu"
        ? "💡 Fejlődési tipp: Erős a sebzésátlagod, de kevesebb a kill. Fókuszálj a knockok gyors befejezésére és a csapatfókuszra."
        : "💡 Coaching Tip: Strong damage output, lower kill conversion. Focus on confirming knocks and coordinating team focus.";
    } else {
      borderColor = "#ff6b00";
      insightText = lang === "hu"
        ? "📈 Stabil session. Kövesd a meccsenkénti átlagot, és próbáld tartani a pozitív RP/meccs ütemet a következő divízióig."
        : "📈 Steady session pace. Keep tracking your per-match averages to climb smoothly.";
    }

    coachEl.style.borderLeftColor = borderColor;

    const etaText = avgRp > 0
      ? (lang === "hu"
          ? `~${Math.ceil(1000 / avgRp)} meccs (+1000 RP)`
          : `~${Math.ceil(1000 / avgRp)} matches (+1000 RP)`)
      : (lang === "hu" ? "Pozitív RP tempó szükséges" : "Needs positive RP pace");

    coachEl.innerHTML = `
      <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.4rem; margin-bottom: 0.45rem;">
        <span style="font-size: 0.7rem; color: #00ff9d; font-weight: 700; letter-spacing: 0.6px;">
          ${lang === "hu" ? "🎯 PERFORMANCE COACH & RANK-UP ELŐREJELZÉS" : "🎯 PERFORMANCE COACH & RANK-UP PREDICTOR"}
        </span>
        <span style="font-size: 0.7rem; color: #facc15; font-weight: 700;">
          ${lang === "hu" ? "Legjobb meccs:" : "Best Match:"} ${Number(bestMatch.delta_damage || 0).toLocaleString()} DMG / ${bestMatch.delta_kills || 0} K
        </span>
      </div>
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 0.5rem; margin-bottom: 0.55rem; font-size: 0.75rem;">
        <div style="background: rgba(255,255,255,0.04); padding: 0.4rem 0.55rem; border-radius: 4px;">
          <span style="color: #94a3b8; display: block; font-size: 0.65rem;">AVG RP / MATCH</span>
          <strong style="color: ${avgRp >= 0 ? "#2ecc71" : "#ff4d4d"};">${avgRp >= 0 ? "+" : ""}${avgRp.toFixed(0)} RP</strong>
        </div>
        <div style="background: rgba(255,255,255,0.04); padding: 0.4rem 0.55rem; border-radius: 4px;">
          <span style="color: #94a3b8; display: block; font-size: 0.65rem;">AVG DMG / MATCH</span>
          <strong style="color: #f8fafc;">${avgDmg.toLocaleString()}</strong>
        </div>
        <div style="background: rgba(255,255,255,0.04); padding: 0.4rem 0.55rem; border-radius: 4px;">
          <span style="color: #94a3b8; display: block; font-size: 0.65rem;">AVG KILLS / MATCH</span>
          <strong style="color: #f8fafc;">${avgKills}</strong>
        </div>
        <div style="background: rgba(255,255,255,0.04); padding: 0.4rem 0.55rem; border-radius: 4px;">
          <span style="color: #94a3b8; display: block; font-size: 0.65rem;">DIV. CLIMB ETA</span>
          <strong style="color: #ffbc0d;">${etaText}</strong>
        </div>
      </div>
      <div style="font-size: 0.78rem; color: #e2e8f0; line-height: 1.4;">
        ${insightText}
      </div>
    `;
  }

  renderSessionChart() {
    if (!this.activePanel || !window.Chart) return;

    let chartWrapper = document.getElementById("session-chart-wrapper");
    if (!chartWrapper) {
      chartWrapper = document.createElement("div");
      chartWrapper.id = "session-chart-wrapper";
      chartWrapper.style.cssText =
        "margin: 0.9rem 0; padding: 0.75rem; background: rgba(0,0,0,0.35); border: 1px solid rgba(255,107,0,0.28); border-radius: 6px;";
      chartWrapper.innerHTML = `
        <div style="font-size: 0.7rem; color: #ff6b00; font-weight: 700; margin-bottom: 0.4rem; letter-spacing: 0.5px;">
          SESSION TELEMETRY CURVE (CUMULATIVE RP &amp; KILLS)
        </div>
        <div style="height: 155px; width: 100%;">
          <canvas id="session-progress-chart"></canvas>
        </div>
      `;
      this.activePanel.insertBefore(chartWrapper, this.matchList);
    }

    const canvas = document.getElementById("session-progress-chart");
    if (!canvas) return;

    const labels = ["Start"];
    const cumulativeRp = [0];
    const cumulativeKills = [0];

    let runningRp = 0;
    let runningKills = 0;

    this.recordedMatches.forEach((m, idx) => {
      runningRp += Number(m.delta_rp || 0);
      runningKills += Number(m.delta_kills || 0);
      labels.push(`M#${idx + 1}`);
      cumulativeRp.push(runningRp);
      cumulativeKills.push(runningKills);
    });

    if (this.chartInstance) {
      this.chartInstance.destroy();
    }

    this.chartInstance = new window.Chart(canvas, {
      type: "line",
      data: {
        labels,
        datasets: [
          {
            label: "Net RP",
            data: cumulativeRp,
            borderColor: "#ff6b00",
            backgroundColor: "rgba(255, 107, 0, 0.15)",
            tension: 0.3,
            fill: true,
            yAxisID: "y"
          },
          {
            label: "Kills",
            data: cumulativeKills,
            borderColor: "#00ff9d",
            backgroundColor: "transparent",
            borderDash: [4, 4],
            tension: 0.25,
            yAxisID: "y1"
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { labels: { color: "#cbd5e1", font: { size: 11 } } }
        },
        scales: {
          x: { ticks: { color: "#94a3b8", font: { size: 10 } }, grid: { color: "rgba(255,255,255,0.05)" } },
          y: {
            position: "left",
            ticks: { color: "#ff6b00", font: { size: 10 } },
            grid: { color: "rgba(255,255,255,0.06)" }
          },
          y1: {
            position: "right",
            ticks: { color: "#00ff9d", font: { size: 10 }, stepSize: 1 },
            grid: { drawOnChartArea: false }
          }
        }
      }
    });
  }

  async endSession() {
    if (!this.session) return;
    this.stopPolling();

    try {
      await fetch(`${SESSION_API_BASE}/session/${this.session.id}/end`, {
        method: "POST",
      });
    } catch (err) {
      console.error("Session lezárási hiba:", err);
    } finally {
      this.session = null;
      this.recordedMatches = [];
      if (this.chartInstance) {
        this.chartInstance.destroy();
        this.chartInstance = null;
      }
      const coachEl = document.getElementById("session-coach-panel");
      if (coachEl) coachEl.remove();
      this.clearStorage();
      this.switchToIdleUI();
    }
  }

  clearStorage() {
    localStorage.removeItem("apex_active_session_id");
    localStorage.removeItem("apex_active_session_player");
    localStorage.removeItem("apex_active_session_platform");
  }

  switchToActiveUI() {
    if (this.idlePanel) this.idlePanel.style.display = "none";
    if (this.activePanel) this.activePanel.style.display = "block";
    if (this.statusBadge) {
      this.statusBadge.textContent = `● LIVE // ${this.session.player_name}`;
      this.statusBadge.classList.add("is-live");
    }
  }

  switchToIdleUI() {
    if (this.activePanel) this.activePanel.style.display = "none";
    if (this.idlePanel) this.idlePanel.style.display = "flex";
    if (this.statusBadge) {
      this.statusBadge.textContent = "OFFLINE";
      this.statusBadge.classList.remove("is-live");
    }
  }

  renderTotals(session) {
    if (this.kpiMatches) this.kpiMatches.textContent = session.matches_played;
    if (this.kpiKills) this.kpiKills.textContent = `+${session.total_kills_gained}`;
    if (this.kpiDamage) this.kpiDamage.textContent = `+${session.total_damage_gained.toLocaleString()}`;
    if (this.kpiRp) {
      const rp = session.total_rp_gained;
      this.kpiRp.textContent = rp >= 0 ? `+${rp}` : `${rp}`;
      this.kpiRp.style.color = rp >= 0 ? "#2ecc71" : "#ff4d4d";
    }
  }

  prependMatchCard(match, matchNumber) {
    if (!this.matchList) return;
    const emptyMsg = this.matchList.querySelector(".session-empty");
    if (emptyMsg) emptyMsg.remove();

    const time = new Date(match.captured_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const rpSign = match.delta_rp >= 0 ? "+" : "";
    const rpClass = match.delta_rp >= 0 ? "rp-positive" : "rp-negative";

    const card = document.createElement("div");
    card.className = "session-match-row";
    card.innerHTML = `
      <span class="match-num">MATCH #${matchNumber}</span>
      <span class="match-legend">${match.active_legend}</span>
      <span class="match-stat"><strong>${match.delta_kills}</strong> KILLS</span>
      <span class="match-stat"><strong>${match.delta_damage}</strong> DMG</span>
      <span class="match-rp ${rpClass}">${rpSign}${match.delta_rp} RP</span>
      <span class="match-time">${time}</span>
    `;
    this.matchList.prepend(card);
  }
}

document.addEventListener("DOMContentLoaded", () => {
  window.sessionTracker = new LiveSessionTracker();
});
