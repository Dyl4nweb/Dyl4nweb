
import fs from "node:fs";

const logoFile = ["Dylan Ramos Logo.png", "logo.png"].find((f) =>
  fs.existsSync(f)
);

if (!logoFile) {
  throw new Error(
    'Upload muna ang "Dylan Ramos Logo.png" (o "logo.png") sa root ng repo.'
  );
}

const logoBase64 = fs.readFileSync(logoFile).toString("base64");

const svg = `<svg width="860" height="206" viewBox="0 0 860 206" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="card-bg" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#060607" />
      <stop offset="45%" stop-color="#141517" />
      <stop offset="100%" stop-color="#252628" />
    </linearGradient>
  </defs>

  <rect x="0.5" y="0.5" width="859" height="205" rx="30" fill="url(#card-bg)" stroke="#2e3033" stroke-width="1" />

  <image href="data:image/png;base64,${logoBase64}"
         x="48" y="31" width="144" height="144"
         preserveAspectRatio="xMidYMid meet" />

  <line x1="218" y1="42" x2="218" y2="164" stroke="#3f4248" stroke-width="1.5" />

  <text x="256" y="98"
        font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
        font-size="56"
        font-weight="800"
        letter-spacing="-0.9"
        fill="#f4f4f5">DYLAN RAMOS</text>

  <text x="256" y="130"
        font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
        font-size="13"
        font-weight="500"
        letter-spacing="1.8"
        fill="#9ca3af">SOFTWARE ENGINEER &#183; CONTENT CREATOR &#183; AI BUILDER</text>

  <rect x="256" y="150" width="52" height="3" rx="1.5" fill="#d4d4d8" />
</svg>
`;

fs.writeFileSync("profile-header.svg", svg, "utf8");
console.log("Generated profile-header.svg using", logoFile);
