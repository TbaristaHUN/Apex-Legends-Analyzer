document.addEventListener("DOMContentLoaded", () => {
  const loadWrappedBtn = document.getElementById("load-wrapped-btn");
  if (!loadWrappedBtn) return;

  const statusEl = document.getElementById("wrapped-status");
  const contentEl = document.getElementById("wrapped-content");
  const badgeEl = document.getElementById("wrapped-badge");

  function ensureShareButton(playerName, platform = "PC") {
    let shareBtn = document.getElementById("wrapped-share-btn");
    const watermark = contentEl?.querySelector(".wrapped-watermark");

    if (!shareBtn && contentEl) {
      shareBtn = document.createElement("button");
      shareBtn.id = "wrapped-share-btn";
      shareBtn.type = "button";
      shareBtn.className = "supplybin-button";
      shareBtn.style.cssText =
        "margin-top: 10px; font-size: 0.72rem; padding: 6px 14px; border-color: #ffbc0d; color: #ffbc0d;";
      shareBtn.textContent = "🔗 SHARE PROFILE LINK";

      if (watermark) {
        watermark.insertAdjacentElement("beforebegin", shareBtn);
      } else {
        contentEl.appendChild(shareBtn);
      }
    }

    if (shareBtn) {
      const shareUrl = `${window.location.origin}/player.html?name=${encodeURIComponent(playerName)}&platform=${encodeURIComponent(platform)}`;
      shareBtn.onclick = async () => {
        try {
          await navigator.clipboard.writeText(shareUrl);
          shareBtn.textContent = "✅ LINK COPIED!";
          setTimeout(() => {
            shareBtn.textContent = "🔗 SHARE PROFILE LINK";
          }, 2000);
        } catch {
          prompt("Copy this shareable profile link:", shareUrl);
        }
      };
    }
  }

  loadWrappedBtn.addEventListener("click", async () => {
    const uid = localStorage.getItem("lastTrackedUid") || "1006116034721";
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

      const detectedPlatform =
        localStorage.getItem("apex_active_session_platform") || "PC";
      ensureShareButton(data.playerName, detectedPlatform);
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
