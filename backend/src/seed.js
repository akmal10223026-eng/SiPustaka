'use strict';
const { addDays } = require('./library');

// Data dummy untuk demo. Judul/pengarang dibuat realistis, tetapi stok,
// harga, anggota, dan riwayat pinjam adalah data contoh lokal.
const ISBN = {'B7': '9786020633696', 'B9': '9780735211292', 'B12': '9780857197689', 'B23': '9786024246946', 'B24': '9786020315399', 'B27': '9781455586691', 'B28': '9780143130727', 'B29': '9780345472328', 'B30': '9781612680194', 'B31': '9781591846444', 'B32': '9781119341208'};
const DUMMY_BOOKS = [
  ['B1', 'Laskar Pelangi', 'Andrea Hirata', 'buku', 4, 89000, 'Sastra'],
  ['B2', 'Bumi Manusia', 'Pramoedya Ananta Toer', 'buku', 2, 120000, 'Sastra'],
  ['B3', 'Rekayasa Perangkat Lunak', 'Rosa A. S. dan M. Shalahuddin', 'buku', 5, 95000, 'Teknologi'],
  ['B4', 'Negeri 5 Menara', 'A. Fuadi', 'buku', 3, 85000, 'Sastra'],
  ['B5', 'Kamus Besar Bahasa Indonesia', 'Badan Bahasa', 'referensi', 2, 450000, 'Referensi'],
  ['B6', 'Jurnal Informatika Vol. 10', 'Redaksi Jurnal Informatika', 'jurnal', 1, 50000, 'Teknologi'],
  ['B7', 'Berani Tidak Disukai', 'Ichiro Kishimi dan Fumitake Koga', 'buku', 3, 98000, 'Pengembangan Diri'],
  ['B8', 'Seni Berbicara', 'Larry King', 'buku', 2, 79000, 'Pengembangan Diri'],
  ['B9', 'Atomic Habits', 'James Clear', 'buku', 5, 108000, 'Pengembangan Diri'],
  ['B10', 'Filosofi Teras', 'Henry Manampiring', 'buku', 4, 98000, 'Pengembangan Diri'],
  ['B11', 'Think Like a Monk', 'Jay Shetty', 'buku', 2, 99000, 'Pengembangan Diri'],
  ['B12', 'The Psychology of Money', 'Morgan Housel', 'buku', 4, 95000, 'Bisnis & Ekonomi'],
  ['B13', 'Doraemon', 'Fujiko F. Fujio', 'buku', 3, 45000, 'Komik'],
  ['B14', 'Si Juki', 'Faza Meonk', 'buku', 3, 65000, 'Komik'],
  ['B15', 'Cerita Nusantara', 'Tim Koleksi Digital', 'buku', 2, 72000, 'Komik'],
  ['B16', 'Belajar Bersama', 'Tim Edukasi', 'buku', 2, 68000, 'Komik'],
  ['B17', 'Basis Data', 'Fathansyah', 'buku', 5, 115000, 'Teknologi'],
  ['B18', 'Jaringan Komputer', 'Andrew S. Tanenbaum', 'buku', 3, 185000, 'Teknologi'],
  ['B19', 'Kecerdasan Buatan', 'Sri Kusumadewi', 'buku', 4, 125000, 'Teknologi'],
  ['B20', 'Data Mining: Konsep dan Aplikasi', 'Kusrini dan Emha Taufiq Luthfi', 'buku', 4, 110000, 'Teknologi'],
  ['B21', 'Sistem Operasi', 'Andrew S. Tanenbaum', 'buku', 3, 175000, 'Teknologi'],
  ['B22', 'Pemrograman Web dengan JavaScript', 'Tim Penerbit Informatika', 'buku', 4, 99000, 'Teknologi'],
  ['B23', 'Laut Bercerita', 'Leila S. Chudori', 'buku', 3, 115000, 'Sastra'],
  ['B24', 'Cantik Itu Luka', 'Eka Kurniawan', 'buku', 2, 125000, 'Sastra'],
  ['B25', 'Pulang', 'Tere Liye', 'buku', 4, 92000, 'Sastra'],
  ['B26', 'Hujan', 'Tere Liye', 'buku', 3, 89000, 'Sastra'],
  ['B27', 'Deep Work', 'Cal Newport', 'buku', 3, 105000, 'Pengembangan Diri'],
  ['B28', 'Ikigai', 'Héctor García dan Francesc Miralles', 'buku', 3, 88000, 'Pengembangan Diri'],
  ['B29', 'Mindset', 'Carol S. Dweck', 'buku', 3, 98000, 'Pengembangan Diri'],
  ['B30', 'Rich Dad Poor Dad', 'Robert T. Kiyosaki', 'buku', 3, 92000, 'Bisnis & Ekonomi'],
  ['B31', 'Start With Why', 'Simon Sinek', 'buku', 2, 105000, 'Bisnis & Ekonomi'],
  ['B32', 'Marketing 4.0', 'Philip Kotler', 'buku', 2, 98000, 'Bisnis & Ekonomi'],
  ['B33', 'One Piece', 'Eiichiro Oda', 'buku', 4, 45000, 'Komik'],
  ['B34', 'Naruto', 'Masashi Kishimoto', 'buku', 3, 45000, 'Komik'],
  ['B35', 'Detektif Conan', 'Gosho Aoyama', 'buku', 3, 45000, 'Komik'],
  ['B36', 'Atlas Indonesia dan Dunia', 'Tim Redaksi Atlas', 'referensi', 2, 210000, 'Referensi'],
  ['B37', 'Ensiklopedia Sains untuk Pelajar', 'Tim Ensiklopedia', 'referensi', 2, 240000, 'Referensi'],
  ['B38', 'Jurnal Sistem Informasi Vol. 12', 'Redaksi Jurnal Sistem Informasi', 'jurnal', 1, 60000, 'Teknologi'],
  ['B39', 'Skripsi: Sistem Informasi Perpustakaan', 'Mahasiswa Informatika', 'skripsi', 1, 0, 'Referensi'],
  ['B40', 'Majalah Teknologi Edisi 2026', 'Redaksi Majalah Teknologi', 'majalah', 2, 55000, 'Teknologi'],
  ['B41', 'Sapiens: Riwayat Singkat Umat Manusia', 'Yuval Noah Harari', 'buku', 1, 135000, 'Sastra'],
  ['B42', 'Clean Code', 'Robert C. Martin', 'buku', 1, 165000, 'Teknologi'],
].map(([id, title, author, type, copies, price, category]) => {
  const isbn = ISBN[id] || null;
  return { id, title, author, type, copies, price, category, isbn,
    coverUrl: isbn ? `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg` : null };
});

