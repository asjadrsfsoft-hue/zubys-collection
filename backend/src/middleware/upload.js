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

  // On Vercel serverless (read-only filesystem), persist compact optimized WebP data URI directly in DB
  if (isServerless) {
    const outBuffer = await sharp(buffer)
      .rotate()
      .resize({ width: Math.min(maxWidth, 900), withoutEnlargement: true })
      .webp({ quality: 78 })
      .toBuffer();
    return `data:image/webp;base64,${outBuffer.toString('base64')}`;
  }

  const safeFolder = String(folder).replace(/[^a-zA-Z0-9_-]/g, '') || 'general';
  const targetDir = path.join(UPLOADS_DIR, safeFolder);
  fs.mkdirSync(targetDir, { recursive: true });

  const fileId = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;
  const filename = `${fileId}.webp`;
  const outputPath = path.join(targetDir, filename);

  await sharp(buffer)
    .rotate()
    .resize({ width: maxWidth, withoutEnlargement: true })
    .webp({ quality: 84 })
    .toFile(outputPath);

  return `/uploads/${safeFolder}/${filename}`;
}

module.exports = { upload, processAndSaveImage, UPLOADS_DIR };
