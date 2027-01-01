'use strict';
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { loadProduct, buildProduct } = require('../backend/src/features');
const { Library } = require('../backend/src/library');
const { seed } = require('../backend/src/seed');
const { createApp } = require('../backend/src/server');

const config = (name) => path.join(__dirname, '..', 'backend', 'config', 'products', `${name}.json`);

test('FR-CFG-01 dua konfigurasi produk scaffolding valid', () => {
  assert.strictEqual(loadProduct(config('kampus')).loanDays, 7);
  assert.strictEqual(loadProduct(config('kampus')).maxTitles, 3);
  assert.strictEqual(loadProduct(config('umum')).loanDays, 14);
  assert.strictEqual(loadProduct(config('umum')).maxTitles, 10);
});

test('FR-CFG-02 reservasi tanpa portal ditolak (C1)', () => {
  assert.throws(() => buildProduct({
    id: 'uji', name: 'Uji',
    features: ['katalog', 'keanggotaan', 'peminjaman', 'pengembalian', 'pinjamMandiri', 'kebijakanReguler', 'reservasi'],
  }), /reservasi membutuhkan portalAnggota/);
});

test('FR-KAT-01 katalog scaffolding dapat dicari dan difilter kategori', () => {
  const lib = new Library(loadProduct(config('kampus')), seed('2026-12-01'));
  assert.strictEqual(lib.catalog('pelangi').length, 1);
  assert.ok(lib.catalog('', 'Sastra').every((b) => b.category === 'Sastra'));
});

test('FR-CFG-03 endpoint fitur nonaktif ditolak pada produk Kampus', async (t) => {
  const server = createApp(loadProduct(config('kampus')), { state: seed('2026-12-01') });
  await new Promise((r) => server.listen(0, r));
  t.after(() => { server.closeAllConnections(); server.close(); });
  const base = `http://localhost:${server.address().port}`;
  const login = await fetch(`${base}/api/login`, {
    method: 'POST', body: JSON.stringify({ username: 'petugas', password: 'petugas123' }),
  }).then((r) => r.json());
  const stats = await fetch(`${base}/api/reservations`, { method: 'POST', headers: { Authorization: `Bearer ${login.token}` }, body: JSON.stringify({ bookId: 'B1' }) });
  assert.strictEqual(stats.status, 404);
});

const fs = require('node:fs');
const os = require('node:os');

async function startApp(t, productName, options = {}) {
  const { autoClose = true, ...appOptions } = options;
  const server = createApp(loadProduct(config(productName)), { state: seed('2026-12-01'), today: () => '2026-12-01', ...appOptions });
  await new Promise((r) => server.listen(0, r));
  if (autoClose) t.after(() => { server.closeAllConnections(); server.close(); });
  const base = `http://localhost:${server.address().port}`;
  const req = async (url, body, token) => {
    const res = await fetch(`${base}${url}`, {
      method: body ? 'POST' : 'GET',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: body ? JSON.stringify(body) : undefined,
    });
    return { status: res.status, body: await res.json() };
  };
  return { server, base, req };
}

test('FR-PJM-01, FR-KMB-01, FR-DND-01 pinjam dan kembali terlambat membuat denda', async (t) => {
  const { req } = await startApp(t, 'kampus');
  const staff = (await req('/api/login', { username: 'petugas', password: 'petugas123' })).body.token;
  const loan = await req('/api/loans', { memberId: 'A3', bookId: 'B3' }, staff);
  assert.strictEqual(loan.status, 200);
  assert.strictEqual(loan.body.dueAt, '2026-12-08');
  const returned = await req('/api/loans/P1/return', {}, staff);
  assert.strictEqual(returned.status, 200);
  const fines = await req('/api/fines', null, staff);
  assert.ok(fines.body.some((fine) => fine.amount === 6000));
});

