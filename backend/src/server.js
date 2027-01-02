'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { loadProduct } = require('./features');
const { Library, RuleError, todayJakarta } = require('./library');
const { seed } = require('./seed');
const { openDatabase, loadState, saveState, saveAccount, findAccount, getAccountByUsername,
  getAccountByMemberId, getAccountByEmail, audit, listAudit, listStaff, createAuthToken, consumeAuthToken } = require('./db');
const { sendEmail, emailConfigured } = require('./email');
const { listBackups, createBackup, maybeBackup } = require('./backup');

const ROOT = path.join(__dirname, '..', '..');
const STATIC = {
  '/': ['index.html', 'text/html'],
  '/app.js': ['app.js', 'text/javascript'],
  '/style.css': ['style.css', 'text/css'],
};
// Akun demo. Kata sandi lokal hanya untuk demo/pengembangan; pada produksi
// kata sandi wajib diatur lewat variabel lingkungan/secret, bukan nilai bawaan.
function demoPassword(envName, localFallback) {
  if (process.env[envName]) return process.env[envName];
  if (process.env.NODE_ENV === 'production') {
    throw new Error(`${envName} wajib diatur pada lingkungan produksi`);
  }
  return localFallback;
}
const ACCOUNTS = [
  { username: 'petugas', role: 'petugas', name: 'Admin SiPustaka', staffRole: 'admin', password: demoPassword('PETUGAS_PASSWORD', 'petugas123') },
  { username: 'andi@student.sttcipasung.ac.id', email: 'andi@student.sttcipasung.ac.id', role: 'anggota', memberId: 'A1', emailVerifiedAt: new Date().toISOString(), password: demoPassword('ANGGOTA_PASSWORD', 'anggota123') },
];
const DEFAULT_SESSION_TTL_MS = 8 * 60 * 60 * 1000;

