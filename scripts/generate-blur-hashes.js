// Run with: node scripts/generate-blur-hashes.js
// Reads wallpapers.json, generates blurDataUrl for each entry, writes back.

import { readFileSync, writeFileSync, existsSync } from 'fs';
import { join } from 'path';
import sharp from 'sharp';

const wallpapersPath = new URL('../src/lib/data/wallpapers.json', import.meta.url).pathname;
const staticDir = new URL('../static/', import.meta.url).pathname;

const wallpapers = JSON.parse(readFileSync(wallpapersPath, 'utf8'));

for (const wp of wallpapers) {
  const imgPath = join(staticDir, wp['1920']);
  if (!existsSync(imgPath)) {
    console.warn(`Skipping ${wp.title} — file not found: ${imgPath}`);
    continue;
  }
  const buf = await sharp(imgPath)
    .resize(8, null, { fit: 'inside' })
    .webp({ quality: 20 })
    .toBuffer();
  wp.blurDataUrl = `data:image/webp;base64,${buf.toString('base64')}`;
  console.log(`Generated blur hash for: ${wp.title}`);
}

writeFileSync(wallpapersPath, JSON.stringify(wallpapers, null, 2) + '\n');
console.log('Done. wallpapers.json updated.');
