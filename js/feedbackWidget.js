(function () {
  const rawBase =
    typeof API_BASE_URL !== "undefined"
      ? API_BASE_URL
      : window.ApexAnalyzer?.baseUrl ||
        (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1"
          ? "http://localhost:3000"
          : "https://apex-legends-analyzer-1.onrender.com");

  const FEEDBACK_API_BASE =
    String(rawBase).replace(/\/api\/?$/, "").replace(/\/$/, "") + "/api/feedback";

  const FEEDBACK_API_BASE =
    String(rawBase).replace(/\/api\/?$/, "").replace(/\/$/, "") + "/api/feedback";

  function initFeedbackWidget() {
    if (document.getElementById("fb-fab-btn")) return;

    const fab = document.createElement("button");
    fab.id = "fb-fab-btn";
    fab.type = "button";
    fab.innerHTML = "💬 FEEDBACK";
    fab.style.cssText = `
      position: fixed;
      bottom: 20px;
      right: 20px;
      z-index: 9990;
      padding: 10px 16px;
      border-radius: 999px;
      border: 1px solid #ff6b00;
      background: linear-gradient(135deg, #111827, #1f2937);
      color: #ffbc0d;
      font-family: 'Orbitron', sans-serif;
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.6px;
      cursor: pointer;
      box-shadow: 0 4px 18px rgba(255, 107, 0, 0.35);
      transition: transform 0.15s ease, box-shadow 0.15s ease;
    `;
    fab.onmouseenter = () => {
      fab.style.transform = "translateY(-2px)";
      fab.style.boxShadow = "0 6px 24px rgba(255, 107, 0, 0.55)";
    };
    fab.onmouseleave = () => {
      fab.style.transform = "translateY(0)";
      fab.style.boxShadow = "0 4px 18px rgba(255, 107, 0, 0.35)";
    };

    // 2. Modális háttér + űrlap
    const overlay = document.createElement("div");
    overlay.id = "fb-modal-overlay";
    overlay.style.cssText = `
      display: none;
      position: fixed;
      inset: 0;
      z-index: 9995;
      background: rgba(0, 0, 0, 0.72);
      backdrop-filter: blur(4px);
      align-items: center;
      justify-content: center;
      padding: 16px;
    `;

    let selectedRating = 5;

    overlay.innerHTML = `
      <div id="fb-modal-card" style="
        width: 100%;
        max-width: 420px;
        background: #0f172a;
        border: 1px solid rgba(255, 107, 0, 0.5);
        border-radius: 10px;
        padding: 20px;
        color: #f8fafc;
        box-shadow: 0 12px 40px rgba(0, 0, 0, 0.65);
        font-family: sans-serif;
      ">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
          <div>
            <div style="font-family:'Orbitron', sans-serif; color:#ffbc0d; font-size:0.95rem; font-weight:700;">
              PRE-RELEASE FEEDBACK
            </div>
            <div style="font-size:0.74rem; color:#94a3b8; margin-top:2px;">
              Írd meg, mi tetszik, vagy ha találtál egy bugot!
            </div>
          </div>
          <button id="fb-close-btn" type="button" style="
            background: transparent; border: none; color: #94a3b8; font-size: 1.3rem; cursor: pointer;
          ">✕</button>
        </div>

        <label style="display:block; font-size:0.72rem; color:#cbd5e1; margin-bottom:4px; font-weight:600;">
          Értékelés
        </label>
        <div id="fb-stars" style="display:flex; gap:6px; margin-bottom:12px;">
          ${[1, 2, 3, 4, 5]
            .map(
              (n) => `<button type="button" data-star="${n}" style="
                font-size: 1.2rem; background: transparent; border: none; cursor: pointer;
                color: #ffbc0d; padding: 2px;
              ">★</button>`
            )
            .join("")}
        </div>

        <label style="display:block; font-size:0.72rem; color:#cbd5e1; margin-bottom:4px; font-weight:600;">
          Kategória
        </label>
        <select id="fb-category" style="
          width: 100%; padding: 8px 10px; margin-bottom: 10px; border-radius: 6px;
          border: 1px solid rgba(255,255,255,0.18); background: #1e293b; color: #f8fafc; font-size: 0.85rem;
        ">
          <option value="general">Általános vélemény</option>
          <option value="bug">🐛 Hiba / Bug jelentés</option>
          <option value="feature">💡 Ötlet / Új funkció</option>
          <option value="design">🎨 Kinézet / Használhatóság</option>
        </select>

        <label style="display:block; font-size:0.72rem; color:#cbd5e1; margin-bottom:4px; font-weight:600;">
          Neved / In-game neved (opcionális)
        </label>
        <input id="fb-name" type="text" placeholder="pl. TBaristaHUN" style="
          width: 100%; box-sizing: border-box; padding: 8px 10px; margin-bottom: 10px; border-radius: 6px;
          border: 1px solid rgba(255,255,255,0.18); background: #1e293b; color: #f8fafc; font-size: 0.85rem;
        "/>

        <label style="display:block; font-size:0.72rem; color:#cbd5e1; margin-bottom:4px; font-weight:600;">
          Üzenet *
        </label>
        <textarea id="fb-message" rows="4" placeholder="Mit tapasztaltál tesztelés közben?" style="
          width: 100%; box-sizing: border-box; padding: 8px 10px; margin-bottom: 12px; border-radius: 6px;
          border: 1px solid rgba(255,255,255,0.18); background: #1e293b; color: #f8fafc; font-size: 0.85rem; resize: vertical;
        "></textarea>

        <div id="fb-status" style="font-size:0.78rem; margin-bottom:10px; display:none;"></div>

        <button id="fb-submit-btn" type="button" style="
          width: 100%; padding: 10px; border-radius: 6px; border: none;
          background: #ff6b00; color: #0f172a; font-family: 'Orbitron', sans-serif;
          font-weight: 800; font-size: 0.8rem; cursor: pointer; letter-spacing: 0.6px;
        ">
          VISSZAJELZÉS KÜLDÉSE
        </button>
      </div>
    `;

    document.body.appendChild(fab);
    document.body.appendChild(overlay);

    const closeBtn = overlay.querySelector("#fb-close-btn");
    const starBtns = overlay.querySelectorAll("#fb-stars button");
    const submitBtn = overlay.querySelector("#fb-submit-btn");
    const statusEl = overlay.querySelector("#fb-status");

    const updateStars = (val) => {
      selectedRating = val;
      starBtns.forEach((btn) => {
        const starVal = Number(btn.dataset.star);
        btn.style.color = starVal <= val ? "#ffbc0d" : "#475569";
      });
    };
    updateStars(5);

    starBtns.forEach((btn) => {
      btn.addEventListener("click", () => updateStars(Number(btn.dataset.star)));
    });

    fab.addEventListener("click", () => {
      overlay.style.display = "flex";
      statusEl.style.display = "none";
      const lastPlayer = localStorage.getItem("lastTrackedPlayer");
      const nameInput = overlay.querySelector("#fb-name");
      if (lastPlayer && !nameInput.value) nameInput.value = lastPlayer;
    });

    closeBtn.addEventListener("click", () => {
      overlay.style.display = "none";
    });

    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) overlay.style.display = "none";
    });

    submitBtn.addEventListener("click", async () => {
      const category = overlay.querySelector("#fb-category").value;
      const playerName = overlay.querySelector("#fb-name").value.trim();
      const message = overlay.querySelector("#fb-message").value.trim();

      if (message.length < 3) {
        statusEl.textContent = "Írj legalább pár karaktert!";
        statusEl.style.color = "#ef4444";
        statusEl.style.display = "block";
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = "KÜLDÉS...";

      try {
        const res = await fetch(FEEDBACK_API_BASE, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            category,
            rating: selectedRating,
            playerName,
            message,
            pageUrl: window.location.href,
          }),
        });
        const data = await res.json();

        if (!res.ok) throw new Error(data.error || "Hiba a küldéskor.");

        statusEl.textContent = "✅ Köszi! A visszajelzésedet elmentettük.";
        statusEl.style.color = "#2ecc71";
        statusEl.style.display = "block";
        overlay.querySelector("#fb-message").value = "";

        setTimeout(() => {
          overlay.style.display = "none";
        }, 1600);
      } catch (err) {
        statusEl.textContent = `Hiba: ${err.message}`;
        statusEl.style.color = "#ef4444";
        statusEl.style.display = "block";
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = "VISSZAJELZÉS KÜLDÉSE";
      }
    });
  }

  document.addEventListener("DOMContentLoaded", initFeedbackWidget);
})();
