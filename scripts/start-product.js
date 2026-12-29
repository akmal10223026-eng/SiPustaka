'use strict';
const { spawn } = require('node:child_process');
const path = require('node:path');

const products = {
  kampus: { port: 3000, database: 'data/kampus.db' },
  umum: { port: 3002, database: 'data/umum.db' },
};
const name = process.argv[2];
if (!products[name]) {
  console.error('Produk tidak dikenal. Gunakan: kampus atau umum.');
  process.exit(1);
}
const root = path.join(__dirname, '..');
const child = spawn(process.execPath, ['--env-file-if-exists=.env', 'backend/src/server.js'], {
  cwd: root,
  env: {
    ...process.env,
    PRODUCT_CONFIG: `backend/config/products/${name}.json`,
    PORT: String(process.env.PORT || products[name].port),
  },
  stdio: 'inherit',
});
console.log(`SiPustaka ${name}: http://localhost:${process.env.PORT || products[name].port} (database ${products[name].database})`);
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => child.kill(signal));
child.on('exit', (code) => process.exit(code ?? 0));
