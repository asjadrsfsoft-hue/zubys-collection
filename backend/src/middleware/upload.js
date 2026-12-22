const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const multer = require('multer');
const sharp = require('sharp');

const UPLOADS_DIR = path.resolve(__dirname, '../uploads');
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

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
  const safeFolder = String(folder).replace(/[^a-zA-Z0-9_-]/g, '') || 'general';
  const targetDir = path.join(UPLOADS_DIR, safeFolder);
  fs.mkdirSync(targetDir, { recursive: true });

  // Validate image by decoding metadata via sharp (protects against spoofed MIME)
  const metadata = await sharp(buffer).metadata();
  if (!metadata.format || !['jpeg', 'png', 'webp', 'avif', 'heif'].includes(metadata.format)) {
    throw new Error('Uploaded file is not a valid supported image.');
  }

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
