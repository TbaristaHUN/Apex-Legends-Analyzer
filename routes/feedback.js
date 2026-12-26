const express = require("express");

function createFeedbackRouter({ pool }) {
  const router = express.Router();

  pool
    .query(
      `CREATE TABLE IF NOT EXISTS user_feedback (
        id SERIAL PRIMARY KEY,
        category VARCHAR(40) NOT NULL DEFAULT 'general',
        rating INT CHECK (rating >= 1 AND rating <= 5),
        player_name VARCHAR(80),
        message TEXT NOT NULL,
        page_url TEXT,
        user_agent TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );`
    )
    .catch((err) => console.error("Feedback table init error:", err.message));

  router.post("/feedback", async (req, res) => {
    try {
      const { category, rating, playerName, message, pageUrl } = req.body || {};

      if (!message || String(message).trim().length < 3) {
        return res.status(400).json({ error: "Írj legalább pár karaktert a visszajelzéshez!" });
      }

      const cleanCategory = ["bug", "feature", "design", "general"].includes(category)
        ? category
        : "general";
      const cleanRating = Number(rating);
      const validRating =
        Number.isInteger(cleanRating) && cleanRating >= 1 && cleanRating <= 5
          ? cleanRating
          : null;

      const result = await pool.query(
        `INSERT INTO user_feedback (category, rating, player_name, message, page_url, user_agent)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id, created_at`,
        [
          cleanCategory,
          validRating,
          playerName ? String(playerName).trim().slice(0, 80) : null,
          String(message).trim().slice(0, 2000),
          pageUrl ? String(pageUrl).slice(0, 300) : null,
          req.headers["user-agent"] || null,
        ]
      );

      if (process.env.DISCORD_WEBHOOK_URL) {
        const stars = validRating
          ? "★".repeat(validRating) + "☆".repeat(5 - validRating)
          : "Nincs értékelés";
        const colorMap = {
          bug: 0xef4444,
          feature: 0x3b82f6,
          design: 0xa855f7,
          general: 0xff6b00,
        };

        fetch(process.env.DISCORD_WEBHOOK_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            embeds: [
              {
                title: `Új visszajelzés (${cleanCategory.toUpperCase()})`,
                description: String(message).trim().slice(0, 2000),
                color: colorMap[cleanCategory] || 0xff6b00,
                fields: [
                  { name: "Értékelés", value: stars, inline: true },
                  {
                    name: "Játékos",
                    value: playerName ? String(playerName).trim().slice(0, 80) : "Névtelen",
                    inline: true,
                  },
                  {
                    name: "Oldal",
                    value: pageUrl ? String(pageUrl).slice(0, 300) : "Ismeretlen",
                    inline: false,
                  },
                ],
                timestamp: new Date().toISOString(),
              },
            ],
          }),
        }).catch((err) => console.error("Discord webhook error:", err.message));
      }

      res.status(201).json({
        ok: true,
        id: result.rows[0].id,
        message: "Köszi a visszajelzést!",
      });
    } catch (err) {
      console.error("Feedback save error:", err.message);
      res.status(500).json({ error: "Nem sikerült elmenteni a visszajelzést." });
    }
  });

  router.get("/feedback", async (req, res) => {
    try {
      const adminKey = process.env.FEEDBACK_ADMIN_KEY;
      if (!adminKey || req.query.key !== adminKey) {
        return res.status(403).json({ error: "Érvénytelen hozzáférési kulcs." });
      }

      const result = await pool.query(
        `SELECT id, category, rating, player_name, message, page_url, created_at
         FROM user_feedback
         ORDER BY created_at DESC
         LIMIT 200`
      );

      res.json({
        count: result.rows.length,
        feedback: result.rows,
      });
    } catch (err) {
      console.error("Feedback list error:", err.message);
      res.status(500).json({ error: "Nem sikerült lekérni a visszajelzéseket." });
    }
  });

  return router;
}

module.exports = createFeedbackRouter;
