function extractPlayerTotals(apiData) {
  const global = apiData.global || {};
  const legendsAll = apiData.legends?.all || {};
  const selected = apiData.legends?.selected || {};
  const activeLegend = selected.LegendName || "Unknown";

  let totalKills = 0;
  let totalDamage = 0;

  if (apiData.total?.kills?.value !== undefined) {
    totalKills = Math.max(totalKills, Number(apiData.total.kills.value || 0));
  }
  if (apiData.total?.damage?.value !== undefined) {
    totalDamage = Math.max(totalDamage, Number(apiData.total.damage.value || 0));
  }

  let trackerKillsSum = 0;
  let trackerDamageSum = 0;

  const inspectTrackers = (trackerList) => {
    if (!Array.isArray(trackerList)) return;
    for (const tracker of trackerList) {
      const key = String(tracker.key || "").toLowerCase();
      const name = String(tracker.name || "").toLowerCase();
      const val = Number(tracker.value || 0);
      if (!val || isNaN(val)) continue;

      if (key === "kills" || key === "br_kills" || name.includes("kills")) {
        // Kizárjuk a "season", "wins", "headshots" jellegű félrevezető kulcsokat
        if (!name.includes("season") && !name.includes("headshot") && !name.includes("win")) {
          trackerKillsSum += val;
        }
      }
      if (key === "damage" || key === "br_damage" || name.includes("damage")) {
        if (!name.includes("season") && !name.includes("avg")) {
          trackerDamageSum += val;
        }
      }
    }
  };

  for (const legendKey in legendsAll) {
    inspectTrackers(legendsAll[legendKey]?.data);
  }
  if (trackerKillsSum === 0 && trackerDamageSum === 0) {
    inspectTrackers(selected.data);
  }

  if (totalKills === 0) totalKills = trackerKillsSum;
  if (totalDamage === 0) totalDamage = trackerDamageSum;

  return {
    uid: String(global.uid),
    name: global.name,
    platform: global.platform,
    activeLegend,
    rp: Number(global.rank?.rankScore || 0),
    kills: totalKills,
    damage: totalDamage,
    rawLegends: legendsAll,
  };
}