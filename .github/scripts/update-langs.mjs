import fs from "node:fs";

const USERNAME = process.env.GITHUB_USERNAME || "Dyl4nweb";
const TOKEN = process.env.GITHUB_TOKEN;

const headers = {
  Accept: "application/vnd.github+json",
  "User-Agent": "dyl4nweb-top-langs",
  ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {}),
};

const MONO_SCALE = ["#f4f4f5", "#9599a1", "#686c75", "#4c5058", "#383b42"];
const colorFor = (_name, i) => MONO_SCALE[i % MONO_SCALE.length];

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

  const BAR_X = 40;
  const BAR_Y = 80;
  const BAR_W = 780;
  const BAR_H = 22;
  const GAP = 2;

  let curX = BAR_X;
  const barRects = items
    .map((item, i) => {
      const remaining = BAR_X + BAR_W - curX;
      if (remaining <= 0) return "";
      const rawW =
        i === items.length - 1
          ? remaining
          : Math.min(
              remaining,
              Math.max(0, Math.round((item.bytes / shownTotal) * BAR_W))
            );
      const drawW = i < items.length - 1 && rawW > GAP + 1 ? rawW - GAP : rawW;
      curX += rawW;
      if (drawW <= 0) return "";
      return `<rect x="${curX - rawW}" y="${BAR_Y}" width="${drawW}" height="${BAR_H}" fill="${colorFor(item.name, i)}" />`;
    })
    .filter(Boolean)
    .join("\n    ");

  let legX = 40;
  let legY = 138;
  const legend = items
    .map((item, i) => {
      const label = `${item.name.toUpperCase()} ${item.pct}%`;
      const estW = label.length * 9.5 + 46;
      if (legX + estW > 820 && legX > 40) {
        legX = 40;
        legY += 28;
      }
      const x = Math.round(legX);
      const y = legY;
      legX += estW;
      return `<rect x="${x}" y="${y - 10}" width="11" height="11" rx="3" fill="${colorFor(item.name, i)}" />
    <text x="${x + 18}" y="${y}">${escapeXml(item.name.toUpperCase())}<tspan dx="6" fill="#9ca3af" font-weight="500">${item.pct}%</tspan></text>`;
    })
    .join("\n    ");

  const height = legY + 34;
  const topName = escapeXml(items[0].name);

  const svg = `<svg width="860" height="${height}" viewBox="0 0 860 ${height}" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="card-bg" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#060607" />
      <stop offset="45%" stop-color="#141517" />
      <stop offset="100%" stop-color="#252628" />
    </linearGradient>
    <clipPath id="bar-clip">
      <rect x="${BAR_X}" y="${BAR_Y}" width="${BAR_W}" height="${BAR_H}" rx="11" />
    </clipPath>
  </defs>

  <rect x="0.5" y="0.5" width="859" height="${height - 1}" rx="30" fill="url(#card-bg)" stroke="#2e3033" stroke-width="1" />

  <text x="40" y="46"
        font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
        font-size="13"
        font-weight="500"
        letter-spacing="2"
        fill="#9ca3af">TOP LANGUAGES</text>
  <rect x="40" y="56" width="44" height="2.5" rx="1.25" fill="#d4d4d8" />

  <text x="820" y="53"
        text-anchor="end"
        font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
        font-size="30"
        font-weight="800"
        letter-spacing="-0.5"
        fill="#f4f4f5">${topName}</text>

  <g clip-path="url(#bar-clip)">
    ${barRects}
  </g>

  <g font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
     font-size="12.5"
     font-weight="600"
     letter-spacing="1.4"
     fill="#f4f4f5">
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
