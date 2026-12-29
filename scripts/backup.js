'use strict';
const path = require('node:path');
const { openDatabase } = require('../backend/src/db');
const { createBackup } = require('../backend/src/backup');
const root = path.join(__dirname, '..');
for (const productId of ['kampus', 'umum']) {
  const db = openDatabase(path.join(root, 'data', `${productId}.db`));
  try {
    const result = createBackup(db, root, productId);
    console.log(`${productId}: backups/${productId}/${result.file} (${result.size} byte)`);
  } finally { db.close(); }
}
