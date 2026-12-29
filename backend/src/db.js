'use strict';
// Basis data SQLite. Tabel mengikuti model domain di docs/SRS.md bagian 3.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');

const SCHEMA = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
const COLUMNS = {
  members: ['id', 'name', 'email', 'suspendedUntil', 'clearedAt', 'deletedAt'],
  books: ['id', 'title', 'author', 'type', 'copies', 'price', 'category', 'isbn', 'coverUrl'],
  loans: ['id', 'memberId', 'bookId', 'borrowedAt', 'dueAt', 'renewals', 'returnedAt', 'lost', 'condition'],
  borrowRequests: ['id', 'memberId', 'bookId', 'requestedAt', 'expiresAt', 'status', 'fulfilledAt', 'cancelledAt'],
  reservations: ['id', 'memberId', 'bookId', 'createdAt', 'expiresAt', 'status', 'cancelledAt'],
  fines: ['id', 'memberId', 'loanId', 'kind', 'amount', 'paidAt', 'condition', 'note', 'basePrice', 'multiplier'],
};

function openDatabase(file = ':memory:') {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(SCHEMA);
  // Basis data dari versi sebelumnya belum punya kolom kategori.
  if (!db.prepare('PRAGMA table_info(books)').all().some((c) => c.name === 'category')) {
    db.exec("ALTER TABLE books ADD COLUMN category TEXT NOT NULL DEFAULT 'Lainnya'");
  }
  if (!db.prepare('PRAGMA table_info(members)').all().some((c) => c.name === 'email')) {
    db.exec('ALTER TABLE members ADD COLUMN email TEXT');
  }
  if (!db.prepare('PRAGMA table_info(members)').all().some((c) => c.name === 'deletedAt')) {
    db.exec('ALTER TABLE members ADD COLUMN deletedAt TEXT');
  }
  db.exec('CREATE UNIQUE INDEX IF NOT EXISTS members_email_unique ON members(email) WHERE email IS NOT NULL');
  if (db.prepare('PRAGMA table_info(members)').all().some((c) => c.name === 'card')) {
    db.exec(`
      PRAGMA foreign_keys = OFF;
      BEGIN;
      CREATE TABLE members_new (
        id             TEXT PRIMARY KEY,
        name           TEXT NOT NULL,
        email          TEXT UNIQUE,
        suspendedUntil TEXT,
        clearedAt      TEXT
      );
      INSERT INTO members_new (id, name, email, suspendedUntil, clearedAt)
        SELECT id, name, email, suspendedUntil, clearedAt FROM members;
      DROP TABLE members;
      ALTER TABLE members_new RENAME TO members;
      COMMIT;
      PRAGMA foreign_keys = ON;
    `);
  }
  // Samakan email login akun lama dengan email anggota; nomor kartu lama tidak lagi dipakai.
  db.exec(`UPDATE accounts
    SET email = (SELECT email FROM members WHERE members.id = accounts.memberId)
    WHERE memberId IS NOT NULL
      AND EXISTS (SELECT 1 FROM members WHERE members.id = accounts.memberId AND members.email IS NOT NULL)`);
  db.exec(`UPDATE accounts SET username = email
    WHERE memberId IS NOT NULL AND email IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM accounts other WHERE other.username = accounts.email AND other.memberId IS NOT accounts.memberId)`);
  const accountColumns = db.prepare('PRAGMA table_info(accounts)').all();
  if (!accountColumns.some((c) => c.name === 'googleSub')) {
    db.exec(`
      PRAGMA foreign_keys = OFF;
      BEGIN;
      CREATE TABLE accounts_new (
        username     TEXT PRIMARY KEY,
        passwordHash TEXT,
        role         TEXT NOT NULL CHECK (role IN ('petugas', 'anggota')),
        memberId     TEXT UNIQUE REFERENCES members(id),
        email        TEXT UNIQUE,
        googleSub    TEXT UNIQUE,
        authProvider TEXT NOT NULL DEFAULT 'password' CHECK (authProvider IN ('password', 'google'))
      );
      INSERT INTO accounts_new (username, passwordHash, role, memberId)
        SELECT username, passwordHash, role, memberId FROM accounts;
      DROP TABLE accounts;
      ALTER TABLE accounts_new RENAME TO accounts;
      COMMIT;
      PRAGMA foreign_keys = ON;
    `);
  }
  if (!db.prepare('PRAGMA table_info(loans)').all().some((c) => c.name === 'condition')) {
    db.exec('ALTER TABLE loans ADD COLUMN condition TEXT');
  }
  const fineColumns = db.prepare('PRAGMA table_info(fines)').all().map((c) => c.name);
  const fineSql = db.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'fines'").get()?.sql || '';
  if (!fineColumns.includes('condition') || !fineSql.includes("'buku hilang'")) {
    // SQLite tidak dapat mengubah CHECK lama, jadi tabel denda dibuat ulang
    // sambil mempertahankan seluruh riwayat yang sudah ada.
    db.exec(`
      PRAGMA foreign_keys = OFF;
      BEGIN;
      CREATE TABLE fines_new (
        id         TEXT PRIMARY KEY,
        memberId   TEXT NOT NULL REFERENCES members(id),
        loanId     TEXT NOT NULL REFERENCES loans(id),
        kind       TEXT NOT NULL CHECK (kind IN ('keterlambatan', 'buku hilang', 'buku rusak', 'buku hilang/rusak')),
        amount     INTEGER NOT NULL CHECK (amount > 0),
        paidAt     TEXT,
        condition  TEXT CHECK (condition IN ('hilang', 'rusak-ringan', 'rusak-sedang', 'rusak-berat')),
        note       TEXT,
        basePrice  INTEGER CHECK (basePrice IS NULL OR basePrice >= 0),
        multiplier INTEGER CHECK (multiplier IS NULL OR multiplier > 0)
      );
      INSERT INTO fines_new (id, memberId, loanId, kind, amount, paidAt)
        SELECT id, memberId, loanId, kind, amount, paidAt FROM fines;
      DROP TABLE fines;
      ALTER TABLE fines_new RENAME TO fines;
      COMMIT;
      PRAGMA foreign_keys = ON;
    `);
  }
  const cols = (table) => db.prepare(`PRAGMA table_info(${table})`).all().map((c) => c.name);
  for (const [table, column, ddl] of [
    ['books', 'isbn', 'ALTER TABLE books ADD COLUMN isbn TEXT'],
    ['books', 'coverUrl', 'ALTER TABLE books ADD COLUMN coverUrl TEXT'],
    ['accounts', 'name', 'ALTER TABLE accounts ADD COLUMN name TEXT'],
    ['accounts', 'staffRole', "ALTER TABLE accounts ADD COLUMN staffRole TEXT CHECK (staffRole IN ('admin', 'petugas'))"],
    ['accounts', 'active', 'ALTER TABLE accounts ADD COLUMN active INTEGER NOT NULL DEFAULT 1'],
    ['accounts', 'emailVerifiedAt', 'ALTER TABLE accounts ADD COLUMN emailVerifiedAt TEXT'],
  ]) if (!cols(table).includes(column)) db.exec(ddl);
  // Akun lama dianggap terverifikasi agar tidak ada yang terkunci oleh fitur baru.
  db.exec("UPDATE accounts SET emailVerifiedAt = COALESCE(emailVerifiedAt, datetime('now')) WHERE email IS NOT NULL");
  db.exec("UPDATE accounts SET name = COALESCE(name, 'Admin SiPustaka'), staffRole = COALESCE(staffRole, 'admin'), active = COALESCE(active, 1) WHERE username = 'petugas'");
  db.exec("UPDATE accounts SET staffRole = COALESCE(staffRole, 'petugas') WHERE role = 'petugas'");
  if (!cols('reservations').includes('expiresAt')) {
    db.exec(`PRAGMA foreign_keys = OFF; BEGIN;
      CREATE TABLE reservations_new (
        id TEXT PRIMARY KEY, memberId TEXT NOT NULL REFERENCES members(id),
        bookId TEXT NOT NULL REFERENCES books(id), createdAt TEXT NOT NULL,
        expiresAt TEXT, status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','cancelled','expired')),
        cancelledAt TEXT);
      INSERT INTO reservations_new (id, memberId, bookId, createdAt, expiresAt, status)
        SELECT id, memberId, bookId, createdAt, date(createdAt, '+3 days'),
          CASE WHEN date(createdAt, '+3 days') < date('now', 'localtime') THEN 'expired' ELSE 'active' END
        FROM reservations;
      DROP TABLE reservations; ALTER TABLE reservations_new RENAME TO reservations;
      COMMIT; PRAGMA foreign_keys = ON;`);
  }
  db.exec(`CREATE TABLE IF NOT EXISTS authTokens (
    id TEXT PRIMARY KEY, accountUsername TEXT NOT NULL REFERENCES accounts(username) ON DELETE CASCADE,
    purpose TEXT NOT NULL CHECK (purpose IN ('verify-email','reset-password')),
    tokenHash TEXT NOT NULL UNIQUE, createdAt TEXT NOT NULL, expiresAt TEXT NOT NULL, usedAt TEXT)`);
  db.exec(`CREATE TABLE IF NOT EXISTS auditLogs (
    id INTEGER PRIMARY KEY AUTOINCREMENT, createdAt TEXT NOT NULL, actor TEXT NOT NULL,
    role TEXT NOT NULL, action TEXT NOT NULL, entity TEXT, entityId TEXT, detail TEXT)`);
  return db;
}

