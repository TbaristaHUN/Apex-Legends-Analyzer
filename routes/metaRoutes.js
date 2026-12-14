const express = require("express");

const CLASS_PROFILES = {
  "Assault Rifle": { close: 65, mid: 95, long: 60, role: "Mid-Range Anchor" },
  "Submachine Gun": { close: 98, mid: 45, long: 15, role: "Close-Range Entry" },
  "Light Machine Gun": { close: 60, mid: 90, long: 65, role: "Suppressive Fire" },
  "Marksman": { close: 30, mid: 85, long: 92, role: "Poke / Entry Damage" },
  "Sniper": { close: 15, mid: 55, long: 100, role: "Long-Range Pick" },
  "Shotgun": { close: 100, mid: 20, long: 5, role: "Bubble / CQC Finisher" },
  "Pistol": { close: 85, mid: 45, long: 15, role: "Fast Swap / Mobility" },
};

function getWeaponProfile(weaponClass) {
  const cls = String(weaponClass || "").toLowerCase();
  if (cls.includes("assault") || cls === "ar") return CLASS_PROFILES["Assault Rifle"];
  if (cls.includes("submachine") || cls === "smg") return CLASS_PROFILES["Submachine Gun"];
  if (cls.includes("light machine") || cls === "lmg") return CLASS_PROFILES["Light Machine Gun"];
  if (cls.includes("marksman")) return CLASS_PROFILES["Marksman"];
  if (cls.includes("sniper")) return CLASS_PROFILES["Sniper"];
  if (cls.includes("shotgun")) return CLASS_PROFILES["Shotgun"];
  if (cls.includes("pistol")) return CLASS_PROFILES["Pistol"];
  return { close: 60, mid: 60, long: 40, role: "Flex Weapon" };
}

