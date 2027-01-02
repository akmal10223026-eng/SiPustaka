'use strict';
// Aturan domain sirkulasi. Semua tanggal berbentuk 'YYYY-MM-DD'.

class RuleError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

const DAY = 86400000;
const addDays = (date, n) => new Date(Date.parse(date) + n * DAY).toISOString().slice(0, 10);
const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / DAY);
const todayJakarta = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());

class Library {
  constructor(product, state, today = todayJakarta, onChange = () => {}) {
    this.p = product;
    this.s = state;
    this.today = today;
    this.onChange = onChange;
    this.s.borrowRequests ||= [];
    this.s.reservations ||= [];
    this.s.fines ||= [];
  }

  need(feature) {
    if (!this.p.has(feature)) throw new RuleError('Fitur ini tidak tersedia pada produk ini', 404);
  }

  // Menyimpan perubahan; bila penyimpanan gagal, state di memori dipulihkan
  // agar tidak berbeda dari basis data.
  commit(snapshot) {
    try {
      this.onChange();
    } catch (error) {
      for (const key of Object.keys(this.s)) delete this.s[key];
      Object.assign(this.s, snapshot);
      throw error;
    }
  }

  snapshot() {
    return structuredClone(this.s);
  }

  nextId(prefix) {
    this.s.seq += 1;
    return `${prefix}${this.s.seq}`;
  }

  book(id) {
    const b = this.s.books.find((x) => x.id === id);
    if (!b) throw new RuleError('Koleksi tidak ditemukan', 404);
    return b;
  }

  member(id) {
    const m = this.s.members.find((x) => x.id === id);
    if (!m) throw new RuleError('Anggota tidak ditemukan', 404);
    return m;
  }

  activeLoan(id) {
    const l = this.s.loans.find((x) => x.id === id && !x.returnedAt);
    if (!l) throw new RuleError('Pinjaman aktif tidak ditemukan', 404);
    return l;
  }

  activeLoans(filter = {}) {
    return this.s.loans.filter((l) => !l.returnedAt && Object.entries(filter).every(([k, v]) => l[k] === v));
  }

  reservationStatus(r) {
    if (r.status === 'cancelled') return 'cancelled';
    const expiresAt = r.expiresAt || addDays(r.createdAt, 3);
    return expiresAt < this.today() ? 'expired' : 'active';
  }
  activeReservations(filter = {}) {
    return this.s.reservations.filter((r) => this.reservationStatus(r) === 'active'
      && Object.entries(filter).every(([k, v]) => r[k] === v));
  }
  queue(bookId) {
    return this.p.has('reservasi') ? this.activeReservations({ bookId }) : [];
  }

