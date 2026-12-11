// Creates icon + splash images in this folder. Run: node resources/make-icons.cjs
// Then: npx capacitor-assets generate --android
const sharp = require('sharp');
const path = require('node:path');

const BLUE = '#3880ff';
const DARK = '#0f1020';

// White ball, goal ring and two wall bars. Everything stays inside the safe zone of adaptive icons.
const shapes = `
  <rect x="430" y="470" width="360" height="56" rx="28" fill="#fff" opacity="0.45"/>
  <rect x="250" y="620" width="300" height="56" rx="28" fill="#fff" opacity="0.45"/>
  <circle cx="340" cy="340" r="90" fill="#fff"/>
  <circle cx="690" cy="690" r="80" fill="none" stroke="#fff" stroke-width="28"/>
  <circle cx="690" cy="690" r="22" fill="#fff"/>`;

// Slightly enlarged, centred on the 1024 canvas
const symbol = `<g transform="translate(512 512) scale(1.2) translate(-517 -517)">${shapes}</g>`;

const svg = (body, size = 1024) =>
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 1024 1024">${body}</svg>`);

const out = (file) => path.join(__dirname, file);

function splash(background, textColor) {
  const size = 2732;
  const scale = 1.1;
  const offset = (size - 1024 * scale) / 2 - 250;
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">
    <rect width="${size}" height="${size}" fill="${background}"/>
    <g transform="translate(${offset} ${offset}) scale(${scale})">${symbol}</g>
    <text x="${size / 2}" y="${size / 2 + 560}" font-family="Arial, Helvetica, sans-serif" font-size="150" font-weight="700"
      fill="${textColor}" text-anchor="middle">LabyrinthTilter</text>
  </svg>`);
}

async function main() {
  await sharp(svg(`<rect width="1024" height="1024" fill="${BLUE}"/>${symbol}`)).png().toFile(out('icon-only.png'));
  await sharp(svg(symbol)).png().toFile(out('icon-foreground.png'));
  await sharp(svg(`<rect width="1024" height="1024" fill="${BLUE}"/>`)).png().toFile(out('icon-background.png'));
  await sharp(splash(BLUE, '#fff')).png().toFile(out('splash.png'));
  await sharp(splash(DARK, '#fff')).png().toFile(out('splash-dark.png'));

  // Browser / PWA icons
  const icons = path.join(__dirname, '..', 'src', 'assets', 'icon');
  const source = out('icon-only.png');
  await sharp(source).resize(64, 64).png().toFile(path.join(icons, 'favicon.png'));
  await sharp(source).resize(180, 180).png().toFile(path.join(icons, 'apple-touch-icon.png'));
  await sharp(source).resize(192, 192).png().toFile(path.join(icons, 'icon-192.png'));
  await sharp(source).resize(512, 512).png().toFile(path.join(icons, 'icon-512.png'));
}

main().then(() => console.log('done'));

