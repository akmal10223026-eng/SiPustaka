-- Skema basis data SiPustaka (SQLite). Tanggal disimpan sebagai teks YYYY-MM-DD.
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS members (
  id             TEXT PRIMARY KEY,
  name           TEXT NOT NULL,
  email          TEXT UNIQUE,
  suspendedUntil TEXT,
  clearedAt      TEXT,
  deletedAt      TEXT
);

CREATE TABLE IF NOT EXISTS accounts (
  username     TEXT PRIMARY KEY,
  passwordHash TEXT,
  role         TEXT NOT NULL CHECK (role IN ('petugas', 'anggota')),
  memberId     TEXT UNIQUE REFERENCES members(id),
  email        TEXT UNIQUE,
  name         TEXT,
  staffRole    TEXT CHECK (staffRole IN ('admin', 'petugas')),
  active       INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
  emailVerifiedAt TEXT,
  googleSub    TEXT UNIQUE,
  authProvider TEXT NOT NULL DEFAULT 'password' CHECK (authProvider IN ('password', 'google'))
);

CREATE TABLE IF NOT EXISTS books (
  id     TEXT PRIMARY KEY,
  title  TEXT NOT NULL,
  author TEXT NOT NULL,
  type   TEXT NOT NULL CHECK (type IN ('buku', 'referensi', 'skripsi', 'majalah', 'jurnal')),
  copies INTEGER NOT NULL CHECK (copies >= 0),
  price  INTEGER NOT NULL CHECK (price >= 0),
  category TEXT NOT NULL DEFAULT 'Lainnya',
  isbn   TEXT,
  coverUrl TEXT
);

CREATE TABLE IF NOT EXISTS loans (
  id         TEXT PRIMARY KEY,
  memberId   TEXT NOT NULL REFERENCES members(id),
  bookId     TEXT NOT NULL REFERENCES books(id),
  borrowedAt TEXT NOT NULL,
  dueAt      TEXT NOT NULL,
  renewals   INTEGER NOT NULL DEFAULT 0 CHECK (renewals >= 0),
  returnedAt TEXT,
  lost       INTEGER NOT NULL DEFAULT 0 CHECK (lost IN (0, 1)),
  condition  TEXT CHECK (condition IN ('hilang', 'rusak-ringan', 'rusak-sedang', 'rusak-berat'))
);

CREATE TABLE IF NOT EXISTS borrowRequests (
  id          TEXT PRIMARY KEY,
  memberId    TEXT NOT NULL REFERENCES members(id),
  bookId      TEXT NOT NULL REFERENCES books(id),
  requestedAt TEXT NOT NULL,
  expiresAt   TEXT NOT NULL,
  status      TEXT NOT NULL CHECK (status IN ('pending', 'fulfilled', 'cancelled')),
  fulfilledAt TEXT,
  cancelledAt TEXT
);

CREATE TABLE IF NOT EXISTS reservations (
  id          TEXT PRIMARY KEY,
  memberId    TEXT NOT NULL REFERENCES members(id),
  bookId      TEXT NOT NULL REFERENCES books(id),
  createdAt   TEXT NOT NULL,
  expiresAt   TEXT,
  status      TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'cancelled', 'expired')),
  cancelledAt TEXT
);

CREATE TABLE IF NOT EXISTS authTokens (
  id              TEXT PRIMARY KEY,
  accountUsername TEXT NOT NULL REFERENCES accounts(username) ON DELETE CASCADE,
  purpose         TEXT NOT NULL CHECK (purpose IN ('verify-email', 'reset-password')),
  tokenHash       TEXT NOT NULL UNIQUE,
  createdAt       TEXT NOT NULL,
  expiresAt       TEXT NOT NULL,
  usedAt          TEXT
);

CREATE TABLE IF NOT EXISTS auditLogs (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  createdAt TEXT NOT NULL,
  actor     TEXT NOT NULL,
  role      TEXT NOT NULL,
  action    TEXT NOT NULL,
  entity    TEXT,
  entityId  TEXT,
  detail    TEXT
);

CREATE TABLE IF NOT EXISTS fines (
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

CREATE TABLE IF NOT EXISTS counters (
  name  TEXT PRIMARY KEY,
  value INTEGER NOT NULL
);

-- Untuk basis data lama: satu anggota maksimal satu akun.
CREATE UNIQUE INDEX IF NOT EXISTS accounts_member_unique ON accounts(memberId) WHERE memberId IS NOT NULL;
