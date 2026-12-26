document.addEventListener("DOMContentLoaded", () => {
  const loadWrappedBtn = document.getElementById("load-wrapped-btn");
  if (!loadWrappedBtn) return;

  loadWrappedBtn.addEventListener("click", async () => {
    const statusEl = document.getElementById("wrapped-status");
    const contentEl = document.getElementById("wrapped-content");
    const badgeEl = document.getElementById("wrapped-badge");

    // Teszteléshez alapértelmezett UID (TBaristaHUN)
    const uid = "1006116034721";
    const apiBase =
    window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1"
    ? "http://localhost:3000"
    : "https://apex-legends-analyzer-1.onrender.com";

    loadWrappedBtn.disabled = true;
    loadWrappedBtn.textContent = "LOADING...";
    statusEl.style.display = "none";

    try {
      const res = await fetch(`${apiBase}/api/session/weekly-wrapped/${uid}`);
      const data = await res.json();

      if (!data.hasData) {
        contentEl.style.display = "none";
        statusEl.textContent = data.message || "Nincs adat az elmúlt 7 napból.";
        statusEl.style.display = "block";
        badgeEl.textContent = "NO DATA";
        return;
      }

      document.getElementById("wrapped-player-name").textContent = data.playerName;
      document.getElementById("wrapped-top-legend").textContent = data.topLegend;
      document.getElementById("wrapped-top-map").textContent = data.topMap;
      document.getElementById("wrapped-matches").textContent = data.matchesAnalyzed;
      document.getElementById("wrapped-kills").textContent = data.totals.kills;
      document.getElementById("wrapped-avg-dmg").textContent = data.totals.avgDamage;

      const rpEl = document.getElementById("wrapped-rp");
      const rpVal = data.totals.rpChange;
      rpEl.textContent = rpVal > 0 ? `+${rpVal}` : rpVal;
      rpEl.style.color = rpVal >= 0 ? "#2ecc71" : "#ef4444";

      const rankImg = document.getElementById("wrapped-rank-img");
      if (data.currentRankImg) {
        rankImg.src = data.currentRankImg;
        rankImg.style.display = "block";
      } else {
        rankImg.style.display = "none";
      }

      const bm = data.bestMatch;
      const rpClass = bm.rpChange >= 0 ? "rp-positive" : "rp-negative";
      const rpSign = bm.rpChange > 0 ? "+" : "";
      document.getElementById("wrapped-best-match").innerHTML =
        `<strong>BEST MATCH:</strong> ${bm.map} (${bm.legend}) · ${bm.kills} Kills · ${bm.damage} DMG · <span class="${rpClass}">${rpSign}${bm.rpChange} RP</span>`;

      badgeEl.textContent = `${data.periodDays}D LIVE`;
      contentEl.style.display = "block";
    } catch (err) {
      statusEl.textContent = "Hiba történt a Weekly Wrapped betöltésekor.";
      statusEl.style.display = "block";
      console.error("Weekly Wrapped fetch error:", err);
    } finally {
      loadWrappedBtn.disabled = false;
      loadWrappedBtn.textContent = "REFRESH WRAPPED";
    }
  });
});