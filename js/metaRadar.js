const META_API_BASE = (typeof API_BASE_URL !== "undefined" ? API_BASE_URL : "") + "/api";

let allWeaponsCache = [];
let cachedMetaRadarData = null;
let cachedSynergyData = null;

function trMeta(key, fallback) {
  return typeof window.t === "function" ? window.t(key) : fallback;
}

function getMetaLang() {
  return typeof window.getCurrentLang === "function" ? window.getCurrentLang() : "en";
}

document.addEventListener("DOMContentLoaded", async () => {
  await loadWeaponsIntoSelects();
  await loadMetaRadar();

  document.getElementById("analyze-synergy-btn")?.addEventListener("click", analyzeSynergy);
});

async function loadWeaponsIntoSelects() {
  try {
    const res = await fetch(`${META_API_BASE}/weapons`);
    const data = await res.json();
    allWeaponsCache = Array.isArray(data) ? data : data.weapons || [];

    const sel1 = document.getElementById("loadout-weapon-1");
    const sel2 = document.getElementById("loadout-weapon-2");

    const optionsHtml = allWeaponsCache
      .map((w) => `<option value="${w.id}">${w.name} (${w.class})</option>`)
      .join("");

    sel1.innerHTML = optionsHtml;
    sel2.innerHTML = optionsHtml;

    if (allWeaponsCache.length > 1) {
      sel2.selectedIndex = 1;
    }
    await analyzeSynergy();
  } catch (err) {
    console.error("Fegyverek betöltési hiba:", err);
  }
}

function renderSynergyResult(data) {
  if (!data) return;

  document.getElementById("synergy-output").style.display = "block";
  document.getElementById("synergy-score-val").textContent = `${data.synergyScore}%`;
  document.getElementById("synergy-verdict").textContent = translateVerdict(data.verdict);
  document.getElementById("synergy-avg-dps").textContent =
    `${trMeta("meta.avg_dps", "Avg Loadout DPS:")} ${data.combinedDps}`;

  ["close", "mid", "long"].forEach((range) => {
    const val = data.coverage[range];
    document.getElementById(`bar-${range}`).style.width = `${val}%`;
    document.getElementById(`val-${range}`).textContent = `${val}%`;
  });

  const insightsBox = document.getElementById("synergy-insights");
  insightsBox.innerHTML = data.insights
    .map(
      (i) =>
        `<div class="insight-item ${i.type === "good" ? "insight-good" : "insight-warn"}">${translateSynergyInsight(i.text)}</div>`
    )
    .join("");
}

async function analyzeSynergy() {
  const weapon1Id = document.getElementById("loadout-weapon-1")?.value;
  const weapon2Id = document.getElementById("loadout-weapon-2")?.value;
  if (!weapon1Id || !weapon2Id) return;

  try {
    const res = await fetch(`${META_API_BASE}/meta/synergy`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ weapon1Id, weapon2Id }),
    });
    const data = await res.json();
    if (!res.ok) return;

    cachedSynergyData = data;
    renderSynergyResult(cachedSynergyData);
  } catch (err) {
    console.error("Szinergia hiba:", err);
  }
}

function renderMetaRadarContent(data) {
  if (!data) return;

  const endsInLabel = trMeta("meta.ends_in", "Ends in:");
  const nextLabel = trMeta("meta.next_map", "Next:");
  const loadBtnLabel = trMeta("meta.load_builder", "Load into Builder");
  const pickLabel = trMeta("meta.pick_rate", "Pick:");

  const mapContainer = document.getElementById("live-map-container");
  if (data.mapRotation && mapContainer) {
    mapContainer.innerHTML = `
      <div class="map-box">
        <div style="font-size: 0.75rem; color: #ff6b00;">PUBS / BATTLE ROYALE</div>
        <strong style="color: #fff; font-size: 1.05rem;">${data.mapRotation.battleRoyale.current}</strong>
        <div style="font-size: 0.8rem; color: #94a3b8;">${endsInLabel} ${data.mapRotation.battleRoyale.remaining} • ${nextLabel} ${data.mapRotation.battleRoyale.next}</div>
      </div>
      <div class="map-box">
        <div style="font-size: 0.75rem; color: #ff6b00;">${trMeta("home.ranked_rot", "RANKED LEAGUES")}</div>
        <strong style="color: #fff; font-size: 1.05rem;">${data.mapRotation.ranked.current}</strong>
        <div style="font-size: 0.8rem; color: #94a3b8;">${endsInLabel} ${data.mapRotation.ranked.remaining} • ${nextLabel} ${data.mapRotation.ranked.next}</div>
      </div>
    `;
  }

  const loadoutsBox = document.getElementById("pro-loadouts-list");
  if (loadoutsBox && Array.isArray(data.proLoadouts)) {
    loadoutsBox.innerHTML = data.proLoadouts
      .map(
        (p) => `
        <div class="preset-card">
          <div class="preset-header">
            <strong style="color: #fff;">${p.primaryName} + ${p.secondaryName}</strong>
            <span class="meta-tag">${p.tag}</span>
          </div>
          <p style="font-size: 0.8rem; color: #cbd5e1; margin: 0 0 0.6rem;">${translatePresetText(p.description)}</p>
          <button class="supplybin-button" style="width: auto; margin: 0; padding: 0.35rem 0.8rem; font-size: 0.75rem;"
            onclick="applyPresetLoadout('${p.primaryName}', '${p.secondaryName}')">
            ${loadBtnLabel}
          </button>
        </div>
      `
      )
      .join("");
  }

  const compsBox = document.getElementById("pro-comps-list");
  if (compsBox && Array.isArray(data.proComps)) {
    compsBox.innerHTML = data.proComps
      .map(
        (c) => `
        <div class="comp-card">
          <div class="preset-header">
            <strong style="color: #fff;">${c.name}</strong>
            <span class="meta-tag">${pickLabel} ${c.pickRate}</span>
          </div>
          <div class="legend-pills">
            ${c.legends.map((l) => `<span class="legend-pill">${l}</span>`).join("")}
          </div>
          <p style="font-size: 0.8rem; color: #94a3b8; margin: 0;">${translatePresetText(c.playstyle)}</p>
        </div>
      `
      )
      .join("");
  }
}