function createMetaRouter({ pool, axios, apiKey, calculateMetaScore }) {
  const router = express.Router();

  router.post("/meta/synergy", async (req, res) => {
    try {
      const { weapon1Id, weapon2Id } = req.body;
      if (!weapon1Id || !weapon2Id) {
        return res.status(400).json({ error: "Select two weapons first." });
      }

      const result = await pool.query(
        `SELECT * FROM weapons WHERE id IN ($1, $2)`,
        [weapon1Id, weapon2Id]
      );

      const w1 = result.rows.find((w) => String(w.id) === String(weapon1Id));
      const w2 = result.rows.find((w) => String(w.id) === String(weapon2Id));

      if (!w1 || !w2) {
        return res.status(404).json({ error: "Selected weapon not found." });
      }

      let rawScore1 = 75;
      let rawScore2 = 75;
      try {
        if (typeof calculateMetaScore === "function") {
          const m1 = calculateMetaScore(w1);
          const m2 = calculateMetaScore(w2);
          rawScore1 = Number(m1?.score ?? m1?.metaScore ?? 75);
          rawScore2 = Number(m2?.score ?? m2?.metaScore ?? 75);
        }
      } catch (metaErr) {
        console.warn("Meta score fallback:", metaErr.message);
      }

      // Ha a metaScore 0-10 skálán érkezik, felszorozzuk 100-as skálára
      const baseScore1 = rawScore1 <= 10 ? rawScore1 * 10 : rawScore1;
      const baseScore2 = rawScore2 <= 10 ? rawScore2 * 10 : rawScore2;

      const dps1 = Math.round(((Number(w1.damage?.body) || 0) * (Number(w1.rpm) || 0)) / 60);
      const dps2 = Math.round(((Number(w2.damage?.body) || 0) * (Number(w2.rpm) || 0)) / 60);

      const p1 = getWeaponProfile(w1.class);
      const p2 = getWeaponProfile(w2.class);

      const coverage = {
        close: Math.max(p1.close, p2.close),
        mid: Math.max(p1.mid, p2.mid),
        long: Math.max(p1.long, p2.long),
      };

      let score = Math.round((baseScore1 + baseScore2) / 2);
      const insights = [];

      if (String(w1.id) === String(w2.id)) {
        score -= 25;
        insights.push({ type: "warn", text: "Duplicate weapon: competes for identical ammo and attachments." });
      } else if (w1.class === w2.class) {
        score -= 15;
        insights.push({ type: "warn", text: `Same weapon class (${w1.class}): narrower range versatility and shared ammo pool.` });
      } else {
        score += 10;
        insights.push({ type: "good", text: `Strong role pairing: ${p1.role} + ${p2.role}.` });
      }

      if (coverage.close >= 85 && coverage.mid >= 80) {
        score += 8;
        insights.push({ type: "good", text: "ALGS Pro Standard: covers both mid-range pokes and close-quarters finishes." });
      }
      if (coverage.close < 70) {
        score -= 12;
        insights.push({ type: "warn", text: "Close-range blindspot: vulnerable during final ring bubble fights." });
      }
      if (coverage.mid < 65 && coverage.long < 65) {
        score -= 10;
        insights.push({ type: "warn", text: "Low ranged pressure: harder to farm EVO shields during rotations." });
      }

      score = Math.max(15, Math.min(99, score));

      let verdict = "BALANCED LOADOUT";
      if (score >= 85) verdict = "S-TIER ALGS META";
      else if (score >= 70) verdict = "COMPETITIVE READY";
      else if (score < 55) verdict = "HIGH RISK / NICHE";

      res.json({
        synergyScore: score,
        verdict,
        combinedDps: Math.round((dps1 + dps2) / 2),
        coverage,
        insights,
        weapons: [
          { ...w1, dps: dps1, metaScore: baseScore1, role: p1.role },
          { ...w2, dps: dps2, metaScore: baseScore2, role: p2.role },
        ],
      });
    } catch (err) {
      console.error("Synergy calc error:", err);
      res.status(500).json({ error: "Synergy calculation error.", details: err.message });
    }
  });

  // 2. Élő Map Rotáció & ALGS Pro Meta Radar adatok
  router.get("/meta/radar", async (req, res) => {
    let mapRotation = null;
    try {
      const { data } = await axios.get("https://api.mozambiquehe.re/maprotation", {
        params: { auth: apiKey, version: 2 },
      });
      mapRotation = {
        battleRoyale: {
          current: data.battle_royale?.current?.map || "Unknown",
          remaining: data.battle_royale?.current?.remainingTimer || "--:--",
          next: data.battle_royale?.next?.map || "Unknown",
        },
        ranked: {
          current: data.ranked?.current?.map || "Unknown",
          remaining: data.ranked?.current?.remainingTimer || "--:--",
          next: data.ranked?.next?.map || "Unknown",
        },
      };
    } catch (err) {
      console.warn("Map rotation fallback:", err.message);
    }

    const proLoadouts = [
      {
        title: "Entry Fragger Meta",
        primaryName: "Nemesis",
        secondaryName: "Peacekeeper",
        tag: "ALGS #1 PICK",
        description: "Maximum mid-range burst pressure paired with instant close-range burst finish.",
      },
      {
        title: "Controller / Anchor",
        primaryName: "Hemlok",
        secondaryName: "Volt",
        tag: "HIGH CONSISTENCY",
        description: "Split ammo economy (Heavy + Energy) with reliable beam control across all rings.",
      },
      {
        title: "Aggressive Edge",
        primaryName: "Havoc",
        secondaryName: "Mastiff",
        tag: "CLOSE DOMINANCE",
        description: "Highest close-range TTK paired with low-ammo-footprint shotgun utility.",
      },
    ];

    const proComps = [
      {
        name: "Zone Control Meta",
        pickRate: "38.4%",
        legends: ["Bangalore", "Catalyst", "Newcastle"],
        playstyle: "Early ring priority with smoke and wall fortification for endgame holds.",
      },
      {
        name: "Aggressive Edge Dive",
        pickRate: "31.2%",
        legends: ["Pathfinder", "Fuse", "Crypto"],
        playstyle: "Fast rotations with EMP and cluster pressure against isolated squads.",
      },
      {
        name: "Hybrid Flex",
        pickRate: "19.5%",
        legends: ["Horizon", "Wattson", "Valkyrie"],
        playstyle: "High-ground vertical control and rapid macro repositioning.",
      },
    ];

    res.json({ mapRotation, proLoadouts, proComps });
  });

  return router;
}

module.exports = createMetaRouter;