  allReservations() { return [...this.s.reservations].sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt))); }
  pendingRequests(filter = {}) {
    return this.s.borrowRequests.filter((r) => r.status === 'pending'
      && r.expiresAt >= this.today()
      && Object.entries(filter).every(([k, v]) => r[k] === v));
  }

  available(book) {
    return book.copies
      - this.activeLoans({ bookId: book.id }).length
      - this.pendingRequests({ bookId: book.id }).length;
  }

  unpaid(memberId) {
    return this.s.fines.filter((f) => f.memberId === memberId && !f.paidAt);
  }

  // FR-KAT-01 + pagination katalog
  catalog(q = '', category = '', options = {}) {
    const needle = String(q).toLowerCase();
    let items = this.s.books
      .filter((b) => !category || b.category === category)
      .filter((b) => `${b.title} ${b.author} ${b.isbn || ''}`.toLowerCase().includes(needle))
      .map((b) => ({ ...b, isbn: b.isbn || null, coverUrl: b.coverUrl || null,
        loanCount: this.s.loans.filter((l) => l.bookId === b.id).length,
        available: this.available(b), held: this.pendingRequests({ bookId: b.id }).length,
        reserved: this.queue(b.id).length }));
    const summary = {
      titles: items.length,
      availableTitles: items.filter((b) => b.type === 'buku' && b.available > 0).length,
      availableCopies: items.reduce((sum, b) => sum + (b.type === 'buku' ? Math.max(0, b.available) : 0), 0),
      categories: new Set(this.s.books.map((b) => b.category)).size,
      totalTitles: this.s.books.length,
    };
    if (options.availableOnly) items = items.filter((b) => b.type === 'buku' && b.available > 0);
    if (options.sort === 'judul') items.sort((a, b) => a.title.localeCompare(b.title));
    else if (options.sort === 'tersedia') items.sort((a, b) => b.available - a.available || a.title.localeCompare(b.title));
    else if (options.sort === 'populer') items.sort((a, b) => b.loanCount - a.loanCount || a.title.localeCompare(b.title));
    if (!options.page && !options.pageSize) return items;
    const pageSize = Math.min(100, Math.max(1, Number(options.pageSize) || 12));
    const total = items.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const page = Math.min(totalPages, Math.max(1, Number(options.page) || 1));
    return { items: items.slice((page - 1) * pageSize, page * pageSize), total, page, pageSize, totalPages, summary };
  }

  // FR-KAT-02
  addBook({ title, author, type = 'buku', copies = 1, price = 0, category = 'Lainnya', isbn = null, coverUrl = null } = {}) {
    const snapshot = this.snapshot();
    if (typeof title !== 'string' || !title.trim()) throw new RuleError('Judul wajib diisi');
    if (typeof author !== 'string' || !author.trim()) throw new RuleError('Pengarang wajib diisi');
    if (title.trim().length > 200) throw new RuleError('Judul maksimal 200 karakter');
    if (author.trim().length > 120) throw new RuleError('Pengarang maksimal 120 karakter');
    if (!['buku', 'referensi', 'skripsi', 'majalah', 'jurnal'].includes(type)) throw new RuleError('Jenis koleksi tidak dikenal');
    if (!['Pengembangan Diri', 'Bisnis & Ekonomi', 'Komik', 'Sastra', 'Teknologi', 'Referensi', 'Lainnya'].includes(category)) throw new RuleError('Kategori tidak dikenal');
    if (!Number.isInteger(copies) || copies < 1 || copies > 10000) {
      throw new RuleError('Eksemplar harus bilangan bulat 1 sampai 10.000');
    }
    if (!Number.isInteger(price) || price < 0 || price > 100000000) {
      throw new RuleError('Harga harus bilangan bulat 0 sampai Rp100.000.000');
    }
    const cleanIsbn = isbn ? String(isbn).replace(/[\s-]/g, '') : null;
    if (cleanIsbn && !/^(\d{9}[\dXx]|\d{13})$/.test(cleanIsbn)) throw new RuleError('ISBN harus 10 atau 13 digit');
    const cleanCover = coverUrl ? String(coverUrl).trim() : null;
    if (cleanCover && !/^https:\/\/[^\s]+$/.test(cleanCover)) throw new RuleError('URL sampul harus diawali https://');
    const book = {
      id: this.nextId('B'), title: title.trim(), author: author.trim(), type,
      copies, price, category, isbn: cleanIsbn, coverUrl: cleanCover,
    };
    this.s.books.push(book);
    this.commit(snapshot);
    return book;
  }

  addMember({ name, email = null }) {
    const snapshot = this.snapshot();
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : null;
    if (typeof name !== 'string' || !name.trim()) throw new RuleError('Nama anggota wajib diisi');
    if (name.trim().length > 120) throw new RuleError('Nama anggota maksimal 120 karakter');
    if (!cleanEmail) throw new RuleError('Email anggota wajib diisi');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) throw new RuleError('Email anggota tidak valid');
    if (this.s.members.some((m) => m.email?.toLowerCase() === cleanEmail)) {
      throw new RuleError('Email anggota sudah terdaftar', 409);
    }
    const member = { id: this.nextId('A'), name: name.trim(), email: cleanEmail, suspendedUntil: null, clearedAt: null, deletedAt: null };
    this.s.members.push(member);
    this.commit(snapshot);
    return member;
  }

  deleteMember(id) {
    const snapshot = this.snapshot();
    const member = this.member(id);
    if (member.deletedAt) throw new RuleError('Anggota sudah dihapus', 404);
    if (this.activeLoans({ memberId: id }).length) {
      throw new RuleError('Anggota tidak dapat dihapus karena masih memiliki pinjaman aktif');
    }
    if (this.pendingRequests({ memberId: id }).length) {
      throw new RuleError('Anggota tidak dapat dihapus karena masih memiliki pengajuan pinjam mandiri');
    }
    if (this.activeReservations({ memberId: id }).length) {
      throw new RuleError('Anggota tidak dapat dihapus karena masih memiliki reservasi aktif');
    }
    if (this.unpaid(id).length) {
      throw new RuleError('Anggota tidak dapat dihapus karena masih memiliki denda belum lunas');
    }
    const hasHistory = this.s.loans.some((l) => l.memberId === id)
      || this.s.fines.some((f) => f.memberId === id)
      || (this.s.borrowRequests || []).some((r) => r.memberId === id)
      || (this.s.reservations || []).some((r) => r.memberId === id);
    if (hasHistory) {
      // Riwayat transaksi dipertahankan untuk audit, tetapi identitas dan
      // akses login anggota dihapus.
      member.name = 'Anggota terhapus';
      member.email = null;
      member.suspendedUntil = null;
      member.deletedAt = this.today();
      this.commit(snapshot);
      return { id, deleted: true, anonymized: true };
    }
    this.s.members = this.s.members.filter((m) => m.id !== id);
    this.commit(snapshot);
    return { id, deleted: true, anonymized: false };
  }

  validateBorrow(member, book, { convertingRequestId = null } = {}) {
    const today = this.today();
    if (member.deletedAt) throw new RuleError('Anggota sudah dihapus');
    if (member.clearedAt) throw new RuleError('Anggota sudah bebas pinjam');
    if (book.type !== 'buku') throw new RuleError('Hanya koleksi buku yang dapat dipinjam');
    const mine = this.activeLoans({ memberId: member.id });
    const pending = this.pendingRequests({ memberId: member.id })
      .filter((r) => r.id !== convertingRequestId);
    if (mine.length + pending.length >= this.p.maxTitles) {
      throw new RuleError(`Batas ${this.p.maxTitles} judul sudah tercapai`);
    }
    if (mine.some((l) => l.bookId === book.id)) throw new RuleError('Judul ini sedang dipinjam anggota tersebut');
    if (pending.some((r) => r.bookId === book.id)) throw new RuleError('Judul ini sudah diajukan untuk dipinjam');
    if (this.p.has('suspensi') && member.suspendedUntil && member.suspendedUntil >= today) {
      throw new RuleError(`Anggota diskors sampai ${member.suspendedUntil}`);
    }
    if (this.unpaid(member.id).length) throw new RuleError('Masih ada denda yang belum dibayar');
  }

  // FR-PJM-06: anggota mengajukan peminjaman mandiri. Eksemplar ditahan
  // sampai petugas menyerahkan buku atau pengajuan kedaluwarsa/dibatalkan.
  requestBorrow(memberId, bookId) {
    const snapshot = this.snapshot();
    this.need('pinjamMandiri');
    const member = this.member(memberId);
    const book = this.book(bookId);
    this.validateBorrow(member, book);
    const available = this.available(book);
    if (available < 1) throw new RuleError('Tidak ada eksemplar tersedia');
    const queue = this.queue(bookId);
    const position = queue.findIndex((r) => r.memberId === member.id);
    const ahead = position === -1 ? queue.length : position;
    if (ahead >= available) throw new RuleError('Eksemplar ditahan untuk anggota yang mereservasi');
    const today = this.today();
    const request = {
      id: this.nextId('Q'), memberId, bookId,
      requestedAt: today, expiresAt: addDays(today, 2),
      status: 'pending', fulfilledAt: null, cancelledAt: null,
    };
    this.s.borrowRequests.push(request);
    this.commit(snapshot);
    return request;
  }

  borrowRequest(id) {
    const request = this.s.borrowRequests.find((r) => r.id === id);
    if (!request) throw new RuleError('Pengajuan peminjaman tidak ditemukan', 404);
    return request;
  }

  fulfillBorrowRequest(id) {
    const snapshot = this.snapshot();
    this.need('pinjamMandiri');
    const request = this.borrowRequest(id);
    if (request.status !== 'pending') throw new RuleError('Pengajuan sudah tidak aktif');
    if (request.expiresAt < this.today()) throw new RuleError('Pengajuan sudah kedaluwarsa');
    const member = this.member(request.memberId);
    const book = this.book(request.bookId);
    this.validateBorrow(member, book, { convertingRequestId: request.id });
    const today = this.today();
    const loan = {
      id: this.nextId('P'), memberId: member.id, bookId: book.id, borrowedAt: today,
      dueAt: addDays(today, this.p.loanDays), renewals: 0, returnedAt: null, lost: false, condition: null,
    };
    this.s.loans.push(loan);
    request.status = 'fulfilled';
    request.fulfilledAt = today;
    const queue = this.queue(book.id);
    const reservation = queue.find((r) => r.memberId === member.id);
    if (reservation) this.s.reservations.splice(this.s.reservations.indexOf(reservation), 1);
    this.commit(snapshot);
    return { request, loan };
  }

  cancelBorrowRequest(id, memberId = null) {
    const snapshot = this.snapshot();
    this.need('pinjamMandiri');
    const request = this.borrowRequest(id);
    if (memberId && request.memberId !== memberId) throw new RuleError('Bukan pengajuan Anda', 403);
    if (request.status !== 'pending') throw new RuleError('Pengajuan sudah tidak aktif');
    request.status = 'cancelled';
    request.cancelledAt = this.today();
    this.commit(snapshot);
    return request;
  }

  // FR-PJM-01 s.d. FR-PJM-05
  borrow({ memberId, bookId }) {
    const snapshot = this.snapshot();
    const today = this.today();
    const member = this.s.members.find((m) => m.id === String(memberId || '').trim());
    if (!member) throw new RuleError('Anggota tidak ditemukan', 404);
    const book = this.book(bookId);
    const pending = this.pendingRequests({ memberId: member.id, bookId })[0];
    this.validateBorrow(member, book, { convertingRequestId: pending?.id });
    const available = this.available(book) + (pending ? 1 : 0);
    if (available < 1) throw new RuleError('Tidak ada eksemplar tersedia');
    // Eksemplar ditahan untuk antrean terdepan.
    const queue = this.queue(bookId);
    const position = queue.findIndex((r) => r.memberId === member.id);
    const ahead = position === -1 ? queue.length : position;
    if (ahead >= available) throw new RuleError('Eksemplar ditahan untuk anggota yang mereservasi');
    if (position !== -1) this.s.reservations.splice(this.s.reservations.indexOf(queue[position]), 1);
    const loan = {
      id: this.nextId('P'), memberId: member.id, bookId, borrowedAt: today,
      dueAt: addDays(today, this.p.loanDays), renewals: 0, returnedAt: null, lost: false, condition: null,
    };
    this.s.loans.push(loan);
    if (pending) {
      pending.status = 'fulfilled';
      pending.fulfilledAt = today;
    }
    this.commit(snapshot);
    return loan;
  }

  // FR-PPJ-01, FR-PPJ-02
  renew(loanId, memberId = null) {
    const snapshot = this.snapshot();
    this.need('perpanjangan');
    const loan = this.activeLoan(loanId);
    if (memberId && loan.memberId !== memberId) throw new RuleError('Bukan pinjaman Anda', 403);
    if (loan.renewals >= this.p.maxRenewals) throw new RuleError(`Sudah diperpanjang ${this.p.maxRenewals} kali`);
    if (loan.dueAt < this.today()) throw new RuleError('Pinjaman terlambat tidak dapat diperpanjang');
    if (this.queue(loan.bookId).length) throw new RuleError('Buku sedang direservasi anggota lain');
    loan.dueAt = addDays(loan.dueAt, this.p.loanDays);
    loan.renewals += 1;
    this.commit(snapshot);
    return loan;
  }

  addFine(loan, kind, amount, details = {}) {
    if (amount <= 0) return null;
    const fine = {
      id: this.nextId('D'), memberId: loan.memberId, loanId: loan.id, kind, amount, paidAt: null,
      condition: details.condition || null, note: details.note || null,
      basePrice: details.basePrice ?? null, multiplier: details.multiplier ?? null,
    };
    this.s.fines.push(fine);
    return fine;
  }

  // Sanksi keterlambatan: FR-DND-01, FR-SKR-01
  applyLateness(loan) {
    const today = this.today();
    const late = Math.max(0, daysBetween(loan.dueAt, today));
    if (!late) return 0;
    if (this.p.has('dendaKeterlambatan')) this.addFine(loan, 'keterlambatan', late * this.p.finePerDay);
    if (this.p.has('suspensi')) {
      const m = this.member(loan.memberId);
      const from = m.suspendedUntil && m.suspendedUntil > today ? m.suspendedUntil : today;
      m.suspendedUntil = addDays(from, late);
    }
    return late;
  }

  // FR-KMB-01
  returnBook(loanId) {
    const snapshot = this.snapshot();
    const loan = this.activeLoan(loanId);
    const lateDays = this.applyLateness(loan);
    loan.returnedAt = this.today();
    this.commit(snapshot);
    return { loan, lateDays };
  }

  // FR-GNT-01 dan usulan revisi FR-GNT-02: kondisi hilang dan rusak dicatat
  // terpisah karena tarif, keterangan, dan dampak stoknya berbeda.
  reportLost(loanId, { condition, note, repairCost } = {}) {
    const snapshot = this.snapshot();
    this.need('gantiBuku');
    const loan = this.activeLoan(loanId);
    const book = this.book(loan.bookId);
    const cleanNote = String(note || '').trim();
    if (cleanNote.length < 3 || cleanNote.length > 500) {
      throw new RuleError('Keterangan kondisi buku wajib diisi (3-500 karakter)');
    }

    const tariffs = {
      hilang: { kind: 'buku hilang', multiplier: this.p.lostMultiplier, removeCopy: true },
      'rusak-berat': { kind: 'buku rusak', multiplier: this.p.damagedHeavyMultiplier, removeCopy: true },
      'rusak-sedang': { kind: 'buku rusak', multiplier: this.p.damagedMediumMultiplier, removeCopy: false },
      'rusak-ringan': { kind: 'buku rusak', multiplier: null, removeCopy: false },
    };
    const tariff = tariffs[condition];
    if (!tariff) throw new RuleError('Pilih kondisi buku: hilang, rusak ringan, rusak sedang, atau rusak berat');

    let amount;
    if (condition === 'rusak-ringan') {
      const maxRepairCost = book.price * this.p.damagedLightMaxMultiplier;
      if (!Number.isInteger(repairCost) || repairCost <= 0 || repairCost > maxRepairCost) {
        throw new RuleError(`Biaya perbaikan rusak ringan harus bilangan bulat Rp1 sampai Rp${maxRepairCost.toLocaleString('id-ID')}`);
      }
      amount = repairCost;
    } else {
      amount = book.price * tariff.multiplier;
    }

    const lateDays = this.applyLateness(loan);
    let fine = null;
    if (this.p.has('suspensi') && !this.p.has('dendaKeterlambatan')) {
      const m = this.member(loan.memberId);
      const days = condition === 'hilang' || condition === 'rusak-berat' ? 30 : condition === 'rusak-sedang' ? 14 : 7;
      const from = m.suspendedUntil && m.suspendedUntil > this.today() ? m.suspendedUntil : this.today();
      m.suspendedUntil = addDays(from, days);
      amount = 0;
    } else {
      fine = this.addFine(loan, tariff.kind, amount, {
        condition, note: cleanNote, basePrice: book.price, multiplier: tariff.multiplier,
      });
    }
    loan.returnedAt = this.today();
    loan.lost = condition === 'hilang';
    loan.condition = condition;
    if (tariff.removeCopy) book.copies = Math.max(0, book.copies - 1);
    this.commit(snapshot);
    return { loan, lateDays, fine, condition, amount };
  }

  payFine(fineId) {
    const snapshot = this.snapshot();
    if (!this.p.has('dendaKeterlambatan') && !this.p.has('gantiBuku')) {
      throw new RuleError('Fitur ini tidak tersedia pada produk ini', 404);
    }
    const fine = this.s.fines.find((f) => f.id === fineId && !f.paidAt);
    if (!fine) throw new RuleError('Denda tidak ditemukan', 404);
    fine.paidAt = this.today();
    this.commit(snapshot);
    return fine;
  }

  // FR-RSV-01
  reserve(memberId, bookId) {
    const snapshot = this.snapshot();
    this.need('reservasi');
    const member = this.member(memberId);
    const book = this.book(bookId);
    if (member.deletedAt) throw new RuleError('Anggota sudah dihapus');
    if (member.clearedAt) throw new RuleError('Anggota sudah bebas pinjam');
    if (this.p.has('suspensi') && member.suspendedUntil && member.suspendedUntil >= this.today()) {
      throw new RuleError(`Anggota diskors sampai ${member.suspendedUntil}`);
    }
    if (this.unpaid(memberId).length) throw new RuleError('Masih ada denda yang belum dibayar');
    if (book.type !== 'buku') throw new RuleError('Hanya koleksi buku yang dapat direservasi');
    if (this.available(book) > this.queue(bookId).length) throw new RuleError('Buku masih tersedia, silakan pinjam');
    if (this.activeLoans({ memberId, bookId }).length) throw new RuleError('Anda sedang meminjam judul ini');
    if (this.queue(bookId).some((r) => r.memberId === memberId)) throw new RuleError('Sudah direservasi');
    if (this.pendingRequests({ memberId, bookId }).length) throw new RuleError('Buku sudah diajukan untuk dipinjam');
    const today = this.today();
    const r = { id: this.nextId('R'), memberId, bookId, createdAt: today, expiresAt: addDays(today, 3), status: 'active', cancelledAt: null };
    this.s.reservations.push(r);
    this.commit(snapshot);
    return r;
  }

  fulfillReservation(id) {
    const snapshot = this.snapshot();
    this.need('reservasi');
    const reservation = this.s.reservations.find((r) => r.id === id);
    if (!reservation) throw new RuleError('Reservasi tidak ditemukan', 404);
    if (this.reservationStatus(reservation) !== 'active') throw new RuleError('Reservasi sudah tidak aktif');
    const loan = this.borrow({ memberId: reservation.memberId, bookId: reservation.bookId });
    return { reservation: { ...reservation, status: 'fulfilled' }, loan };
  }

  cancelReservation(id, memberId) {
    const snapshot = this.snapshot();
    this.need('reservasi');
    const reservation = this.s.reservations.find((r) => r.id === id);
    if (!reservation) throw new RuleError('Reservasi tidak ditemukan', 404);
    if (reservation.memberId !== memberId) throw new RuleError('Reservasi milik anggota lain', 403);
    if (this.reservationStatus(reservation) !== 'active') throw new RuleError('Reservasi sudah tidak aktif');
    reservation.status = 'cancelled';
    reservation.cancelledAt = this.today();
    this.commit(snapshot);
    return { ...reservation, cancelled: true };
  }

  // Menggabungkan data pinjaman/denda dengan nama anggota dan judul.
  describe(row) {
    const loan = row.bookId ? row : this.s.loans.find((l) => l.id === row.loanId);
    const book = this.book(loan.bookId);
    const extra = row.createdAt && row.expiresAt !== undefined && 'status' in row
      ? { status: this.reservationStatus(row), expiresAt: row.expiresAt || addDays(row.createdAt, 3) } : {};
    return { ...row, ...extra, memberName: this.s.members.find((m) => m.id === row.memberId)?.name || 'Anggota terhapus', title: book.title, bookPrice: book.price };
  }

  // FR-TGH-01
  billing() {
    this.need('penagihan');
    const today = this.today();
    return this.activeLoans()
      .filter((l) => l.dueAt < today)
      .map((l) => {
        const lateDays = daysBetween(l.dueAt, today);
        return { ...this.describe(l), lateDays, estimatedFine: lateDays * this.p.finePerDay };
      });
  }

  // FR-BBS-01
  clearance(memberId) {
    const snapshot = this.snapshot();
    this.need('bebasPinjam');
    const member = this.member(memberId);
    if (this.activeLoans({ memberId }).length) throw new RuleError('Masih ada buku yang belum dikembalikan');
    if (this.unpaid(memberId).length) throw new RuleError('Masih ada denda yang belum dibayar');
    if (this.activeReservations({ memberId }).length) throw new RuleError('Masih ada reservasi aktif');
    if (this.pendingRequests({ memberId }).length) throw new RuleError('Masih ada pengajuan peminjaman aktif');
    member.clearedAt = member.clearedAt || this.today();
    this.commit(snapshot);
    return { member, issuedAt: member.clearedAt };
  }

  // FR-STK-01
  stats() {
    this.need('statistik');
    const count = {};
    for (const l of this.s.loans) count[l.bookId] = (count[l.bookId] || 0) + 1;
    return {
      totalLoans: this.s.loans.length,
      activeLoans: this.activeLoans().length,
      pendingBorrowRequests: this.pendingRequests().length,
      overdueLoans: this.activeLoans().filter((l) => l.dueAt < this.today()).length,
      borrowers: new Set(this.s.loans.map((l) => l.memberId)).size,
      topBooks: Object.entries(count)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([id, loans]) => ({ title: this.book(id).title, loans })),
    };
  }
}

module.exports = { Library, RuleError, addDays, todayJakarta };