/** Mengembalikan seluruh data, atau null jika basis data masih kosong. */
function loadState(db) {
  const counter = db.prepare("SELECT value FROM counters WHERE name = 'id'").get();
  if (!counter) return null;
  const state = { seq: counter.value };
  for (const table of Object.keys(COLUMNS)) {
    state[table] = db.prepare(`SELECT * FROM ${table} ORDER BY rowid`).all().map((row) => ({ ...row }));
  }
  for (const loan of state.loans) loan.lost = Boolean(loan.lost);
  return state;
}

/** Menyimpan data dalam satu transaksi: berhasil semua atau batal semua. */
function saveState(db, state) {
  db.exec('BEGIN');
  try {
    // Reservasi bisa dihapus, jadi ditulis ulang. Anggota tanpa riwayat juga
    // dapat dihapus permanen; akunnya harus dihapus lebih dulu karena FK.
    // Reservasi dibatalkan/kedaluwarsa dipertahankan sebagai riwayat.
    const memberIds = (state.members || []).map((m) => m.id);
    if (memberIds.length) {
      const marks = memberIds.map(() => '?').join(', ');
      db.prepare(`DELETE FROM accounts WHERE memberId IS NOT NULL AND memberId NOT IN (${marks})`).run(...memberIds);
      db.prepare(`DELETE FROM members WHERE id NOT IN (${marks})`).run(...memberIds);
    } else {
      db.exec('DELETE FROM accounts WHERE memberId IS NOT NULL');
      db.exec('DELETE FROM members');
    }
    for (const [table, columns] of Object.entries(COLUMNS)) {
      const updates = columns.slice(1).map((c) => `${c} = excluded.${c}`).join(', ');
      const insert = db.prepare(`INSERT INTO ${table} (${columns.join(', ')})
        VALUES (${columns.map(() => '?').join(', ')}) ON CONFLICT(id) DO UPDATE SET ${updates}`);
      for (const row of state[table] || []) {
        insert.run(...columns.map((c) => (typeof row[c] === 'boolean' ? Number(row[c]) : row[c] ?? null)));
      }
    }
    db.prepare("INSERT INTO counters (name, value) VALUES ('id', ?) ON CONFLICT(name) DO UPDATE SET value = excluded.value")
      .run(state.seq);
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

const hashPassword = (password, salt = crypto.randomBytes(16).toString('hex')) =>
  `${salt}:${crypto.scryptSync(String(password), salt, 32).toString('hex')}`;

function saveAccount(db, { username, password, role, memberId = null, email = null, name = null, staffRole = null, active = 1, emailVerifiedAt = undefined }) {
  const existingByMember = getAccountByMemberId(db, memberId);
  if (existingByMember && existingByMember.username !== username) {
    db.prepare(`UPDATE accounts SET username = ?, passwordHash = ?, role = ?, email = COALESCE(?, email),
      name = COALESCE(?, name), staffRole = COALESCE(?, staffRole), active = ?,
      emailVerifiedAt = CASE WHEN ? IS NULL THEN emailVerifiedAt ELSE ? END,
      authProvider = 'password' WHERE memberId = ?`)
      .run(username, hashPassword(password), role, email, name, staffRole, active,
        emailVerifiedAt === undefined ? null : emailVerifiedAt,
        emailVerifiedAt === undefined ? null : emailVerifiedAt, memberId);
    return;
  }
  db.prepare(`INSERT INTO accounts (username, passwordHash, role, memberId, email, name, staffRole, active, emailVerifiedAt, authProvider)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'password')
    ON CONFLICT(username) DO UPDATE SET
      passwordHash = excluded.passwordHash,
      role = excluded.role,
      memberId = excluded.memberId,
      email = COALESCE(excluded.email, accounts.email),
      name = COALESCE(excluded.name, accounts.name),
      staffRole = COALESCE(excluded.staffRole, accounts.staffRole),
      active = excluded.active,
      emailVerifiedAt = CASE WHEN excluded.emailVerifiedAt IS NULL THEN accounts.emailVerifiedAt ELSE excluded.emailVerifiedAt END`)
    .run(username, hashPassword(password), role, memberId, email, name, staffRole, active,
      emailVerifiedAt === undefined ? null : emailVerifiedAt);
}


/** Mengembalikan akun jika nama pengguna dan kata sandi cocok. */
function getAccountByUsername(db, username) {
  return db.prepare('SELECT * FROM accounts WHERE username = ?').get(String(username)) || null;
}

function getAccountByMemberId(db, memberId) {
  if (!memberId) return null;
  return db.prepare('SELECT * FROM accounts WHERE memberId = ?').get(memberId) || null;
}

function getAccountByEmail(db, email) {
  return db.prepare('SELECT * FROM accounts WHERE lower(email) = lower(?)').get(String(email)) || null;
}


function findAccount(db, identifier, password) {
  const clean = String(identifier || '').trim().toLowerCase();
  const account = clean.includes('@') ? getAccountByEmail(db, clean) : getAccountByUsername(db, clean);
  if (!account || !account.passwordHash) return null;
  const [salt] = account.passwordHash.split(':');
  const candidate = Buffer.from(hashPassword(password, salt));
  const stored = Buffer.from(account.passwordHash);
  const match = candidate.length === stored.length && crypto.timingSafeEqual(candidate, stored);
  return match ? account : null;
}

function audit(db, { actor, role, action, entity = null, entityId = null, detail = null }) {
  db.prepare('INSERT INTO auditLogs (createdAt, actor, role, action, entity, entityId, detail) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(new Date().toISOString(), String(actor || 'sistem'), String(role || 'sistem'), action, entity,
      entityId == null ? null : String(entityId), detail == null ? null : String(detail).slice(0, 500));
}
function listAudit(db, page = 1, pageSize = 25) {
  const total = db.prepare('SELECT COUNT(*) AS c FROM auditLogs').get().c;
  const items = db.prepare('SELECT * FROM auditLogs ORDER BY id DESC LIMIT ? OFFSET ?')
    .all(pageSize, (page - 1) * pageSize);
  return { items, total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) };
}
function listStaff(db) {
  return db.prepare(`SELECT username, email, name, staffRole, active, emailVerifiedAt
    FROM accounts WHERE role = 'petugas' ORDER BY staffRole DESC, name, username`).all()
    .map((row) => ({ ...row, active: Boolean(row.active) }));
}
const tokenHash = (token) => crypto.createHash('sha256').update(String(token)).digest('hex');
function createAuthToken(db, username, purpose, ttlMs) {
  const token = crypto.randomBytes(32).toString('base64url');
  const now = new Date();
  db.prepare('UPDATE authTokens SET usedAt = ? WHERE accountUsername = ? AND purpose = ? AND usedAt IS NULL')
    .run(now.toISOString(), username, purpose);
  db.prepare('INSERT INTO authTokens (id, accountUsername, purpose, tokenHash, createdAt, expiresAt) VALUES (?, ?, ?, ?, ?, ?)')
    .run(crypto.randomUUID(), username, purpose, tokenHash(token), now.toISOString(),
      new Date(now.getTime() + ttlMs).toISOString());
  return token;
}
function consumeAuthToken(db, token, purpose) {
  if (!token || typeof token !== 'string') return null;
  const row = db.prepare('SELECT * FROM authTokens WHERE tokenHash = ? AND purpose = ?').get(tokenHash(token), purpose);
  if (!row || row.usedAt || row.expiresAt <= new Date().toISOString()) return null;
  db.prepare('UPDATE authTokens SET usedAt = ? WHERE id = ?').run(new Date().toISOString(), row.id);
  return getAccountByUsername(db, row.accountUsername);
}
module.exports = { openDatabase, loadState, saveState, saveAccount, findAccount, getAccountByUsername,
  getAccountByMemberId, getAccountByEmail, audit, listAudit, listStaff, createAuthToken, consumeAuthToken, hashPassword };
