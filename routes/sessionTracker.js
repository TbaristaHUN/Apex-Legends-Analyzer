const express = require("express");

const APEX_API_BASE = "https://api.apexlegendsstatus.com";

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

function normalizeMatch(match) {
  const gameData = Array.isArray(match.gameData) ? match.gameData : [];

  const getStat = (matchFn) => {
    const found = gameData.find(matchFn);
    return found ? Number(found.value || 0) : 0;
  };

  const rawKills = getStat((d) => {
    const k = String(d.key || "").toLowerCase();
    const n = String(d.name || "").toLowerCase();
    return (k.includes("kills") || n.includes("br kills")) && !n.includes("season");
  });

  const rawDamage = getStat((d) => {
    const k = String(d.key || "").toLowerCase();
    const n = String(d.name || "").toLowerCase();
    return k.includes("damage") || n.includes("br damage");
  });

  const rawHeadshots = getStat((d) => {
    const k = String(d.key || "").toLowerCase();
    const n = String(d.name || "").toLowerCase();
    return k.includes("headshot") || n.includes("headshot");
  });

  const cleanDamage = rawDamage >= 0 && rawDamage <= 15000 ? rawDamage : 0;
  const cleanKills = rawKills >= 0 && rawKills <= 60 ? rawKills : 0;
  const cleanHeadshots = rawHeadshots >= 0 && rawHeadshots <= 200 ? rawHeadshots : 0;
  const cleanLengthSecs = Math.max(0, Number(match.gameLengthSecs || 0));

  const mapRaw = String(match.map || "UNKNOWN");
  const cleanMap = mapRaw
    .replace(/_rotation$/i, "")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());

  return {
    uid: String(match.uid || ""),
    name: match.name || "Unknown",
    legend: match.legendPlayed || "Unknown",
    mode: match.gameMode || "BATTLE_ROYALE",
    map: mapRaw === "UNKNOWN" ? "Unknown Map" : cleanMap,
    lengthSecs: cleanLengthSecs,
    startedAt: match.gameStartTimestamp
      ? new Date(Number(match.gameStartTimestamp) * 1000).toISOString()
      : null,
    endedAt: match.gameEndTimestamp
      ? new Date(Number(match.gameEndTimestamp) * 1000).toISOString()
      : null,
    kills: cleanKills,
    damage: cleanDamage,
    damageGlitched: rawDamage !== cleanDamage,
    headshots: cleanHeadshots,
    rpChange: Number(match.BRScoreChange || 0),
    rpScore: Number(match.BRScore || 0),
    rankImg: match.BRRankImg || null,
    isPartyFull: Boolean(match.isPartyFull),
  };
}

