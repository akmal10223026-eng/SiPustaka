'use strict';
/*
 * Memasukkan data dummy ke database yang sudah ada tanpa menghapus data pengguna.
 * Jalankan dari folder proyek: npm run seed:dummy
 * Aman dijalankan ulang: data yang sudah ada tidak digandakan dan tidak ditimpa.
 */
const path = require('node:path');
const { openDatabase, saveAccount, getAccountByMemberId, getAccountByUsername } = require('../backend/src/db');
const { DUMMY_BOOKS, DUMMY_MEMBERS, dummyLoans } = require('../backend/src/seed');
const { todayJakarta } = require('../backend/src/library');

const root = path.join(__dirname, '..');
const products = ['kampus', 'umum'];

for (const product of products) {
  const file = path.join(root, 'data', `${product}.db`);
  const db = openDatabase(file);
  try {
    const counter = db.prepare("SELECT value FROM counters WHERE name = 'id'").get();
    if (!counter) {
      console.log(`${product}: database belum terinisialisasi, dilewati. Jalankan server produk ini sekali terlebih dahulu.`);
      continue;
    }

    let addedBooks = 0;
    let addedMembers = 0;
    let addedLoans = 0;
    let addedAccounts = 0;

    db.exec('BEGIN');
    try {
      const findBook = db.prepare('SELECT id FROM books WHERE id = ? OR lower(title) = lower(?)');
      const insertBook = db.prepare(`INSERT INTO books (id, title, author, type, copies, price, category, isbn, coverUrl)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`);
      for (const book of DUMMY_BOOKS) {
        const existing = findBook.get(book.id, book.title);
        if (!existing) {
          insertBook.run(book.id, book.title, book.author, book.type, book.copies, book.price, book.category, book.isbn, book.coverUrl);
          addedBooks += 1;
}
      }

      for (const book of DUMMY_BOOKS) {
        if (book.isbn) db.prepare('UPDATE books SET isbn = COALESCE(isbn, ?), coverUrl = COALESCE(coverUrl, ?) WHERE id = ?')
          .run(book.isbn, book.coverUrl, book.id);
      }
      const findMember = db.prepare('SELECT id FROM members WHERE id = ? OR lower(email) = lower(?)');
      const insertMember = db.prepare(`INSERT INTO members (id, name, email, suspendedUntil, clearedAt, deletedAt)
        VALUES (?, ?, ?, NULL, NULL, NULL)`);
      for (const dummy of DUMMY_MEMBERS) {
        const member = product === 'umum'
          ? { ...dummy, email: dummy.email.replace('@student.sttcipasung.ac.id', '@gmail.com') }
          : dummy;
        const existing = db.prepare('SELECT * FROM members WHERE id = ?').get(member.id);
        if (existing && product === 'umum' && existing.name === dummy.name && existing.email === dummy.email) {
          db.prepare('UPDATE members SET email = ? WHERE id = ?').run(member.email, member.id);
          db.prepare('UPDATE accounts SET username = ?, email = ? WHERE memberId = ? AND username = ?')
            .run(member.email, member.email, member.id, dummy.email);
        } else if (!findMember.get(member.id, member.email)) {
          insertMember.run(member.id, member.name, member.email);
          addedMembers += 1;
        }
      }

      const findLoan = db.prepare('SELECT id FROM loans WHERE id = ?');
      const memberExists = db.prepare('SELECT id FROM members WHERE id = ?');
      const bookExists = db.prepare('SELECT id FROM books WHERE id = ?');
      const insertLoan = db.prepare(`INSERT INTO loans
        (id, memberId, bookId, borrowedAt, dueAt, renewals, returnedAt, lost)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);
      for (const loan of dummyLoans(todayJakarta())) {
        if (!findLoan.get(loan.id) && memberExists.get(loan.memberId) && bookExists.get(loan.bookId)) {
          insertLoan.run(
            loan.id, loan.memberId, loan.bookId, loan.borrowedAt, loan.dueAt,
            loan.renewals, loan.returnedAt, loan.lost ? 1 : 0,
          );
          addedLoans += 1;
        }
      }
      for (const dummy of DUMMY_MEMBERS) {
        const member = product === 'umum'
          ? { ...dummy, email: dummy.email.replace('@student.sttcipasung.ac.id', '@gmail.com') }
          : dummy;
        const existing = getAccountByMemberId(db, member.id);
        const memberRow = db.prepare('SELECT deletedAt FROM members WHERE id = ?').get(member.id);
        if (memberRow && !memberRow.deletedAt && !existing && !getAccountByUsername(db, member.email)) {
          saveAccount(db, { username: member.email, password: 'anggota123', role: 'anggota', memberId: member.id, email: member.email, emailVerifiedAt: new Date().toISOString() });
          addedAccounts += 1;
}
      }
      // Counter harus melewati seluruh ID dummy agar transaksi berikutnya
      // tidak memakai ulang ID buku/anggota/pinjaman/reservasi/denda.
      const maxDummyId = Math.max(
        ...DUMMY_BOOKS.map((x) => Number(x.id.slice(1))),
        ...DUMMY_MEMBERS.map((x) => Number(x.id.slice(1))),
        ...dummyLoans(todayJakarta()).map((x) => Number(x.id.slice(1))),
      );
      db.prepare("UPDATE counters SET value = MAX(value, ?) WHERE name = 'id'").run(maxDummyId);
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }

    const totals = db.prepare(`SELECT
      (SELECT COUNT(*) FROM books) AS books,
      (SELECT COUNT(*) FROM books WHERE type = 'buku') AS borrowableTitles,
      (SELECT COUNT(*) FROM members) AS members,
      (SELECT COUNT(*) FROM loans WHERE returnedAt IS NULL) AS activeLoans`).get();
    console.log(`${product}: +${addedBooks} buku, +${addedMembers} anggota, +${addedLoans} pinjaman dummy, +${addedAccounts} akun anggota dummy. Total ${totals.books} koleksi (${totals.borrowableTitles} judul buku), ${totals.members} anggota, ${totals.activeLoans} pinjaman aktif.`);
  } finally {
    db.close();
  }
}