test('FR-ANG-01, FR-USR-01, FR-PTL-01 anggota baru dapat login portal', async (t) => {
  const { req } = await startApp(t, 'umum');
  const staff = (await req('/api/login', { username: 'petugas', password: 'petugas123' })).body.token;
  const created = await req('/api/members', { name: 'Dewi Lestari', email: 'dewi2@student.sttcipasung.ac.id' }, staff);
  assert.strictEqual(created.status, 200);
  const login = await req('/api/login', { email: 'dewi2@student.sttcipasung.ac.id', password: created.body.account.initialPassword });
  assert.strictEqual(login.status, 200);
  const me = await req('/api/me', null, login.body.token);
  assert.strictEqual(me.body.member.email, 'dewi2@student.sttcipasung.ac.id');
  assert.strictEqual('card' in me.body.member, false);
  assert.deepStrictEqual(me.body.fines, []);
});

test('FR-DAT-01 database SQLite bertahan setelah server dimulai ulang', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sipustaka-db-'));
  const dbFile = path.join(dir, 'kampus.db');
  const first = await startApp(t, 'kampus', { state: undefined, dbFile, autoClose: false });
  const staff = (await first.req('/api/login', { username: 'petugas', password: 'petugas123' })).body.token;
  const created = await first.req('/api/books', {
    title: 'Buku Uji Database', author: 'Penguji', type: 'buku', copies: 1, price: 50000, category: 'Teknologi',
  }, staff);
  assert.strictEqual(created.status, 200);
  first.server.closeAllConnections();
  await new Promise((resolve) => first.server.close(resolve));

  const second = await startApp(t, 'kampus', { state: undefined, dbFile });
  const books = await second.req('/api/books?q=Database');
  assert.strictEqual(books.body.length, 1);
  assert.ok(fs.existsSync(dbFile));
});

test('FR-USR-01 tombol formulir memakai type submit agar login dapat diklik', () => {
  const frontend = fs.readFileSync(path.join(__dirname, '..', 'frontend', 'app.js'), 'utf8');
  assert.match(frontend, /type: 'submit'/);
});

test('FR-ANG-01 anggota Kampus dibuatkan akun untuk pinjam mandiri', async (t) => {
  const { req } = await startApp(t, 'kampus');
  const staff = (await req('/api/login', { username: 'petugas', password: 'petugas123' })).body.token;
  const created = await req('/api/members', { name: 'Anggota Kampus', email: 'anggota300@student.sttcipasung.ac.id' }, staff);
  assert.strictEqual(created.status, 200);
  assert.strictEqual(created.body.account.username, 'anggota300@student.sttcipasung.ac.id');
  const login = await req('/api/login', { email: 'anggota300@student.sttcipasung.ac.id', password: created.body.account.initialPassword });
  assert.strictEqual(login.status, 200);
});

