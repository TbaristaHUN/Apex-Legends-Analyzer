const express = require("express");
const defaultAxios = require("axios");

function createInfoRouter({ axios, apiKey } = {}) {
    const router = express.Router();
    const http = axios || defaultAxios;

    let newsCache = {
        data: null,
        expiresAt: 0
    };

    router.get("/latest-news", async (req, res) => {
        const now = Date.now();

        if (newsCache.data && now < newsCache.expiresAt) {
            return res.json(newsCache.data);
        }

        let lastError = "";

        try {
            const steamRes = await http.get(
                "https://api.steampowered.com/ISteamNews/GetNewsForApp/v2/",
                {
                    params: {
                        appid: 1172470,
                        count: 5,
                        maxlength: 180
                    },
                    headers: {
                        "User-Agent": "Mozilla/5.0 (ApexAnalyzer/1.0)"
                    },
                    timeout: 6000
                }
            );

            const items = steamRes.data?.appnews?.newsitems || [];
            const officialItem = items.find((i) => i.feed_type === 1) || items[0];

            if (officialItem && officialItem.title) {
                const payload = {
                    source: "live-steam-respawn",
                    title: officialItem.title,
                    link: officialItem.url,
                    date: new Date(officialItem.date * 1000).toISOString().split("T")[0],
                    recentArticles: items.slice(0, 3).map((item) => ({
                        title: item.title,
                        link: item.url
                    }))
                };

                newsCache = {
                    data: payload,
                    expiresAt: now + 15 * 60 * 1000
                };

                return res.json(payload);
            }
        } catch (steamErr) {
            lastError = `Steam: ${steamErr.message}`;
            console.warn(lastError);
        }

        try {
            const mozRes = await http.get(
                "https://api.apexlegendsstatus.com/news",
                {
                    params: { auth: apiKey || process.env.APEX_API_KEY, lang: "en-US" },
                    headers: {
                        "User-Agent": "Mozilla/5.0 (ApexAnalyzer/1.0)"
                    },
                    timeout: 6000
                }
            );

            if (Array.isArray(mozRes.data) && mozRes.data.length > 0) {
                const payload = {
                    source: "live-mozambique",
                    title: mozRes.data[0].title,
                    link: mozRes.data[0].link,
                    recentArticles: mozRes.data.slice(0, 3).map((item) => ({
                        title: item.title,
                        link: item.link
                    }))
                };

                newsCache = {
                    data: payload,
                    expiresAt: now + 15 * 60 * 1000
                };

                return res.json(payload);
            }
        } catch (mozErr) {
            lastError += ` | Moz: ${mozErr.message}`;
            console.warn(lastError);
        }

        if (newsCache.data) {
            return res.json(newsCache.data);
        }

        return res.json({
            source: "fallback",
            debugError: lastError,
            title: "Latest News and Patch Notes",
            link: "https://www.ea.com/games/apex-legends/news",
            recentArticles: []
        });
    });

    router.get("/algs-event", (req, res) => {
        const now = new Date();
        const year = now.getUTCFullYear();
        const month = now.getUTCMonth() + 1;

        let phase = `ALGS Year ${year - 2020} Pro League`;
        if (month === 1 || month === 2) phase = `ALGS Year ${year - 2020} Championship`;
        else if (month >= 5 && month <= 7) phase = `ALGS Split 1 Playoffs`;
        else if (month >= 8 && month <= 10) phase = `ALGS Split 2 Playoffs`;

        return res.json({
            eventName: phase,
            status: "LIVE SCHEDULE",
            date: "Official Split & Matches",
            link: "https://algs.ea.com/"
        });
    });

    return router;
}

module.exports = createInfoRouter;