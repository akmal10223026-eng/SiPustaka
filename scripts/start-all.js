'use strict';
const { spawn } = require('node:child_process');
const path = require('node:path');

const children = ['kampus', 'umum'].map((name) => spawn(
  process.execPath,
  [path.join(__dirname, 'start-product.js'), name],
  { cwd: path.join(__dirname, '..'), stdio: 'inherit' },
));
console.log('Dua produk berjalan: Kampus http://localhost:3000 | Umum http://localhost:3002');
console.log('Tekan Ctrl+C untuk menghentikan semuanya.');
let stopping = false;
function stop() {
  if (stopping) return;
  stopping = true;
  for (const child of children) child.kill('SIGTERM');
}
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
for (const child of children) child.on('exit', (code) => { if (!stopping && code) { stop(); process.exitCode = code; } });
