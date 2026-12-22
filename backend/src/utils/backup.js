const path = require('path');
const fs = require('fs');

const DB_PATH = path.resolve(__dirname, '../../../database/zubys.db');
const BACKUP_DIR = path.resolve(__dirname, '../../../database/backups');

async function createDatabaseBackup(label = 'manual') {
  if (process.env.VERCEL || (process.env.TURSO_DATABASE_URL && process.env.TURSO_DATABASE_URL.startsWith('libsql://'))) {
    return {
      filename: 'turso-cloud-point-in-time-recovery',
      path: 'Turso Cloud Managed Storage',
      sizeBytes: 0,
      createdAt: new Date().toISOString(),
      note: 'Production database is hosted on Turso Cloud libSQL with managed replication & point-in-time recovery.',
    };
  }
  const { DatabaseSync, backup } = require('node:sqlite');
  if (!fs.existsSync(DB_PATH)) {
    throw new Error('SQLite database file not found at ' + DB_PATH);
  }
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const safeLabel = String(label).replace(/[^a-zA-Z0-9_-]/g, '');
  const filename = `zubys-${safeLabel}-${stamp}.db`;
  const destPath = path.join(BACKUP_DIR, filename);

  const sourceDb = new DatabaseSync(DB_PATH, { readOnly: true });
  try {
    await backup(sourceDb, destPath);
  } finally {
    sourceDb.close();
  }

  const stat = fs.statSync(destPath);
  return {
    filename,
    path: destPath,
    sizeBytes: stat.size,
    createdAt: stat.mtime.toISOString(),
  };
}

function listBackups() {
  if (process.env.VERCEL || !fs.existsSync(BACKUP_DIR)) return [];
  return fs
    .readdirSync(BACKUP_DIR)
    .filter((f) => f.endsWith('.db'))
    .map((filename) => {
      const fullPath = path.join(BACKUP_DIR, filename);
      const stat = fs.statSync(fullPath);
      return {
        filename,
        sizeBytes: stat.size,
        createdAt: stat.mtime.toISOString(),
      };
    })
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

module.exports = { createDatabaseBackup, listBackups, DB_PATH, BACKUP_DIR };
