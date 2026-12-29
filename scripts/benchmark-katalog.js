'use strict';
// Benchmark NFR-01: katalog 1.000 judul, 200 permintaan HTTP lokal.
// Jalankan: npm run benchmark
// Hasil lokal bukan bukti kinerja cloud; ulangi terhadap link deploy untuk verifikasi cloud.
const path = require('node:path');
const { createApp } = require('../backend/src/server');
const { loadProduct } = require('../backend/src/features');
const { seed } = require('../backend/src/seed');

async function main() {
  const state = seed('2026-12-01');
  state.books = Array.from({ length: 1000 }, (_, i) => ({
    id: `B${i + 1}`,
    title: `Buku Benchmark ${i + 1}`,
    author: `Penulis ${i + 1}`,
    type: 'buku',
    copies: 2,
    price: 1000,
    category: 'Sastra',
  }));
  state.loans = Array.from({ length: 2000 }, (_, i) => ({
    id: `P${i + 1}`,
    memberId: 'A1',
    bookId: `B${(i % 1000) + 1}`,
    borrowedAt: '2026-11-01',
    dueAt: '2026-11-08',
    renewals: 0,
    returnedAt: '2026-11-08',
    lost: false, condition: null,
  }));
  state.reservations = [];
  state.fines = [];
  state.seq = 10000;

  const product = loadProduct(path.join(__dirname, '..', 'backend/config/products/kampus.json'));
  const server = createApp(product, { state, today: () => '2026-12-01' });
  await new Promise((resolve) => server.listen(0, resolve));
  const url = `http://localhost:${server.address().port}/api/books?q=Buku`;
  const times = [];
  try {
    // Pemanasan satu permintaan, tidak dihitung.
    await (await fetch(url)).json();
    for (let i = 0; i < 200; i += 1) {
      const start = performance.now();
      const res = await fetch(url);
      const body = await res.json();
      times.push(performance.now() - start);
      if (!res.ok || body.length !== 1000) throw new Error(`Respons katalog tidak sesuai: status ${res.status}, jumlah ${body.length}`);
    }
  } finally {
    server.close();
  }
  times.sort((a, b) => a - b);
  const percentile = (p) => times[Math.min(times.length - 1, Math.ceil((p / 100) * times.length) - 1)];
  const result = {
    judul: 1000,
    pinjamanRiwayat: 2000,
    permintaan: times.length,
    medianMs: Number(percentile(50).toFixed(1)),
    p95Ms: Number(percentile(95).toFixed(1)),
    maksMs: Number(times[times.length - 1].toFixed(1)),
    batasP95Ms: 1000,
    lulusLokal: percentile(95) < 1000,
    lingkungan: `Node ${process.version}, HTTP lokal, permintaan berurutan`,
  };
  console.log(JSON.stringify(result, null, 2));
  if (!result.lulusLokal) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