function createSessionTrackerRouter({ pool, axios, apiKey }) {
  const router = express.Router();

  router.get("/session/matches/:uid", async (req, res) => {
    try {
      const { uid } = req.params;
      if (!uid) {
        return res.status(400).json({ error: "Hiányzó player UID." });
      }

      const { data: rawMatches } = await axios.get(`${APEX_API_BASE}/games`, {
        params: { auth: apiKey, uid },
      });

      const list = Array.isArray(rawMatches) ? rawMatches : [];
      const matches = list.map(normalizeMatch);

      res.json({
        uid,
        count: matches.length,
        matches,
      });
    } catch (err) {
      console.error("Match history error:", err.message);
      res.status(500).json({
        error: "Nem sikerült lekérni a meccselőzményeket.",
        details: err.message,
      });
    }
  });

  router.get("/session/weekly-wrapped/:uid", async (req, res) => {
    try {
      const { uid } = req.params;
      if (!uid) {
        return res.status(400).json({ error: "Hiányzó player UID." });
      }

      const { data: rawMatches } = await axios.get(`${APEX_API_BASE}/games`, {
        params: { auth: apiKey, uid },
      });

      const list = Array.isArray(rawMatches) ? rawMatches : [];
      const allMatches = list.map(normalizeMatch);

      const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
      const weeklyMatches = allMatches.filter((m) => {
        if (!m.startedAt) return false;
        return new Date(m.startedAt).getTime() >= sevenDaysAgo;
      });

      if (weeklyMatches.length === 0) {
        return res.json({
          uid,
          hasData: false,
          message: "Nincs meccsadat az elmúlt 7 napból.",
          matchesAnalyzed: 0,
        });
      }

      let totalKills = 0;
      let totalDamage = 0;
      let totalRpChange = 0;
      let totalTimeSecs = 0;
      let validDamageMatches = 0;

      const legendCounts = {};
      const mapCounts = {};
      let bestMatch = weeklyMatches[0];

      for (const m of weeklyMatches) {
        totalKills += m.kills;
        totalRpChange += m.rpChange;
        totalTimeSecs += m.lengthSecs;

        if (!m.damageGlitched && m.damage > 0) {
          totalDamage += m.damage;
          validDamageMatches++;
        }

        legendCounts[m.legend] = (legendCounts[m.legend] || 0) + 1;
        if (m.map && m.map !== "Unknown Map") {
          mapCounts[m.map] = (mapCounts[m.map] || 0) + 1;
        }

        if (m.rpChange > bestMatch.rpChange) {
          bestMatch = m;
        }
      }

      const topLegend =
        Object.entries(legendCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || "Unknown";
      const topMap =
        Object.entries(mapCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || "Unknown Map";

      res.json({
        uid,
        playerName: weeklyMatches[0].name,
        hasData: true,
        periodDays: 7,
        matchesAnalyzed: weeklyMatches.length,
        totals: {
          kills: totalKills,
          damage: totalDamage,
          avgDamage: validDamageMatches > 0 ? Math.round(totalDamage / validDamageMatches) : 0,
          rpChange: totalRpChange,
          playTimeMinutes: Math.round(totalTimeSecs / 60),
        },
        topLegend,
        topMap,
        bestMatch,
        currentRankImg: weeklyMatches[0].rankImg,
      });
    } catch (err) {
      console.error("Weekly wrapped error:", err.message);
      res.status(500).json({
        error: "Nem sikerült legenerálni a Weekly Wrapped összegzést.",
        details: err.message,
      });
    }
  });

  router.post("/session/start", async (req, res) => {
    try {
      const { player, platform } = req.body;
      if (!player || !platform) {
        return res.status(400).json({ error: "Hiányzó player vagy platform." });
      }

      const { data: apiData } = await axios.get(`${APEX_API_BASE}/bridge`, {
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

      const { data: rawMatches } = await axios.get(`${APEX_API_BASE}/games`, {
        params: { auth: apiKey, uid: session.player_uid },
      });

      const list = Array.isArray(rawMatches) ? rawMatches : [];
      const matches = list.map(normalizeMatch);

      if (matches.length === 0) {
        return res.json({ updated: false, session, message: "Még nincs elérhető meccsadat." });
      }

      const latest = matches[0];

      const lastSnapRes = await pool.query(
        `SELECT * FROM session_snapshots 
         WHERE session_id = $1 
         ORDER BY captured_at DESC 
         LIMIT 1`,
        [sessionId]
      );
      const lastSnap = lastSnapRes.rows[0];

      const lastRaw = lastSnap?.raw_legend_stats;
      const lastStartedAt =
        typeof lastRaw === "string"
          ? JSON.parse(lastRaw)?.startedAt
          : lastRaw?.startedAt;

      if (
        lastSnap &&
        ((latest.startedAt && latest.startedAt === lastStartedAt) ||
          (latest.rpScore === lastSnap.current_rp &&
            latest.damage === lastSnap.delta_damage &&
            latest.kills === lastSnap.delta_kills))
      ) {
        return res.json({ updated: false, session, message: "Még nincs új meccs adat." });
      }

      const deltaKills = latest.kills;
      const deltaDamage = latest.damage;
      const deltaRp = latest.rpChange;

      const newSnapRes = await pool.query(
        `INSERT INTO session_snapshots 
         (session_id, active_legend, current_rp, cumulative_kills, cumulative_damage, delta_kills, delta_damage, delta_rp, raw_legend_stats) 
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) 
         RETURNING *`,
        [
          sessionId,
          latest.legend,
          latest.rpScore,
          (lastSnap?.cumulative_kills || 0) + deltaKills,
          (lastSnap?.cumulative_damage || 0) + deltaDamage,
          deltaKills,
          deltaDamage,
          deltaRp,
          JSON.stringify(latest),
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