test('NFR-04 badan permintaan terlalu besar ditolak dengan 413', async (t) => {
  const { base, req } = await startApp(t, 'kampus');
  const staff = (await req('/api/login', { username: 'petugas', password: 'petugas123' })).body.token;
  const response = await fetch(`${base}/api/books`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${staff}`, 'Content-Type': 'application/json' },
    body: 'x'.repeat(11000),
  });
  assert.strictEqual(response.status, 413);
});

test('FR-INF-01 beranda memiliki pencarian, akses cepat, layanan, informasi, dan CTA', () => {
  const index = fs.readFileSync(path.join(__dirname, '..', 'frontend', 'index.html'), 'utf8');
  const frontend = fs.readFileSync(path.join(__dirname, '..', 'frontend', 'app.js'), 'utf8');
  assert.match(index, /id="hero-search"/);
  assert.match(index, /Katalog Online/);
  assert.match(frontend, /quick-access/);
  assert.match(frontend, /Layanan Utama/);
  assert.match(frontend, /Informasi Layanan/);
  assert.match(frontend, /home-cta/);
});

test('FR-KAT-03 data dummy menyediakan banyak buku yang bisa dipinjam', async (t) => {
  const { req } = await startApp(t, 'kampus');
  const books = (await req('/api/books')).body;
  const borrowable = books.filter((book) => book.type === 'buku' && book.available > 0);
  assert.ok(books.length >= 40);
  assert.ok(borrowable.length >= 30);
  assert.ok(books.some((book) => book.type !== 'buku'));
});

test('FR-KAT-03 tampilan katalog menandai buku yang bisa dipinjam', () => {
  const frontend = fs.readFileSync(path.join(__dirname, '..', 'frontend', 'app.js'), 'utf8');
  assert.match(frontend, /Bisa dipinjam/);
  assert.match(frontend, /Hanya yang bisa dipinjam/);
  assert.match(frontend, /Catat peminjaman/);
  assert.match(frontend, /eksemplar tersedia/);
  assert.match(frontend, /Login anggota untuk meminjam/);
  assert.match(frontend, /Pinjam Buku/);
  assert.match(frontend, /Pengajuan pinjam mandiri/);
});


for (const productName of ['kampus', 'umum']) {
  test(`FR-PJM-06 anggota dapat mengajukan pinjam mandiri di ${productName}`, async (t) => {
    const { req } = await startApp(t, productName);
    const member = (await req('/api/login', { email: 'andi@student.sttcipasung.ac.id', password: 'anggota123' })).body.token;
    const before = (await req('/api/books?q=Atomic%20Habits')).body[0];
    const request = await req('/api/borrow-requests', { bookId: before.id }, member);
    assert.strictEqual(request.status, 200);
    assert.strictEqual(request.body.status, 'pending');
    const after = (await req('/api/books?q=Atomic%20Habits')).body[0];
    assert.strictEqual(after.available, before.available - 1);
    const me = await req('/api/me', null, member);
    assert.ok(me.body.borrowRequests.some((item) => item.id === request.body.id));

    const staff = (await req('/api/login', { username: 'petugas', password: 'petugas123' })).body.token;
    const queue = await req('/api/borrow-requests', null, staff);
    assert.ok(queue.body.some((item) => item.id === request.body.id));
    const fulfilled = await req(`/api/borrow-requests/${request.body.id}/fulfill`, {}, staff);
    assert.strictEqual(fulfilled.status, 200);
    assert.strictEqual(fulfilled.body.request.status, 'fulfilled');
    assert.ok(fulfilled.body.loan.dueAt);
  });
}

test('FR-PJM-06 anggota dapat membatalkan pengajuan pinjam mandiri', async (t) => {
  const { req } = await startApp(t, 'kampus');
  const member = (await req('/api/login', { email: 'andi@student.sttcipasung.ac.id', password: 'anggota123' })).body.token;
  const request = await req('/api/borrow-requests', { bookId: 'B10' }, member);
  assert.strictEqual(request.status, 200);
  const cancelled = await req(`/api/borrow-requests/${request.body.id}/cancel`, {}, member);
  assert.strictEqual(cancelled.body.status, 'cancelled');
});

test('FR-GNT-02 hilang dan rusak dicatat terpisah dengan tarif berbeda', async (t) => {
  const { req } = await startApp(t, 'kampus');
  const staff = (await req('/api/login', { username: 'petugas', password: 'petugas123' })).body.token;
  const cases = [
    // Pinjaman aktif bawaan seed: P1 B2 Rp120.000, P2 B1 Rp89.000,
    // P101 B9 Rp108.000, P102 B17 Rp115.000.
    ['P1', { condition: 'hilang', note: 'Buku tidak dikembalikan anggota' }, 600000, 'buku hilang'],
    ['P2', { condition: 'rusak-ringan', note: 'Sampul depan robek', repairCost: 25000 }, 25000, 'buku rusak'],
    ['P101', { condition: 'rusak-sedang', note: 'Beberapa halaman terlepas' }, 216000, 'buku rusak'],
    ['P102', { condition: 'rusak-berat', note: 'Buku basah dan tidak dapat dipakai' }, 575000, 'buku rusak'],
  ];
  for (const [loanId, body, amount, kind] of cases) {
    const result = await req(`/api/loans/${loanId}/lost`, body, staff);
    assert.strictEqual(result.status, 200);
    assert.strictEqual(result.body.amount, amount);
    assert.strictEqual(result.body.fine.kind, kind);
    assert.strictEqual(result.body.fine.condition, body.condition);
    assert.strictEqual(result.body.fine.note, body.note);
    assert.strictEqual(result.body.loan.condition, body.condition);
  }

  const books = (await req('/api/books')).body;
  assert.strictEqual(books.find((book) => book.id === 'B2').copies, 1, 'hilang mengurangi stok');
  assert.strictEqual(books.find((book) => book.id === 'B1').copies, 4, 'rusak ringan tidak mengurangi stok');
  assert.strictEqual(books.find((book) => book.id === 'B9').copies, 5, 'rusak sedang tidak mengurangi stok');
  assert.strictEqual(books.find((book) => book.id === 'B17').copies, 4, 'rusak berat mengurangi stok');

  const fines = (await req('/api/fines', null, staff)).body;
  assert.ok(fines.some((fine) => fine.condition === 'rusak-ringan' && fine.note === 'Sampul depan robek'));
  assert.ok(fines.some((fine) => fine.condition === 'hilang' && fine.basePrice === 120000 && fine.multiplier === 5));
});

test('FR-GNT-02 kondisi, keterangan, dan biaya perbaikan ringan divalidasi', async (t) => {
  const { req } = await startApp(t, 'kampus');
  const staff = (await req('/api/login', { username: 'petugas', password: 'petugas123' })).body.token;

  const noCondition = await req('/api/loans/P2/lost', { note: 'Keterangan ada' }, staff);
  assert.strictEqual(noCondition.status, 400);
  const noNote = await req('/api/loans/P2/lost', { condition: 'rusak-sedang' }, staff);
  assert.strictEqual(noNote.status, 400);
  const tooExpensive = await req('/api/loans/P2/lost', {
    condition: 'rusak-ringan', note: 'Sampul robek', repairCost: 89001,
  }, staff);
  assert.strictEqual(tooExpensive.status, 400);
  const loans = (await req('/api/loans', null, staff)).body;
  assert.ok(loans.some((loan) => loan.id === 'P2'), 'validasi gagal tidak menutup pinjaman');
});

test('FR-GNT-02 frontend menyediakan pilihan kondisi dan keterangan', () => {
  const frontend = fs.readFileSync(path.join(__dirname, '..', 'frontend', 'app.js'), 'utf8');
  assert.match(frontend, /Catat hilang\/rusak/);
  assert.match(frontend, /Rusak ringan/);
  assert.match(frontend, /Rusak sedang/);
  assert.match(frontend, /Rusak berat/);
  assert.match(frontend, /Keterangan wajib/);
  assert.match(frontend, /Perkiraan denda/);
});

test('FR-USR-04 anggota login memakai email kampus dan kata sandi SiPustaka', async (t) => {
  const { req } = await startApp(t, 'kampus');
  const login = await req('/api/login', { email: 'andi@student.sttcipasung.ac.id', password: 'anggota123' });
  assert.strictEqual(login.status, 200);
  assert.strictEqual(login.body.role, 'anggota');

  const nonEmailLogin = await req('/api/login', { username: 'andi', password: 'anggota123' });
  assert.strictEqual(nonEmailLogin.status, 401);
  assert.match(nonEmailLogin.body.error, /email kampus/);

  const staff = (await req('/api/login', { username: 'petugas', password: 'petugas123' })).body.token;
  const wrongDomain = await req('/api/members', {
    name: 'Email Salah', email: 'salah@gmail.com',
  }, staff);
  assert.strictEqual(wrongDomain.status, 400);
});

test('FR-USR-04 percobaan login gagal dibatasi', async (t) => {
  const { req } = await startApp(t, 'kampus');
  for (let i = 0; i < 5; i += 1) {
    const failed = await req('/api/login', { email: 'andi@student.sttcipasung.ac.id', password: 'salah-password' });
    assert.strictEqual(failed.status, 401);
  }
  const blocked = await req('/api/login', { email: 'andi@student.sttcipasung.ac.id', password: 'anggota123' });
  assert.strictEqual(blocked.status, 429);
});

test('FR-USR-04 frontend login email kampus dan dialog kata sandi awal', () => {
  const frontend = fs.readFileSync(path.join(__dirname, '..', 'frontend', 'app.js'), 'utf8');
  assert.match(frontend, /Email kampus \/ nama pengguna petugas/);
  assert.match(frontend, /Kata sandi SiPustaka/);
  assert.match(frontend, /Akun anggota siap/);
  assert.match(frontend, /Salin data akun/);
  assert.doesNotMatch(frontend, /Masuk dengan Google/);
});

test('FR-USR-04 petugas dan anggota dapat mengatur kata sandi sendiri', async (t) => {
  const { req } = await startApp(t, 'kampus');
  const staff = (await req('/api/login', { username: 'petugas', password: 'petugas123' })).body.token;
  const reset = await req('/api/members/A1/account', { password: 'buku2026' }, staff);
  assert.strictEqual(reset.status, 200);
  const login = await req('/api/login', { email: 'andi@student.sttcipasung.ac.id', password: 'buku2026' });
  assert.strictEqual(login.status, 200);

  const changed = await req('/api/me/password', {
    currentPassword: 'buku2026', newPassword: 'pinjam2026', confirmPassword: 'pinjam2026',
  }, login.body.token);
  assert.strictEqual(changed.status, 200);
  const relogin = await req('/api/login', { email: 'andi@student.sttcipasung.ac.id', password: 'pinjam2026' });
  assert.strictEqual(relogin.status, 200);
});

test('FR-USR-04 frontend menyediakan atur kata sandi sendiri', () => {
  const frontend = fs.readFileSync(path.join(__dirname, '..', 'frontend', 'app.js'), 'utf8');
  assert.match(frontend, /Atur kata sandi anggota/);
  assert.match(frontend, /Kata sandi baru buatan sendiri/);
  assert.match(frontend, /Ganti kata sandi SiPustaka/);
});

test('FR-ANG-01 anggota tidak memakai nomor kartu', () => {
  const frontend = fs.readFileSync(path.join(__dirname, '..', 'frontend', 'app.js'), 'utf8');
  const schema = fs.readFileSync(path.join(__dirname, '..', 'backend', 'src', 'schema.sql'), 'utf8');
  assert.doesNotMatch(frontend, /Nomor kartu|kartu anggota/);
  assert.doesNotMatch(schema, /\bcard\b/);
});

test('audit: akun awal tidak menimpa kata sandi setelah restart dan sesi lama dibatalkan', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sipustaka-audit-'));
  const dbFile = path.join(dir, 'kampus.db');
  let app = createApp(loadProduct(path.join(__dirname, '..', 'backend/config/products/kampus.json')), { dbFile });
  await new Promise((resolve) => app.listen(0, resolve));
  const base = `http://127.0.0.1:${app.address().port}`;
  const call = async (route, body, token) => {
    const response = await fetch(`${base}/api/${route}`, {
      method: body ? 'POST' : 'GET',
      headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    return { status: response.status, body: await response.json() };
  };
  try {
    const first = await call('login', { email: 'andi@student.sttcipasung.ac.id', password: 'anggota123' });
    const second = await call('login', { email: 'andi@student.sttcipasung.ac.id', password: 'anggota123' });
    assert.strictEqual(first.status, 200);
    const changed = await call('me/password', {
      currentPassword: 'anggota123', newPassword: 'sandibaru123', confirmPassword: 'sandibaru123',
    }, first.body.token);
    assert.strictEqual(changed.status, 200);
    assert.strictEqual((await call('me', null, second.body.token)).status, 401);
    assert.strictEqual((await call('me', null, first.body.token)).status, 200);
  } finally {
    await new Promise((resolve) => app.close(resolve));
  }
  app = createApp(loadProduct(path.join(__dirname, '..', 'backend/config/products/kampus.json')), { dbFile });
  await new Promise((resolve) => app.listen(0, resolve));
  const base2 = `http://127.0.0.1:${app.address().port}`;
  try {
    const response = await fetch(`${base2}/api/login`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'andi@student.sttcipasung.ac.id', password: 'sandibaru123' }),
    });
    assert.strictEqual(response.status, 200);
  } finally {
    await new Promise((resolve) => app.close(resolve));
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('audit: input non-string dan reservasi batal divalidasi', async (t) => {
  const { req } = await startApp(t, 'umum');
  const staff = (await req('/api/login', { username: 'petugas', password: 'petugas123' })).body.token;
  const member = (await req('/api/login', { email: 'andi@student.sttcipasung.ac.id', password: 'anggota123' })).body.token;
  const invalid = await req('/api/books', {
    title: 123, author: 'A', type: 'buku', copies: 1, price: 1, category: 'Teknologi',
  }, staff);
  assert.strictEqual(invalid.status, 400);
  const createdBook = await req('/api/books', {
    title: 'Buku Reservasi Audit', author: 'Penguji', type: 'buku', copies: 1, price: 50000, category: 'Teknologi',
  }, staff);
  assert.strictEqual(createdBook.status, 200);
  const borrowed = await req('/api/loans', { memberId: 'A2', bookId: createdBook.body.id }, staff);
  assert.strictEqual(borrowed.status, 200);
  const unavailable = createdBook.body;
  const reservation = await req('/api/reservations', { bookId: unavailable.id }, member);
  assert.strictEqual(reservation.status, 200);
  const cancelled = await req(`/api/reservations/${reservation.body.id}/cancel`, {}, member);
  assert.strictEqual(cancelled.status, 200);
  assert.strictEqual(cancelled.body.cancelled, true);
});

test('FR-ANG-02 petugas menghapus anggota dengan pengaman kewajiban aktif', async (t) => {
  const { req } = await startApp(t, 'kampus');
  const staff = (await req('/api/login', { username: 'petugas', password: 'petugas123' })).body.token;

  const blocked = await req('/api/members/A1/delete', {}, staff);
  assert.strictEqual(blocked.status, 400);
  assert.match(blocked.body.error, /pinjaman aktif/);

  const created = await req('/api/members', {
    name: 'Anggota Hapus', email: 'hapus@student.sttcipasung.ac.id', password: 'password123',
  }, staff);
  assert.strictEqual(created.status, 200);
  const memberToken = (await req('/api/login', {
    email: 'hapus@student.sttcipasung.ac.id', password: 'password123',
  })).body.token;
  const deleted = await req(`/api/members/${created.body.id}/delete`, {}, staff);
  assert.strictEqual(deleted.status, 200);
  assert.strictEqual(deleted.body.anonymized, false);
  assert.strictEqual((await req('/api/me', null, memberToken)).status, 401);
  assert.strictEqual((await req('/api/login', {
    email: 'hapus@student.sttcipasung.ac.id', password: 'password123',
  })).status, 401);
  assert.ok(!(await req('/api/members', null, staff)).body.some((m) => m.id === created.body.id));

  const historical = await req('/api/members', {
    name: 'Anggota Riwayat', email: 'riwayat@student.sttcipasung.ac.id', password: 'password123',
  }, staff);
  const loan = await req('/api/loans', { memberId: historical.body.id, bookId: 'B3' }, staff);
  assert.strictEqual(loan.status, 200);
  assert.strictEqual((await req(`/api/loans/${loan.body.id}/return`, {}, staff)).status, 200);
  const anonymized = await req(`/api/members/${historical.body.id}/delete`, {}, staff);
  assert.strictEqual(anonymized.status, 200);
  assert.strictEqual(anonymized.body.anonymized, true);
  assert.ok(!(await req('/api/members', null, staff)).body.some((m) => m.id === historical.body.id));
  assert.strictEqual((await req('/api/login', {
    email: 'riwayat@student.sttcipasung.ac.id', password: 'password123',
  })).status, 401);
});

test('FR-USR-04 Umum memakai email pribadi, Kampus wajib email kampus', async (t) => {
  for (const product of ['umum']) {
    const { req } = await startApp(t, product);
    const staff = (await req('/api/login', { username: 'petugas', password: 'petugas123' })).body.token;
    const created = await req('/api/members', {
      name: `Anggota ${product}`, email: `anggota.${product}@gmail.com`, password: 'password123',
    }, staff);
    assert.strictEqual(created.status, 200);
    assert.strictEqual((await req('/api/login', {
      email: `anggota.${product}@gmail.com`, password: 'password123',
    })).status, 200);
  }
  const { req } = await startApp(t, 'kampus');
  const staff = (await req('/api/login', { username: 'petugas', password: 'petugas123' })).body.token;
  const rejected = await req('/api/members', {
    name: 'Anggota Gmail', email: 'anggota@gmail.com', password: 'password123',
  }, staff);
  assert.strictEqual(rejected.status, 400);
  assert.match(rejected.body.error, /email kampus/);
});

test('reservasi kedaluwarsa otomatis setelah 3 hari dan riwayat tetap terlihat', async (t) => {
  let today = '2026-12-01';
  const { req } = await startApp(t, 'umum', { today: () => today });
  const staff = (await req('/api/login', { username: 'petugas', password: 'petugas123' })).body.token;
  await req('/api/loans', { memberId: 'A3', bookId: 'B2' }, staff);
  const member = (await req('/api/login', { email: 'andi@student.sttcipasung.ac.id', password: 'anggota123' })).body.token;
  const created = await req('/api/reservations', { bookId: 'B2' }, member);
  assert.strictEqual(created.status, 200);
  assert.strictEqual(created.body.expiresAt, '2026-12-04');
  today = '2026-12-05';
  const me = await req('/api/me', null, member);
  assert.strictEqual(me.body.reservations[0].status, 'expired');
  const catalog = await req('/api/books?q=Bumi%20Manusia');
  assert.strictEqual(catalog.body[0].reserved, 0);
});

test('verifikasi email membatasi pinjam mandiri dan reset kata sandi sekali pakai', async (t) => {
  const { req } = await startApp(t, 'umum');
  const staff = (await req('/api/login', { username: 'petugas', password: 'petugas123' })).body.token;
  const created = await req('/api/members', { name: 'Baru', email: 'baru@gmail.com', password: 'password123' }, staff);
  assert.strictEqual(created.status, 200);
  assert.ok(created.body.emailVerification.previewUrl.includes('verifyToken='));
  const member = (await req('/api/login', { email: 'baru@gmail.com', password: 'password123' })).body.token;
  assert.ok(member);
  assert.strictEqual((await req('/api/borrow-requests', { bookId: 'B1' }, member)).status, 403);
  // Tanpa layanan email, petugas dapat memverifikasi manual agar anggota
  // tidak terkunci dari pinjam mandiri.
  const manual = await req('/api/members', { name: 'Manual', email: 'manual@gmail.com', password: 'password123' }, staff);
  const manualMember = (await req('/api/login', { email: 'manual@gmail.com', password: 'password123' })).body.token;
  assert.strictEqual((await req('/api/borrow-requests', { bookId: 'B4' }, manualMember)).status, 403);
  assert.strictEqual((await req(`/api/members/${manual.body.id}/verify-email`, {}, manualMember)).status, 403);
  assert.strictEqual((await req(`/api/members/${manual.body.id}/verify-email`, {}, staff)).status, 200);
  assert.strictEqual((await req('/api/borrow-requests', { bookId: 'B4' }, manualMember)).status, 200);
  const verifyToken = new URL(created.body.emailVerification.previewUrl).searchParams.get('verifyToken');
  assert.strictEqual((await req('/api/email/verify', { token: verifyToken })).status, 200);
  assert.strictEqual((await req('/api/email/verify', { token: verifyToken })).status, 400);
  assert.strictEqual((await req('/api/borrow-requests', { bookId: 'B1' }, member)).status, 200);
  const forgot = await req('/api/password/forgot', { email: 'baru@gmail.com' });
  const resetToken = new URL(forgot.body.previewUrl).searchParams.get('resetToken');
  assert.strictEqual((await req('/api/password/reset', { token: resetToken, newPassword: 'password456', confirmPassword: 'password456' })).status, 200);
  assert.strictEqual((await req('/api/login', { email: 'baru@gmail.com', password: 'password456' })).status, 200);
});

test('akun petugas pribadi dikelola admin dan petugas nonaktif tidak bisa login', async (t) => {
  const { req } = await startApp(t, 'kampus');
  const admin = (await req('/api/login', { username: 'petugas', password: 'petugas123' })).body;
  assert.strictEqual(admin.user.staffRole, 'admin');
  const created = await req('/api/staff', { name: 'Petugas Satu', email: 'satu@gmail.com', staffRole: 'petugas', password: 'password123' }, admin.token);
  assert.strictEqual(created.status, 200);
  const staff = (await req('/api/login', { email: 'satu@gmail.com', password: 'password123' })).body;
  assert.strictEqual(staff.user.name, 'Petugas Satu');
  assert.strictEqual((await req('/api/staff', null, staff.token)).status, 403);
  assert.strictEqual((await req('/api/loans', null, staff.token)).status, 200);
  await req('/api/staff/action', { username: 'satu@gmail.com', action: 'toggle-active' }, admin.token);
  assert.strictEqual((await req('/api/login', { email: 'satu@gmail.com', password: 'password123' })).status, 403);
});

test('pagination katalog, sampul ISBN, audit log, dan backup', async (t) => {
  const backupRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'sipustaka-backup-'));
  const { req } = await startApp(t, 'kampus', { backupRoot });
  const page = await req('/api/books?page=2&pageSize=12&sort=judul');
  assert.strictEqual(page.body.items.length, 12);
  assert.strictEqual(page.body.total, 42);
  assert.strictEqual(page.body.totalPages, 4);
  const atomic = await req('/api/books?q=Atomic%20Habits');
  assert.strictEqual(atomic.body[0].isbn, '9780735211292');
  assert.ok(atomic.body[0].coverUrl.includes('covers.openlibrary.org'));
  const admin = (await req('/api/login', { username: 'petugas', password: 'petugas123' })).body.token;
  await req('/api/books', { title: 'Buku Audit', author: 'Pengarang', type: 'buku', category: 'Teknologi', copies: 1, price: 1000, isbn: '9780735211292' }, admin);
  const audit = await req('/api/audit?page=1&pageSize=25', null, admin);
  assert.ok(audit.body.items.some((row) => row.action === 'tambah-buku'));
  const backup = await req('/api/backups', {}, admin);
  assert.strictEqual(backup.status, 200);
  assert.ok(fs.existsSync(path.join(backupRoot, 'backups', 'kampus', backup.body.file)));
  const backups = await req('/api/backups', null, admin);
  assert.strictEqual(backups.body.length, 1);
});
