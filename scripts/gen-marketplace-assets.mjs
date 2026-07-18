import sharp from "sharp";
import { mkdirSync } from "fs";

const OUT = "google-addon/assets";
mkdirSync(OUT, { recursive: true });

// Icon mark ("C" glyph) centered on white, with padding tuned per Marketplace specs
const iconSvg = (size) => {
  const pad = Math.round(size * 0.12);
  const inner = size - pad * 2;
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#1A73E8"/>
      <stop offset="100%" stop-color="#7C4DFF"/>
    </linearGradient>
  </defs>
  <rect width="${size}" height="${size}" rx="${Math.round(size * 0.18)}" fill="#ffffff"/>
  <g transform="translate(${pad},${pad}) scale(${inner / 52})">
    <path d="M 36.5 13 H 28.5 A 13 13 0 0 0 28.5 39 H 36.5" stroke="url(#g)" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
    <path d="M 28.5 26 H 34.5" stroke="url(#g)" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
  </g>
</svg>`);
};

// Card banner 220x140: full wordmark centered on white
const bannerSvg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="220" height="140" viewBox="0 0 220 140">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#1A73E8"/>
      <stop offset="100%" stop-color="#7C4DFF"/>
    </linearGradient>
  </defs>
  <rect width="220" height="140" fill="#ffffff"/>
  <g transform="translate(25,44) scale(1)">
    <g stroke-linecap="round" stroke-linejoin="round" fill="none">
      <g stroke-width="8" stroke="url(#g)">
        <path d="M 32 12 H 24 A 13 13 0 0 0 24 38 H 32"/>
        <path d="M 24 25 H 30"/>
        <path d="M 38 22 H 50 L 38 38 H 50"/>
        <path d="M 56 22 L 61 32"/>
        <path d="M 68 22 L 58 42 A 5 5 0 0 1 50 44"/>
      </g>
      <g stroke-width="6" stroke="#1F1F1F" opacity="0.85">
        <path d="M 102 12 H 94 A 13 13 0 0 0 94 38 H 102"/>
        <path d="M 110 22 V 38"/>
        <path d="M 110 12 V 12.1"/>
        <path d="M 120 14 V 38"/>
        <path d="M 116 22 H 124"/>
        <path d="M 138 30 H 148 A 8 8 0 0 0 140 22 H 138 A 8 8 0 0 0 138 38 H 148"/>
      </g>
    </g>
  </g>
</svg>`);

for (const size of [32, 48, 96, 128]) {
  await sharp(iconSvg(size), { density: 300 })
    .resize(size, size)
    .png()
    .toFile(`${OUT}/icon-${size}.png`);
  console.log(`icon-${size}.png done`);
}

await sharp(bannerSvg, { density: 300 })
  .resize(220, 140)
  .png()
  .toFile(`${OUT}/card-banner-220x140.png`);
console.log("card-banner-220x140.png done");
