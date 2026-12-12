import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const ROOT = process.cwd();
const SOURCE_LOGO = path.join(ROOT, "public", "Asemanyar-logo.png");
const OUTPUT_DIR = path.join(ROOT, "public", "pwa");

// Matches the deep navy corner background of Asemanyar-logo.png (#0b1423)
const MASKABLE_BG = { r: 11, g: 20, b: 35, alpha: 1 };

async function generateIcons() {
  if (!fs.existsSync(SOURCE_LOGO)) {
    throw new Error(`Source logo not found at ${SOURCE_LOGO}`);
  }

  fs.mkdirSync(OUTPUT_DIR, { recursive: true });

  // Standard "any" icons
  const standardSizes = [
    { name: "icon-192.png", size: 192 },
    { name: "icon-512.png", size: 512 },
    { name: "apple-touch-icon-180.png", size: 180 },
  ];

  for (const { name, size } of standardSizes) {
    await sharp(SOURCE_LOGO)
      .resize(size, size, { fit: "cover" })
      .png({ compressionLevel: 9 })
      .toFile(path.join(OUTPUT_DIR, name));
    console.log(`Generated public/pwa/${name} (${size}x${size})`);
  }

  // Maskable icons: place the logo inside the 80% safe zone (76% to give breathing room)
  // so Android adaptive icon masks (circle, squircle, teardrop) never clip the emblem.
  const maskableSizes = [
    { name: "icon-maskable-192.png", size: 192 },
    { name: "icon-maskable-512.png", size: 512 },
  ];

  for (const { name, size } of maskableSizes) {
    const innerSize = Math.round(size * 0.76);
    const offset = Math.round((size - innerSize) / 2);

    const resizedLogo = await sharp(SOURCE_LOGO)
      .resize(innerSize, innerSize, { fit: "contain", background: MASKABLE_BG })
      .png()
      .toBuffer();

    await sharp({
      create: {
        width: size,
        height: size,
        channels: 4,
        background: MASKABLE_BG,
      },
    })
      .composite([{ input: resizedLogo, top: offset, left: offset }])
      .png({ compressionLevel: 9 })
      .toFile(path.join(OUTPUT_DIR, name));
    console.log(`Generated public/pwa/${name} (${size}x${size}, maskable)`);
  }
}

generateIcons().catch((err) => {
  console.error("Failed to generate PWA icons:", err);
  process.exit(1);
});