const DUMMY_MEMBERS = [
  ['A1', 'Andi Pratama', 'andi@student.sttcipasung.ac.id'],
  ['A2', 'Siti Rahma', 'siti@student.sttcipasung.ac.id'],
  ['A3', 'Budi Santoso', 'budi@student.sttcipasung.ac.id'],
  ['A101', 'Dewi Lestari', 'dewi@student.sttcipasung.ac.id'],
  ['A102', 'Rizky Ramadhan', 'rizky@student.sttcipasung.ac.id'],
  ['A103', 'Nadia Putri', 'nadia@student.sttcipasung.ac.id'],
  ['A104', 'Fajar Nugroho', 'fajar@student.sttcipasung.ac.id'],
  ['A105', 'Maya Anggraini', 'maya@student.sttcipasung.ac.id'],
].map(([id, name, email]) => ({ id, name, email, suspendedUntil: null, clearedAt: null, deletedAt: null }));

function dummyLoans(today) {
  const loan = (id, memberId, bookId, ago, days, returnedAgo = null) => ({
    id,
    memberId,
    bookId,
    borrowedAt: addDays(today, -ago),
    dueAt: addDays(today, days - ago),
    renewals: 0,
    returnedAt: returnedAgo == null ? null : addDays(today, -returnedAgo),
    lost: false,
    condition: null,
  });
  return [
    // Pinjaman aktif dan terlambat untuk demo sirkulasi.
    loan('P1', 'A2', 'B2', 20, 14),
    loan('P2', 'A1', 'B1', 2, 7),
    loan('P101', 'A101', 'B9', 3, 7),
    loan('P102', 'A102', 'B17', 4, 7),
    loan('P103', 'A103', 'B23', 1, 7),
    loan('P104', 'A104', 'B33', 5, 7),
    // Riwayat selesai agar urutan populer terlihat hidup.
    loan('P201', 'A101', 'B3', 35, 7, 29),
    loan('P202', 'A102', 'B3', 28, 7, 22),
    loan('P203', 'A103', 'B9', 31, 7, 25),
    loan('P204', 'A104', 'B10', 26, 7, 20),
    loan('P205', 'A105', 'B12', 24, 7, 18),
    loan('P206', 'A1', 'B17', 40, 7, 34),
    loan('P207', 'A2', 'B20', 33, 7, 27),
    loan('P208', 'A3', 'B25', 22, 7, 16),
    loan('P209', 'A101', 'B1', 45, 7, 39),
    loan('P210', 'A105', 'B27', 19, 7, 13),
  ];
}

// Tanggal dibuat relatif terhadap hari ini agar selalu ada pinjaman terlambat.
function seed(today) {
  return {
    seq: 1000,
    books: structuredClone(DUMMY_BOOKS),
    members: structuredClone(DUMMY_MEMBERS),
    loans: dummyLoans(today),
    fines: [],
    borrowRequests: [],
    reservations: [],
  };
}

module.exports = { seed, DUMMY_BOOKS, DUMMY_MEMBERS, dummyLoans };
