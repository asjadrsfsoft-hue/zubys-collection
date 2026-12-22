const { PrismaClient } = require('@prisma/client');
const { PrismaLibSQL } = require('@prisma/adapter-libsql');
require('@libsql/client');

let prisma;
const tursoUrl = (process.env.TURSO_DATABASE_URL || '').trim();
const tursoAuthToken = (process.env.TURSO_AUTH_TOKEN || '').trim();
const isTurso = Boolean(tursoUrl && tursoUrl.startsWith('libsql://'));

if (isTurso) {
  // Prisma 6 validates env("DATABASE_URL") from schema.prisma even when a driver adapter is supplied
  if (!process.env.DATABASE_URL || !process.env.DATABASE_URL.trim()) {
    process.env.DATABASE_URL = 'file:/tmp/prisma-adapter-placeholder.db';
  }
  const adapter = new PrismaLibSQL({
    url: tursoUrl,
    authToken: tursoAuthToken,
  });
  prisma = new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });
} else {
  prisma = new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });
}

async function initDatabasePragmas() {
  if (isTurso) return; // Turso Cloud manages WAL & pragmas natively
  try {
    await prisma.$queryRawUnsafe('PRAGMA journal_mode = WAL;');
    await prisma.$queryRawUnsafe('PRAGMA foreign_keys = ON;');
    await prisma.$queryRawUnsafe('PRAGMA busy_timeout = 5000;');
  } catch (err) {
    console.error('SQLite pragma setup warning:', err.message);
  }
}

module.exports = { prisma, initDatabasePragmas, isTurso };
