#!/usr/bin/env node
const { createDatabaseBackup } = require('../src/utils/backup');

createDatabaseBackup('cli')
  .then((info) => {
    console.log(`SQLite backup created: ${info.filename} (${info.sizeBytes} bytes)`);
    console.log(`Saved to: ${info.path}`);
  })
  .catch((err) => {
    console.error('Backup failed:', err.message);
    process.exit(1);
  });
