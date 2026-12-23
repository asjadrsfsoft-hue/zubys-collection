const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const multer = require('multer');
const sharp = require('sharp');

const isServerless = Boolean(process.env.VERCEL);
const UPLOADS_DIR = isServerless ? '/tmp/zubys-uploads' : path.resolve(__dirname, '../uploads');
try {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
} catch {
  // Ignore on read-only serverless filesystems
}

const ALLOWED_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 8 * 1024 * 1024, // 8MB max
    files: 10,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIMES.has(file.mimetype)) {
      return cb(new Error('Only JPG, PNG, WebP, and AVIF images are allowed.'));
    }
    cb(null, true);
  },
});

async function processAndSaveImage(buffer, folder = 'general', maxWidth = 1600) {
  // Validate image by decoding metadata via sharp (protects against spoofed MIME)
  const metadata = await sharp(buffer).metadata();
  if (!metadata.format || !['jpeg', 'png', 'webp', 'avif', 'heif'].includes(metadata.format)) {
    throw new Error('Uploaded file is not a valid supported image.');
  }

  const safeFolder = String(folder).replace(/[^a-zA-Z0-9_-]/g, '') || 'general';
  const isBranding = safeFolder === 'branding' || safeFolder === 'logos';

  // For logos/branding uploads, automatically trim excess white/transparent margins
  // so every uploaded logo renders at the exact same crisp size on the storefront.
  let sourceBuffer = buffer;
  if (isBranding) {
    try {
      sourceBuffer = await sharp(buffer).rotate().trim({ threshold: 25 }).toBuffer();
    } catch {
      sourceBuffer = buffer;
    }
  }

  const resizeOpts = isBranding
    ? { width: 640, height: 200, fit: 'inside', withoutEnlargement: true }
    : { width: isServerless ? Math.min(maxWidth, 900) : maxWidth, withoutEnlargement: true };

  const webpOpts = isBranding
    ? { quality: 92, alphaQuality: 100 }
    : { quality: isServerless ? 78 : 84 };

  // On Vercel serverless (read-only filesystem), persist compact optimized WebP data URI directly in DB
  if (isServerless) {
    const outBuffer = await sharp(sourceBuffer)
      .rotate()
      .resize(resizeOpts)
      .webp(webpOpts)
      .toBuffer();
    return `data:image/webp;base64,${outBuffer.toString('base64')}`;
  }

  const targetDir = path.join(UPLOADS_DIR, safeFolder);
  fs.mkdirSync(targetDir, { recursive: true });

  const fileId = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;
  const filename = `${fileId}.webp`;
  const outputPath = path.join(targetDir, filename);

  await sharp(sourceBuffer)
    .rotate()
    .resize(resizeOpts)
    .webp(webpOpts)
    .toFile(outputPath);

  return `/uploads/${safeFolder}/${filename}`;
}

module.exports = { upload, processAndSaveImage, UPLOADS_DIR };