async function loadMetaRadar() {
  try {
    const res = await fetch(`${META_API_BASE}/meta/radar`);
    const data = await res.json();
    cachedMetaRadarData = data;
    renderMetaRadarContent(cachedMetaRadarData);
  } catch (err) {
    console.error("Meta radar hiba:", err);
  }
}

function translateVerdict(verdict) {
  if (getMetaLang() !== "hu") return verdict;
  const map = {
    "ALGS META TIER": "ALGS META SZINT",
    "COMPETITIVE READY": "VERSENYRE KÉSZ",
    "SITUATIONAL LOADOUT": "SZITUÁCIÓS FELSZERELÉS",
    "SUB-OPTIMAL PAIRING": "NEM OPTIMÁLIS PÁROSÍTÁS"
  };
  return map[verdict] || verdict;
}

function translateSynergyInsight(text) {
  if (getMetaLang() !== "hu") return text;
  return text
    .replace("Strong role pairing:", "Erős szerepkör-párosítás:")
    .replace("ALGS Pro Standard: covers both mid-range pokes and close-quarters finishes.", "ALGS Pro Standard: lefedi a középtávú nyomást és a közelharci befejezést is.")
    .replace("Balanced versatility across multiple engagement ranges.", "Kiegyensúlyozott sokoldalúság több harci távolságon.")
    .replace("Overlapping weapon roles — consider pairing a close-range weapon with a mid/long-range option.", "Átfedő fegyver-szerepkörök — érdemes közelharci és közép/távolsági fegyvert párosítani.")
    .replace("High combined theoretical DPS output.", "Magas összesített elméleti DPS teljesítmény.")
    .replace("Same weapon class selected twice — limits tactical flexibility.", "Ugyanaz a fegyverkategória kétszer — korlátozza a taktikai rugalmasságot.");
}

function translatePresetText(text) {
  if (getMetaLang() !== "hu") return text;
  const map = {
    "Maximum mid-range burst pressure paired with instant close-range burst finish.":
      "Maximális középtávú sorozatnyomás azonnali közelharci befejező erővel párosítva.",
    "Split ammo economy (Heavy + Energy) with reliable beam control across all rings.":
      "Megosztott lőszer-gazdaság (Heavy + Energy) megbízható pontossággal minden zónában.",
    "Highest close-range TTK paired with low-ammo-footprint shotgun utility.":
      "Legmagasabb közelharci TTK alacsony lőszerigényű sörétes kiegészítéssel.",
    "Early ring priority with smoke and wall fortification for endgame holds.":
      "Korai zónaprioritás füst- és falvédelemmel a végjáték pozíciók tartásához.",
    "Fast rotations with EMP and cluster pressure against isolated squads.":
      "Gyors rotációk EMP-vel és gránátnyomással elszigetelt csapatok ellen.",
    "High-ground vertical control and rapid macro repositioning.":
      "Magaslati vertikális kontroll és gyors makró újrapozicionálás."
  };
  return map[text] || text;
}

window.applyPresetLoadout = function (name1, name2) {
  const w1 = allWeaponsCache.find((w) => w.name.toLowerCase().includes(name1.toLowerCase()));
  const w2 = allWeaponsCache.find((w) => w.name.toLowerCase().includes(name2.toLowerCase()));

  if (w1) document.getElementById("loadout-weapon-1").value = w1.id;
  if (w2) document.getElementById("loadout-weapon-2").value = w2.id;
  analyzeSynergy();
};

window.addEventListener("languageChanged", () => {
  if (cachedMetaRadarData) renderMetaRadarContent(cachedMetaRadarData);
  if (cachedSynergyData) renderSynergyResult(cachedSynergyData);
});