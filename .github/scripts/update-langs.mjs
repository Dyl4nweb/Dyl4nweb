import fs from "node:fs";

const USERNAME = process.env.GITHUB_USERNAME || "Dyl4nweb";
const TOKEN = process.env.GITHUB_TOKEN;

const headers = {
  Accept: "application/vnd.github+json",
  "User-Agent": "dyl4nweb-top-langs",
  ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {}),
};

const LANG_COLORS = {
  TypeScript: "#3178c6",
  JavaScript: "#f1e05a",
  CSS: "#a78bfa",
  HTML: "#e34c26",
  Python: "#3572a5",
  Rust: "#dea584",
  Java: "#b07219",
  "C#": "#178600",
  PHP: "#4f5d95",
  Shell: "#89e051",
  Go: "#00add8",
  SCSS: "#c6538c",
  Vue: "#41b883",
  Svelte: "#ff3e00",
  Kotlin: "#a97bff",
  Swift: "#f05138",
  Dart: "#00b4ab",
  Other: "#71717a",
};

const FALLBACK = ["#c8f560", "#ff6b9d", "#c4b5fd", "#60a5fa", "#3ecf8e"];

const colorFor = (name, i) => LANG_COLORS[name] || FALLBACK[i % FALLBACK.length];
const escapeXml = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");

async function fetchJson(url, allowFail = false) {
  const res = await fetch(url, { headers });
  if (!res.ok) {
    if (allowFail) return null;
    throw new Error(`GitHub API ${res.status} for ${url}`);
  }
  return res.json();
}

async function getAllRepos() {
  const repos = [];
  for (let page = 1; ; page++) {
    const batch = await fetchJson(
      `https://api.github.com/users/${USERNAME}/repos?per_page=100&type=owner&page=${page}`
    );
    if (!batch.length) break;
    repos.push(...batch);
    if (batch.length < 100) break;
  }
  return repos.filter(
    (r) => !r.fork && r.name.toLowerCase() !== USERNAME.toLowerCase()
  );
}

async function main() {
  const repos = await getAllRepos();
  const totals = {};

  for (const repo of repos) {
    const langs = await fetchJson(repo.languages_url, true);
    if (!langs) continue;
    for (const [lang, bytes] of Object.entries(langs)) {
      totals[lang] = (totals[lang] || 0) + bytes;
    }
  }

  const sorted = Object.entries(totals).sort((a, b) => b[1] - a[1]);
  if (!sorted.length) {
    console.log("No language data found.");
    return;
  }

  const grandTotal = sorted.reduce((sum, [, b]) => sum + b, 0);
  const top4 = sorted.slice(0, 4);
  const otherBytes = sorted.slice(4).reduce((sum, [, b]) => sum + b, 0);

  const display =
    otherBytes / grandTotal >= 0.01
      ? [...top4, ["Other", otherBytes]]
      : sorted.slice(0, 5).filter(([, b]) => b / grandTotal >= 0.005);

  if (!display.length) display.push(sorted[0]);
  const shownTotal = display.reduce((sum, [, b]) => sum + b, 0);

  // Largest-remainder rounding so percentages add up to 100%
  const items = display.map(([name, bytes]) => {
    const exact = (bytes / shownTotal) * 100;
    return { name, bytes, pct: Math.floor(exact), rem: exact - Math.floor(exact) };
  });
  let remPts = 100 - items.reduce((s, x) => s + x.pct, 0);
  for (const x of [...items].sort((a, b) => b.rem - a.rem)) {
    if (remPts <= 0) break;
    x.pct += 1;
    remPts -= 1;
  }

  const BAR_X = 32;
  const BAR_Y = 74;
  const BAR_W = 796;
  const BAR_H = 26;

  let curX = BAR_X;
  const barRects = items
    .map((item, i) => {
      const remaining = BAR_X + BAR_W - curX;
      if (remaining <= 0) return "";
      const w =
        i === items.length - 1
          ? remaining
          : Math.min(
              remaining,
              Math.max(0, Math.round((item.bytes / shownTotal) * BAR_W))
            );
      const rect = `<rect x="${curX}" y="${BAR_Y}" width="${w}" height="${BAR_H}" fill="${colorFor(item.name, i)}" />`;
      curX += w;
      return rect;
    })
    .filter(Boolean)
    .join("\n    ");

  let legX = 32;
  let legY = 128;
  const legend = items
    .map((item, i) => {
      const label = `${item.name.toUpperCase()} ${item.pct}%`;
      const estW = label.length * 8.2 + 48;
      if (legX + estW > 828 && legX > 32) {
        legX = 32;
        legY += 28;
      }
      const x = Math.round(legX);
      const y = legY;
      legX += estW;
      return `<rect x="${x}" y="${y - 11}" width="13" height="13" rx="3" fill="${colorFor(item.name, i)}" />
    <text x="${x + 21}" y="${y}">${escapeXml(item.name.toUpperCase())}<tspan dx="6" fill="#9ca3af">${item.pct}%</tspan></text>`;
    })
    .join("\n    ");

  const height = legY + 34;
  const topName = escapeXml(items[0].name);

  const svg = `<svg width="860" height="${height}" viewBox="0 0 860 ${height}" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="card-bg" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#0d0e10" />
      <stop offset="100%" stop-color="#232427" />
    </linearGradient>
    <clipPath id="bar-clip">
      <rect x="${BAR_X}" y="${BAR_Y}" width="${BAR_W}" height="${BAR_H}" rx="13" />
    </clipPath>
  </defs>

  <rect x="0.5" y="0.5" width="859" height="${height - 1}" rx="24" fill="url(#card-bg)" stroke="#323438" stroke-width="1" />

  <text x="32" y="48"
        font-family="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
        font-size="14"
        font-weight="600"
        letter-spacing="1.5"
        fill="#a1a1aa">TOP LANGUAGES</text>

  <text x="828" y="50"
        text-anchor="end"
        font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
        font-size="28"
        font-weight="700"
        letter-spacing="-0.5"
        fill="#f4f4f5">${topName}</text>

  <g clip-path="url(#bar-clip)">
    ${barRects}
  </g>

  <g font-family="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
     font-size="13"
     font-weight="600"
     letter-spacing="0.8"
     fill="#e4e4e7">
    ${legend}
  </g>
</svg>
`;

  fs.writeFileSync("top-languages.svg", svg, "utf8");
  console.log("Generated top-languages.svg:", items.map((x) => `${x.name} ${x.pct}%`).join(", "));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
