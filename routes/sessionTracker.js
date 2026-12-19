const express = require("express");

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

function createSessionTrackerRouter({ pool, axios, apiKey }) {
  const router = express.Router();

  router.post("/session/start", async (req, res) => {
    try {
      const { player, platform } = req.body;
      if (!player || !platform) {
        return res.status(400).json({ error: "Hiányzó player vagy platform." });
      }

      const { data: apiData } = await axios.get("https://api.mozambiquehe.re/bridge", {
        params: { auth: apiKey, player, platform },
      });
      const stats = extractPlayerTotals(apiData);

      const existingRes = await pool.query(
        `SELECT * FROM game_sessions 
         WHERE player_uid = $1 AND platform = $2 AND is_active = TRUE 
         LIMIT 1`,
        [stats.uid, stats.platform]
      );

      if (existingRes.rows.length > 0) {
        return res.json({
          session: existingRes.rows[0],
          message: "Meglévő aktív session betöltve.",
        });
      }

      const newSessionRes = await pool.query(
        `INSERT INTO game_sessions (player_uid, platform, player_name) 
         VALUES ($1, $2, $3) 
         RETURNING *`,
        [stats.uid, stats.platform, stats.name]
      );
      const newSession = newSessionRes.rows[0];

      await pool.query(
        `INSERT INTO session_snapshots 
         (session_id, active_legend, current_rp, cumulative_kills, cumulative_damage, raw_legend_stats) 
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          newSession.id,
          stats.activeLegend,
          stats.rp,
          stats.kills,
          stats.damage,
          JSON.stringify(stats.rawLegends),
        ]
      );

      res.status(201).json({ session: newSession, baseline: stats });
    } catch (err) {
      console.error("Session start error:", err.message);
      res.status(500).json({ error: "Nem sikerült elindítani a sessiont.", details: err.message });
    }
  });

  router.post("/session/:sessionId/sync", async (req, res) => {
    try {
      const { sessionId } = req.params;

      const sessionRes = await pool.query(
        `SELECT * FROM game_sessions WHERE id = $1 AND is_active = TRUE`,
        [sessionId]
      );
      if (sessionRes.rows.length === 0) {
        return res.status(404).json({ error: "Aktív session nem található." });
      }
      const session = sessionRes.rows[0];

      const lastSnapRes = await pool.query(
        `SELECT * FROM session_snapshots 
         WHERE session_id = $1 
         ORDER BY captured_at DESC 
         LIMIT 1`,
        [sessionId]
      );
      const lastSnap = lastSnapRes.rows[0];

      const { data: apiData } = await axios.get("https://api.mozambiquehe.re/bridge", {
        params: { auth: apiKey, uid: session.player_uid, platform: session.platform },
      });
      const current = extractPlayerTotals(apiData);

      const deltaKills = Math.max(0, current.kills - lastSnap.cumulative_kills);
      const deltaDamage = Math.max(0, current.damage - lastSnap.cumulative_damage);
      const deltaRp = current.rp - lastSnap.current_rp;

      if (deltaKills === 0 && deltaDamage === 0 && deltaRp === 0) {
        return res.json({ updated: false, session, message: "Még nincs új meccs adat." });
      }

      const newSnapRes = await pool.query(
        `INSERT INTO session_snapshots 
         (session_id, active_legend, current_rp, cumulative_kills, cumulative_damage, delta_kills, delta_damage, delta_rp, raw_legend_stats) 
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) 
         RETURNING *`,
        [
          sessionId,
          current.activeLegend,
          current.rp,
          current.kills,
          current.damage,
          deltaKills,
          deltaDamage,
          deltaRp,
          JSON.stringify(current.rawLegends),
        ]
      );

      const updatedSessionRes = await pool.query(
        `UPDATE game_sessions 
         SET total_kills_gained = total_kills_gained + $1,
             total_damage_gained = total_damage_gained + $2,
             total_rp_gained = total_rp_gained + $3,
             matches_played = matches_played + 1
         WHERE id = $4 
         RETURNING *`,
        [deltaKills, deltaDamage, deltaRp, sessionId]
      );

      res.json({
        updated: true,
        session: updatedSessionRes.rows[0],
        latestMatch: newSnapRes.rows[0],
      });
    } catch (err) {
      console.error("Session sync error:", err.message);
      res.status(500).json({ error: "Szinkronizációs hiba.", details: err.message });
    }
  });

  router.post("/session/:sessionId/end", async (req, res) => {
    try {
      const { sessionId } = req.params;
      const result = await pool.query(
        `UPDATE game_sessions 
         SET is_active = FALSE, ended_at = NOW() 
         WHERE id = $1 
         RETURNING *`,
        [sessionId]
      );
      res.json({ session: result.rows[0] });
    } catch (err) {
      res.status(500).json({ error: "Nem sikerült lezárni a sessiont." });
    }
  });

  router.get("/session/:sessionId/history", async (req, res) => {
    try {
      const { sessionId } = req.params;
      const result = await pool.query(
        `SELECT id, captured_at, active_legend, current_rp, delta_kills, delta_damage, delta_rp 
         FROM session_snapshots 
         WHERE session_id = $1 
         ORDER BY captured_at ASC`,
        [sessionId]
      );
      res.json({ matches: result.rows.slice(1) });
    } catch (err) {
      res.status(500).json({ error: "Nem sikerült lekérni az előzményeket." });
    }
  });

  return router;
}

module.exports = createSessionTrackerRouter;