'use strict';
const fs = require('node:fs');
const path = require('node:path');

function backupDir(root, productId) {
  const base = process.env.BACKUP_DIR ? path.resolve(process.env.BACKUP_DIR) : path.join(root, 'backups');
  return path.join(base, productId);
}
function listBackups(root, productId) {
  const dir = backupDir(root, productId);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((f) => f.endsWith('.db')).sort().reverse()
    .map((file) => ({ file, size: fs.statSync(path.join(dir, file)).size,
      createdAt: fs.statSync(path.join(dir, file)).mtime.toISOString() }));
}
function createBackup(db, root, productId) {
  const dir = backupDir(root, productId);
  fs.mkdirSync(dir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const file = `${productId}-${stamp}.db`;
  const target = path.join(dir, file);
  db.prepare('VACUUM INTO ?').run(target);
  const retention = Math.max(1, Number(process.env.BACKUP_RETENTION) || 7);
  for (const old of listBackups(root, productId).slice(retention)) {
    fs.unlinkSync(path.join(dir, old.file));
  }
  return { file, size: fs.statSync(target).size, createdAt: new Date().toISOString() };
}
function maybeBackup(db, root, productId) {
  const hours = Math.max(1, Number(process.env.BACKUP_INTERVAL_HOURS) || 24);
  const latest = listBackups(root, productId)[0];
  if (!latest || Date.now() - Date.parse(latest.createdAt) >= hours * 3600000) {
    return createBackup(db, root, productId);
  }
  return null;
}
module.exports = { backupDir, listBackups, createBackup, maybeBackup };
