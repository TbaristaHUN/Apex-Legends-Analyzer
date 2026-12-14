const GITHUB_OWNER = "TbaristaHUN";
const GITHUB_REPO = "Apex-Legends-Analyzer";
const GITHUB_COMMITS_URL = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/commits?per_page=4`;

document.addEventListener("DOMContentLoaded", () => {
  loadSystemUpdates();
});

window.switchUpdateTab = function (tab) {
  const updatesEl = document.getElementById("completed-updates-list");
  const roadmapEl = document.getElementById("planned-updates-list");
  const btnUpdates = document.getElementById("tab-btn-updates");
  const btnRoadmap = document.getElementById("tab-btn-roadmap");

  if (!updatesEl || !roadmapEl) return;

  if (tab === "updates") {
    updatesEl.style.display = "block";
    roadmapEl.style.display = "none";
    btnUpdates.classList.add("active");
    btnRoadmap.classList.remove("active");
  } else {
    updatesEl.style.display = "none";
    roadmapEl.style.display = "block";
    btnUpdates.classList.remove("active");
    btnRoadmap.classList.add("active");
  }
};

async function loadSystemUpdates() {
  const completedContainer = document.getElementById("completed-updates-list");
  const plannedContainer = document.getElementById("planned-updates-list");
  if (!completedContainer || !plannedContainer) return;

  const [commitsResult, roadmapResult] = await Promise.allSettled([
    fetch(GITHUB_COMMITS_URL).then((res) => {
      if (!res.ok) throw new Error("GitHub API unavailable");
      return res.json();
    }),
    fetch("data/roadmap.json").then((res) => res.json()),
  ]);

  if (commitsResult.status === "fulfilled" && Array.isArray(commitsResult.value)) {
    const cleanCommits = commitsResult.value
      .filter((item) => !item.commit.message.startsWith("Merge"))
      .slice(0, 3);

    completedContainer.innerHTML = cleanCommits
      .map((item) => {
        const title = item.commit.message.split("\n")[0];
        const date = new Date(item.commit.author.date).toLocaleDateString("en-CA");
        return `
          <div class="compact-update-row">
            <div style="color: #2ecc71; font-size: 0.68rem; font-weight: 700;">✓ ${date}</div>
            <div style="color: #f1f5f9;">${escapeHtml(title)}</div>
          </div>
        `;
      })
      .join("");
  } else {
    completedContainer.innerHTML = `
      <div class="compact-update-row">
        <div style="color: #2ecc71; font-size: 0.68rem; font-weight: 700;">✓ LATEST</div>
        <div style="color: #f1f5f9;">Live Session Tracker &amp; ALGS Pro Meta Radar deployed</div>
      </div>
    `;
  }

  if (roadmapResult.status === "fulfilled" && Array.isArray(roadmapResult.value)) {
    plannedContainer.innerHTML = roadmapResult.value
      .slice(0, 3)
      .map(
        (plan) => `
        <div class="compact-update-row">
          <div style="color: #facc15; font-size: 0.68rem; font-weight: 700;">${escapeHtml(plan.version)} • ${escapeHtml(plan.status.toUpperCase())}</div>
          <div style="color: #f1f5f9;">${escapeHtml(plan.title)}</div>
        </div>
      `
      )
      .join("");
  }
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}