function createApp(product, { state, dbFile, today, sessionTtlMs = DEFAULT_SESSION_TTL_MS, backupRoot = ROOT } = {}) {
  const db = openDatabase(dbFile);
  let data = state || loadState(db);
  if (!data) data = seed(todayJakarta());
  saveState(db, data);
  for (const account of ACCOUNTS) {
    // Akun awal hanya dibuat sekali. Restart tidak boleh menimpa email/kata
    // sandi yang sudah diganti pengguna atau petugas.
    const exists = account.memberId
      ? getAccountByMemberId(db, account.memberId)
      : getAccountByUsername(db, account.username);
    if (!exists && (!account.memberId || data.members.some((m) => m.id === account.memberId && !m.deletedAt))) {
      saveAccount(db, account);
    }
  }
  const lib = new Library(product, data, today, () => saveState(db, data));
  let backupTimer = null;
  if (dbFile && dbFile !== ':memory:') {
    try { maybeBackup(db, backupRoot, product.id); } catch (e) { console.error('Backup awal gagal', e); }
    const hours = Math.max(1, Number(process.env.BACKUP_INTERVAL_HOURS) || 24);
    backupTimer = setInterval(() => {
      try { maybeBackup(db, backupRoot, product.id); } catch (e) { console.error('Backup berkala gagal', e); }
    }, hours * 3600000);
    backupTimer.unref();
  }
  const sessions = new Map();
  const loginAttempts = new Map();
  const memberEmailDomain = product.memberEmailDomain ? (process.env.MEMBER_EMAIL_DOMAIN || product.memberEmailDomain).toLowerCase() : null;

  function createSession(account) {
    const token = crypto.randomBytes(24).toString('hex');
    if (sessions.size >= 1000) sessions.delete(sessions.keys().next().value);
    const user = { username: account.username, role: account.role, memberId: account.memberId,
      name: account.name || null, staffRole: account.staffRole || null,
      email: account.email || null, emailVerified: Boolean(account.emailVerifiedAt) };
    sessions.set(token, { ...user, expiresAt: Date.now() + sessionTtlMs });
    return { token, role: account.role, user };
  }

  function validateMemberEmail(email, { required = true } = {}) {
    const clean = String(email || '').trim().toLowerCase();
    if (!clean) {
      if (required) throw new RuleError(memberEmailDomain ? `Email kampus @${memberEmailDomain} wajib diisi` : 'Email anggota wajib diisi');
      return null;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) throw new RuleError(memberEmailDomain ? 'Email kampus tidak valid' : 'Email anggota tidak valid');
    if (memberEmailDomain && !clean.endsWith(`@${memberEmailDomain}`)) {
      throw new RuleError(`Anggota wajib memakai email kampus @${memberEmailDomain}`);
    }
    return clean;
  }

  function readBody(req) {
    return new Promise((resolve, reject) => {
      let raw = '';
      let tooLarge = false;
      req.on('data', (chunk) => {
        if (tooLarge) return;
        raw += chunk;
        if (raw.length > 10000) {
          tooLarge = true;
          raw = '';
        }
      });
      req.on('end', () => {
        if (tooLarge) {
          reject(new RuleError('Permintaan terlalu besar', 413));
          return;
        }
        try {
          const parsed = raw ? JSON.parse(raw) : {};
          if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error();
          resolve(parsed);
        } catch {
          reject(new RuleError('JSON tidak valid'));
        }
      });
    });
  }

  function bearerToken(req) {
    return (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  }

  function auth(req, ...roles) {
    const token = bearerToken(req);
    const user = sessions.get(token);
    if (!user) throw new RuleError('Silakan login', 401);
    if (user.expiresAt <= Date.now()) {
      sessions.delete(token);
      throw new RuleError('Sesi berakhir, silakan login lagi', 401);
    }
    if (roles.length && !roles.includes(user.role)) throw new RuleError('Akses ditolak', 403);
    return user;
  }

  function initialPassword(value) {
    if (value === undefined || value === null || value === '') {
      return { password: crypto.randomBytes(9).toString('base64url'), generated: true };
    }
    if (typeof value !== 'string' || value.length < 8) {
      throw new RuleError('Kata sandi SiPustaka minimal 8 karakter');
    }
    if (value.length > 128) throw new RuleError('Kata sandi SiPustaka maksimal 128 karakter');
    return { password: value, generated: false };
  }

  // Membuat atau mengatur ulang akun portal untuk satu anggota.
  // Username login anggota memakai email.
  function ensureMemberAccount(member, passwordValue) {
    const existingByMember = getAccountByMemberId(db, member.id);
    const username = member.email || (existingByMember ? existingByMember.username : member.id);
    const existingByUsername = getAccountByUsername(db, username);
    if (existingByUsername && existingByUsername.memberId !== member.id) {
      throw new RuleError('Nama pengguna akun sudah dipakai', 409);
    }
    const { password, generated } = initialPassword(passwordValue);
    saveAccount(db, { username, password, role: 'anggota', memberId: member.id, email: member.email || null,
      emailVerifiedAt: existingByMember ? undefined : '' });
    if (existingByMember) revokeMemberSessions(member.id);
    return generated ? { username, email: member.email || null, initialPassword: password } : { username, email: member.email || null };
  }

  function revokeMemberSessions(memberId, exceptToken = null) {
    for (const [token, session] of sessions) {
      if (session.memberId === memberId && token !== exceptToken) sessions.delete(token);
    }
  }

  const actorOf = (user) => user ? (user.name || user.email || user.username || user.memberId || user.role) : 'sistem';
  const log = (user, action, entity, entityId, detail) =>
    audit(db, { actor: actorOf(user), role: user?.staffRole || user?.role || 'sistem', action, entity, entityId, detail });
  function requireVerifiedMember(user) {
    const account = getAccountByMemberId(db, user.memberId);
    if (account && !account.emailVerifiedAt) {
      throw new RuleError('Email belum terverifikasi. Hubungi petugas perpustakaan di +62 822-9553-3585 untuk verifikasi email.', 403);
    }
  }
  function baseUrl(req) {
    return (process.env.APP_BASE_URL || `http://${req.headers.host || 'localhost'}`).replace(/\/$/, '');
  }
  async function issueEmailToken(req, account, purpose) {
    const ttl = purpose === 'verify-email' ? 24 * 3600000 : 3600000;
    const token = createAuthToken(db, account.username, purpose, ttl);
    const param = purpose === 'verify-email' ? 'verifyToken' : 'resetToken';
    const link = `${baseUrl(req)}/?${param}=${token}`;
    const subject = purpose === 'verify-email' ? 'Verifikasi email SiPustaka' : 'Reset kata sandi SiPustaka';
    const text = purpose === 'verify-email'
      ? `Halo, verifikasi email SiPustaka kamu lewat tautan ini (berlaku 24 jam): ${link}`
      : `Halo, atur kata sandi SiPustaka baru lewat tautan ini (berlaku 1 jam): ${link}`;
    let sent = false;
    try { sent = (await sendEmail({ to: account.email, subject, text })).sent; }
    catch (error) { console.error(error); }
    const result = { sent, configured: emailConfigured() };
    if (!sent && process.env.NODE_ENV !== 'production') result.previewUrl = link;
    if (!sent && process.env.NODE_ENV === 'production') {
      result.message = 'Email belum dapat dikirim. Hubungi petugas perpustakaan.';
    }
    return result;
  }
  function revokeUserSessions(username, exceptToken = null) {
    for (const [token, session] of sessions) {
      if (session.username === username && token !== exceptToken) sessions.delete(token);
    }
  }
  const staff = (fn) => (ctx) => {
    ctx.user = auth(ctx.req, 'petugas');
    return fn(ctx);
  };
  const admin = (fn) => (ctx) => {
    ctx.user = auth(ctx.req, 'petugas');
    if (ctx.user.staffRole !== 'admin') throw new RuleError('Hanya admin yang dapat melakukan ini', 403);
    return fn(ctx);
  };

  const routes = {
    'GET /api/product': () => ({
      id: product.id, name: product.name, features: product.features,
      loanDays: product.loanDays, maxTitles: product.maxTitles,
      finePerDay: product.finePerDay, maxRenewals: product.maxRenewals,
      lostMultiplier: product.lostMultiplier,
      damagedHeavyMultiplier: product.damagedHeavyMultiplier,
      damagedMediumMultiplier: product.damagedMediumMultiplier,
      damagedLightMaxMultiplier: product.damagedLightMaxMultiplier,
      memberEmailDomain,
      showDemoCredentials: process.env.NODE_ENV !== 'production', emailConfigured: emailConfigured(),
    }),
    'GET /api/books': ({ url }) => lib.catalog(url.searchParams.get('q') || '', url.searchParams.get('category') || '', {
      page: url.searchParams.get('page'), pageSize: url.searchParams.get('pageSize'),
      sort: url.searchParams.get('sort') || 'populer',
      availableOnly: url.searchParams.get('availableOnly') === '1',
    }),
    'POST /api/login': ({ req, body }) => {
      const identifier = String(body.email || body.username || '').trim().toLowerCase();
      const attemptKey = `${req.socket.remoteAddress || 'local'}:${identifier}`;
      const now = Date.now();
      const attempts = (loginAttempts.get(attemptKey) || []).filter((time) => now - time < 15 * 60 * 1000);
      if (attempts.length >= 5) {
        throw new RuleError('Terlalu banyak percobaan login gagal. Coba lagi setelah 15 menit.', 429);
      }
      const account = findAccount(db, identifier, body.password);
      if (!account || (account.role === 'anggota' && !identifier.includes('@'))) {
        attempts.push(now);
        loginAttempts.set(attemptKey, attempts);
        throw new RuleError(!identifier.includes('@') && identifier !== 'petugas'
          ? (memberEmailDomain ? 'Anggota wajib login memakai email kampus dan kata sandi SiPustaka' : 'Anggota wajib login memakai email dan kata sandi SiPustaka')
          : 'Email/nama pengguna atau kata sandi salah', 401);
      }
      if (account.role === 'anggota' && memberEmailDomain && !identifier.endsWith(`@${memberEmailDomain}`)) {
        attempts.push(now);
        loginAttempts.set(attemptKey, attempts);
        throw new RuleError(`Anggota Kampus wajib memakai email @${memberEmailDomain}`, 403);
      }
      if (account.role === 'anggota' && !product.has('pinjamMandiri') && !product.has('portalAnggota')) {
        throw new RuleError('Produk ini tidak memiliki akun anggota', 403);
      }
      if (account.role === 'petugas' && account.active === 0) {
        throw new RuleError('Akun petugas nonaktif. Hubungi admin.', 403);
      }
      loginAttempts.delete(attemptKey);
      const session = createSession(account);
      log(session.user, 'login', 'account', account.username, `Login ${account.role}`);
      return session;
    },
    'POST /api/logout': ({ req }) => {
      const user = auth(req);
      log(user, 'logout', 'account', user.username, 'Keluar');
      sessions.delete(bearerToken(req));
      return { ok: true };
    },
    'POST /api/books': staff(({ body, user }) => {
      const book = lib.addBook(body);
      log(user, 'tambah-buku', 'book', book.id, book.title);
      return book;
    }),
    'GET /api/members': staff(() => data.members.filter((m) => !m.deletedAt).map((m) => ({
      ...m, emailVerified: Boolean(getAccountByMemberId(db, m.id)?.emailVerifiedAt),
    }))),
    'POST /api/members': staff(async ({ req, body, user }) => {
      const email = validateMemberEmail(body.email, { required: true });
      initialPassword(body.password);
      const conflict = getAccountByUsername(db, email) || getAccountByEmail(db, email);
      if (conflict) throw new RuleError('Email sudah dipakai akun lain', 409);
      const member = lib.addMember({ ...body, email });
      const account = ensureMemberAccount(member, body.password);
      const emailVerification = await issueEmailToken(req, getAccountByMemberId(db, member.id), 'verify-email');
      log(user, 'daftar-anggota', 'member', member.id, `${member.name} <${email}>`);
      return { ...member, emailVerified: false, account, emailVerification };
    }),
    'POST /api/members/:id/account': staff(({ id, body, user }) => {
      const member = lib.member(id);
      const account = ensureMemberAccount(member, body.password);
      log(user, 'atur-kata-sandi-anggota', 'member', id, member.name);
      return { member, account };
    }),
    'GET /api/loans': staff(() => lib.activeLoans().map((l) => lib.describe(l))),
    'GET /api/borrow-requests': staff(() => lib.pendingRequests().map((r) => lib.describe(r))),
    'POST /api/borrow-requests': ({ req, body }) => {
      const user = auth(req, 'anggota');
      requireVerifiedMember(user);
      const request = lib.requestBorrow(user.memberId, body.bookId);
      log(user, 'pengajuan-pinjam', 'borrowRequest', request.id, lib.book(body.bookId).title);
      return request;
    },
    'POST /api/borrow-requests/:id/fulfill': staff(({ id, user }) => {
      const result = lib.fulfillBorrowRequest(id);
      log(user, 'serahkan-buku', 'loan', result.loan.id, lib.describe(result.loan).title);
      return result;
    }),
    'POST /api/borrow-requests/:id/cancel': ({ req, id }) => {
      const user = auth(req);
      const result = lib.cancelBorrowRequest(id, user.role === 'anggota' ? user.memberId : null);
      log(user, 'batal-pengajuan-pinjam', 'borrowRequest', id, lib.book(result.bookId).title);
      return result;
    },
    'POST /api/loans': staff(({ body, user }) => {
      const loan = lib.borrow(body);
      log(user, 'pinjam', 'loan', loan.id, lib.describe(loan).title);
      return loan;
    }),
    'POST /api/loans/:id/return': staff(({ id, user }) => {
      const result = lib.returnBook(id);
      log(user, 'kembali', 'loan', id, lib.describe(result.loan).title);
      return result;
    }),
    'POST /api/loans/:id/lost': staff(({ id, body, user }) => {
      const result = lib.reportLost(id, body);
      log(user, 'hilang-rusak', 'loan', id, `${body.condition}: ${lib.describe(result.loan).title}`);
      return result;
    }),
    'POST /api/loans/:id/renew': ({ req, id }) => {
      lib.need('perpanjangan');
      const user = auth(req);
      const loan = lib.renew(id, user.memberId);
      log(user, 'perpanjang', 'loan', id, lib.describe(loan).title);
      return loan;
    },
    'GET /api/fines': staff(() => {
      if (!product.has('dendaKeterlambatan') && !product.has('gantiBuku')) {
        throw new RuleError('Fitur ini tidak tersedia pada produk ini', 404);
      }
      return data.fines.filter((f) => !f.paidAt).map((f) => lib.describe(f));
    }),
    'POST /api/fines/:id/pay': staff(({ id, user }) => {
      const fine = lib.payFine(id);
      log(user, 'bayar-denda', 'fine', id, `${fine.kind} ${fine.amount}`);
      return fine;
    }),
    'GET /api/billing': staff(() => lib.billing()),
    'POST /api/members/:id/email': staff(async ({ req, id, body, user }) => {
      const member = lib.member(id);
      const email = validateMemberEmail(body.email, { required: true });
      if (data.members.some((item) => item.id !== id && item.email?.toLowerCase() === email)) {
        throw new RuleError('Email anggota sudah terdaftar', 409);
      }
      const emailAccount = getAccountByEmail(db, email);
      if (emailAccount && emailAccount.memberId !== id) throw new RuleError('Email sudah dipakai akun lain', 409);
      member.email = email;
      saveState(db, data);
      const account = getAccountByMemberId(db, id);
      let emailVerification = null;
      if (account) {
        db.prepare('UPDATE accounts SET username = ?, email = ?, emailVerifiedAt = NULL WHERE memberId = ?').run(email, email, id);
        emailVerification = await issueEmailToken(req, getAccountByMemberId(db, id), 'verify-email');
      }
      log(user, 'ubah-email-anggota', 'member', id, email);
      return { member, emailVerified: false, emailVerification };
    }),
    // Verifikasi manual oleh petugas: jalan keluar bila layanan email
    // (Resend) belum dikonfigurasi sehingga tautan verifikasi tidak terkirim
    // dan anggota terkunci dari pinjam mandiri/reservasi. Petugas memastikan
    // identitas anggota secara langsung sebelum menandai terverifikasi.
    'POST /api/members/:id/verify-email': staff(({ id, user }) => {
      const member = lib.member(id);
      const account = getAccountByMemberId(db, id);
      if (!account) throw new RuleError('Akun anggota tidak ditemukan', 404);
      if (!account.emailVerifiedAt) {
        db.prepare('UPDATE accounts SET emailVerifiedAt = ? WHERE memberId = ?')
          .run(new Date().toISOString(), id);
        log(user, 'verifikasi-email-manual', 'member', id, `${member.name} <${member.email || account.email || '-'}>`);
      }
      return { member, emailVerified: true };
    }),
    'POST /api/members/:id/clearance': staff(({ id, user }) => {
      const result = lib.clearance(id);
      log(user, 'bebas-pinjam', 'member', id, result.member.name);
      return result;
    }),
    'POST /api/members/:id/delete': staff(({ id, user }) => {
      const name = lib.member(id).name;
      const result = lib.deleteMember(id);
      db.prepare('DELETE FROM accounts WHERE memberId = ?').run(id);
      revokeMemberSessions(id);
      log(user, 'hapus-anggota', 'member', id, name);
      return result;
    }),
    'GET /api/stats': staff(() => lib.stats()),
    'GET /api/me': ({ req }) => {
      if (!product.has('pinjamMandiri') && !product.has('portalAnggota')) {
        throw new RuleError('Fitur ini tidak tersedia pada produk ini', 404);
      }
      const { memberId } = auth(req, 'anggota');
      const account = getAccountByMemberId(db, memberId);
      return {
        member: { ...lib.member(memberId), emailVerified: Boolean(account?.emailVerifiedAt) },
        loans: lib.activeLoans({ memberId }).map((l) => lib.describe(l)),
        fines: lib.unpaid(memberId).map((f) => lib.describe(f)),
        borrowRequests: lib.pendingRequests({ memberId }).map((r) => lib.describe(r)),
        reservations: data.reservations.filter((r) => r.memberId === memberId).map((r) => lib.describe(r)),
      };
    },
    'POST /api/me/password': ({ req, body }) => {
      const user = auth(req, 'anggota', 'petugas');
      const account = user.role === 'petugas'
        ? getAccountByUsername(db, user.username)
        : getAccountByMemberId(db, user.memberId);
      if (!account) throw new RuleError('Akun tidak ditemukan', 404);
      const member = user.role === 'anggota' ? lib.member(user.memberId) : null;
      const identifier = account.email || member?.email || account.username;
      if (!findAccount(db, identifier, body.currentPassword)) {
        throw new RuleError('Kata sandi saat ini salah', 401);
      }
      if (body.newPassword !== body.confirmPassword) throw new RuleError('Konfirmasi kata sandi baru tidak sama');
      initialPassword(body.newPassword);
      saveAccount(db, {
        username: account.username, password: body.newPassword,
        role: account.role, memberId: account.memberId || null,
        email: account.email || member?.email || null,
        name: account.name || null, staffRole: account.staffRole || null,
        active: account.active,
      });
      if (user.role === 'anggota') revokeMemberSessions(user.memberId, bearerToken(req));
      log(user, 'ganti-kata-sandi-sendiri', account.role, account.username, account.name || member?.name || account.username);
      return { ok: true };
    },
    'GET /api/reservations': staff(() => lib.allReservations().map((r) => lib.describe(r))),
    'POST /api/reservations': ({ req, body }) => {
      lib.need('reservasi');
      const user = auth(req, 'anggota');
      requireVerifiedMember(user);
      const reservation = lib.reserve(user.memberId, body.bookId);
      log(user, 'reservasi', 'reservation', reservation.id, lib.book(body.bookId).title);
      return reservation;
    },
    'POST /api/reservations/:id/fulfill': staff(({ id, user }) => {
      const result = lib.fulfillReservation(id);
      log(user, 'serahkan-reservasi', 'reservation', id, lib.book(result.loan.bookId).title);
      return result;
    }),
    'POST /api/reservations/:id/cancel': ({ req, id }) => {
      lib.need('reservasi');
      const user = auth(req, 'anggota');
      const reservation = lib.cancelReservation(id, user.memberId);
      log(user, 'batal-reservasi', 'reservation', id, lib.book(reservation.bookId).title);
      return reservation;
    },
    'POST /api/email/verify': ({ body }) => {
      const account = consumeAuthToken(db, body.token, 'verify-email');
      if (!account) throw new RuleError('Tautan verifikasi tidak valid atau sudah kedaluwarsa', 400);
      db.prepare('UPDATE accounts SET emailVerifiedAt = ? WHERE username = ?').run(new Date().toISOString(), account.username);
      log({ username: account.username, name: account.name, email: account.email, role: account.role },
        'verifikasi-email', 'account', account.username, account.email);
      return { ok: true, email: account.email };
    },
    'POST /api/email/resend': async ({ req, body }) => {
      let account = null;
      try {
        const user = auth(req, 'anggota');
        account = getAccountByMemberId(db, user.memberId);
      } catch {
        const email = String(body.email || '').trim().toLowerCase();
        account = email ? getAccountByEmail(db, email) : null;
      }
      if (!account || account.emailVerifiedAt) return { ok: true, sent: false };
      const result = await issueEmailToken(req, account, 'verify-email');
      return { ok: true, ...result };
    },
    'POST /api/password/forgot': async ({ req, body }) => {
      const email = String(body.email || '').trim().toLowerCase();
      const account = email ? getAccountByEmail(db, email) : null;
      if (!account || (account.role === 'petugas' && account.active === 0)) return { ok: true, sent: false };
      const result = await issueEmailToken(req, account, 'reset-password');
      log({ username: account.username, email: account.email, role: account.role },
        'minta-reset-kata-sandi', 'account', account.username, account.email);
      return { ok: true, ...result };
    },
    'POST /api/password/reset': ({ body }) => {
      initialPassword(body.newPassword);
      if (body.newPassword !== body.confirmPassword) throw new RuleError('Konfirmasi kata sandi baru tidak sama');
      const account = consumeAuthToken(db, body.token, 'reset-password');
      if (!account) throw new RuleError('Tautan reset tidak valid atau sudah kedaluwarsa', 400);
      saveAccount(db, { username: account.username, password: body.newPassword, role: account.role,
        memberId: account.memberId, email: account.email, name: account.name, staffRole: account.staffRole,
        active: account.active });
      revokeUserSessions(account.username);
      if (account.memberId) revokeMemberSessions(account.memberId);
      log({ username: account.username, email: account.email, role: account.role },
        'reset-kata-sandi', 'account', account.username, account.email);
      return { ok: true };
    },
    'GET /api/staff': admin(() => listStaff(db)),
    'POST /api/staff': admin(async ({ req, body, user }) => {
      const name = String(body.name || '').trim();
      const email = String(body.email || '').trim().toLowerCase();
      if (!name || name.length > 120) throw new RuleError('Nama petugas wajib diisi');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new RuleError('Email petugas tidak valid');
      if (!['admin', 'petugas'].includes(body.staffRole)) throw new RuleError('Peran petugas tidak dikenal');
      initialPassword(body.password);
      if (getAccountByEmail(db, email) || getAccountByUsername(db, email)) throw new RuleError('Email sudah dipakai akun lain', 409);
      saveAccount(db, { username: email, password: body.password, role: 'petugas', email, name,
        staffRole: body.staffRole, active: 1, emailVerifiedAt: '' });
      const emailVerification = await issueEmailToken(req, getAccountByUsername(db, email), 'verify-email');
      log(user, 'tambah-petugas', 'account', email, `${name} (${body.staffRole})`);
      return { staff: listStaff(db).find((x) => x.username === email), emailVerification };
    }),
    'POST /api/staff/action': admin(({ body, user }) => {
      const target = getAccountByUsername(db, String(body.username || ''));
      if (!target || target.role !== 'petugas') throw new RuleError('Akun petugas tidak ditemukan', 404);
      if (body.action === 'toggle-active') {
        if (target.username === user.username) throw new RuleError('Admin tidak dapat menonaktifkan akunnya sendiri');
        const active = target.active ? 0 : 1;
        db.prepare('UPDATE accounts SET active = ? WHERE username = ?').run(active, target.username);
        if (!active) revokeUserSessions(target.username);
        log(user, active ? 'aktifkan-petugas' : 'nonaktifkan-petugas', 'account', target.username, target.name);
      } else if (body.action === 'reset-password') {
        initialPassword(body.password);
        saveAccount(db, { username: target.username, password: body.password, role: 'petugas',
          email: target.email, name: target.name, staffRole: target.staffRole, active: target.active });
        revokeUserSessions(target.username);
        log(user, 'reset-kata-sandi-petugas', 'account', target.username, target.name);
      } else if (body.action === 'set-role') {
        if (!['admin', 'petugas'].includes(body.staffRole)) throw new RuleError('Peran petugas tidak dikenal');
        if (target.username === user.username && body.staffRole !== 'admin') throw new RuleError('Admin tidak dapat menurunkan perannya sendiri');
        db.prepare('UPDATE accounts SET staffRole = ? WHERE username = ?').run(body.staffRole, target.username);
        log(user, 'ubah-peran-petugas', 'account', target.username, body.staffRole);
      } else throw new RuleError('Aksi petugas tidak dikenal');
      return { staff: listStaff(db) };
    }),
    'GET /api/audit': staff(({ url }) => listAudit(db,
      Math.max(1, Number(url.searchParams.get('page')) || 1),
      Math.min(100, Math.max(1, Number(url.searchParams.get('pageSize')) || 25)))),
    'GET /api/backups': admin(() => listBackups(backupRoot, product.id)),
    'POST /api/backups': admin(({ user }) => {
      const result = createBackup(db, backupRoot, product.id);
      log(user, 'backup-database', 'backup', result.file, `${result.size} byte`);
      return result;
    }),
  };

  const server = http.createServer(async (req, res) => {
    const send = (status, type, content) => {
      res.writeHead(status, {
        'Content-Type': `${type}; charset=utf-8`,
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "default-src 'self'; img-src 'self' data: https:; connect-src 'self' https://openlibrary.org",
      });
      res.end(content);
    };
    const json = (status, value) => send(status, 'application/json', JSON.stringify(value));
    try {
      const url = new URL(req.url, 'http://localhost');
      if (req.method === 'GET' && Object.hasOwn(STATIC, url.pathname)) {
        const [file, type] = STATIC[url.pathname];
        return send(200, type, fs.readFileSync(path.join(ROOT, 'frontend', file)));
      }
      const match = url.pathname.match(/^\/api\/(loans|fines|members|borrow-requests|reservations)\/([A-Z]\d+)\/([\w-]+)$/);
      const key = match ? `${req.method} /api/${match[1]}/:id/${match[3]}` : `${req.method} ${url.pathname}`;
      if (!Object.hasOwn(routes, key)) throw new RuleError('Tidak ditemukan', 404);
      const body = req.method === 'POST' ? await readBody(req) : {};
      return json(200, await routes[key]({ req, url, body, id: match && match[2] }));
    } catch (error) {
      if (error instanceof RuleError) return json(error.status, { error: error.message });
      console.error(error);
      return json(500, { error: 'Kesalahan server' });
    }
  });
  server.on('close', () => { if (backupTimer) clearInterval(backupTimer); db.close(); });
  return server;
}

if (require.main === module) {
  const config = process.env.PRODUCT_CONFIG || 'backend/config/products/kampus.json';
  const product = loadProduct(path.resolve(ROOT, config));
  const port = Number(process.env.PORT) || 3000;
  const dbFile = process.env.DB_FILE || path.join(ROOT, 'data', `${product.id}.db`);
  createApp(product, { dbFile }).listen(port, () => console.log(`${product.name} di http://localhost:${port} (database: ${dbFile})`));
}

module.exports = { createApp };
