# Database SiPustaka

Database SiPustaka memakai **SQLite**. File `.db` adalah file data biner hasil program berjalan, bukan file kode. Karena itu, saat `kampus.db` atau `umum.db` dibuka di VS Code, isinya tidak tampil sebagai kode yang dapat dibaca. Itu normal.

## Di mana kodenya?

| Kebutuhan | File kode |
|---|---|
| Struktur tabel database | `backend/src/schema.sql` |
| Membuka database, membaca/menyimpan data, hash kata sandi | `backend/src/db.js` |
| Data contoh awal | `backend/src/seed.js` |
| Memilih file database per produk | `backend/src/server.js` |
| Konfigurasi Kampus | `backend/config/products/kampus.json` |
| Konfigurasi Umum | `backend/config/products/umum.json` |

## Di mana file datanya?

| Produk | File database |
|---|---|
| SiPustaka Kampus | `data/kampus.db` |
| SiPustaka Umum | `data/umum.db` |

Satu kode database yang sama dipakai dua produk. Yang berbeda adalah file datanya dan konfigurasi fiturnya.

## Tabel database

- `accounts` — akun petugas dan anggota, kata sandi tersimpan sebagai hash.
- `members` — data anggota perpustakaan.
- `books` — katalog koleksi.
- `loans` — peminjaman dan pengembalian.
- `borrowRequests` — pengajuan pinjam mandiri.
- `reservations` — reservasi buku.
- `fines` — denda keterlambatan, buku hilang, dan buku rusak, termasuk kondisi, keterangan, harga dasar, dan pengali tarif.
- `counters` — penomoran ID berikutnya.

Struktur lengkap tabel ada di `backend/src/schema.sql`.

## Cara melihat isi database di VS Code

Pasang ekstensi VS Code **SQLite Viewer**, lalu klik file `data/kampus.db`. Ekstensi akan menampilkan tabel dan baris datanya.

Alternatifnya, gunakan DB Browser for SQLite. Jangan mengedit file `.db` dengan editor teks karena dapat merusak database.

## Cara memeriksa dari terminal

Dari folder proyek, perintah berikut menampilkan daftar tabel dan jumlah buku pada database Kampus:

```powershell
node -e "const {DatabaseSync}=require('node:sqlite');const db=new DatabaseSync('data/kampus.db');console.log(db.prepare(\"SELECT name FROM sqlite_master WHERE type='table' ORDER BY name\").all());console.log(db.prepare('SELECT COUNT(*) AS jumlah_buku FROM books').get());db.close();"
```

## Catatan penting

- File `.db` dibuat otomatis saat server produk tersebut dijalankan.
- File `.db` tidak perlu di-commit ke GitHub.
- Untuk membackup data lokal, salin file `.db` saat server berhenti.
- Menghapus file `.db` akan membuat database contoh baru saat server dijalankan lagi, tetapi data transaksi lama hilang.


## Data dummy

Jalankan `npm run seed:dummy` untuk menambahkan 40 koleksi dummy, anggota contoh, pinjaman aktif, dan riwayat pinjaman ke database yang sudah ada. Perintah ini tidak menghapus atau menimpa data pengguna dan aman dijalankan ulang.


Tabel `borrowRequests` menyimpan pengajuan pinjam mandiri: anggota, buku, tanggal pengajuan, tanggal kedaluwarsa, status `pending/fulfilled/cancelled`, serta tanggal penyerahan/pembatalan.

Kolom `loans.condition` dan kolom kondisi/keterangan pada `fines` membedakan buku hilang, rusak ringan, rusak sedang, dan rusak berat. Database lama dimigrasikan otomatis saat server dimulai.

Kolom `members.email` dan `accounts.email` dipakai untuk login email kampus. Database lama dimigrasikan otomatis.

Kolom `members.deletedAt` menandai anggota berriwayat yang sudah dihapus/dianonimkan. Anggota tanpa riwayat dihapus permanen dari tabel `members`, dan akun loginnya dihapus dari `accounts`.


## Tambahan 27 Desember 2026

- `books.isbn`, `books.coverUrl`: ISBN dan sampul asli.
- `reservations.expiresAt/status/cancelledAt`: reservasi berlaku 3 hari; riwayat dibatalkan/kedaluwarsa dipertahankan.
- `accounts.name/staffRole/active/emailVerifiedAt`: akun petugas pribadi dan status verifikasi email. Akun lama dimigrasi sebagai terverifikasi; `petugas` menjadi admin.
- `authTokens`: hash token verifikasi/reset sekali pakai beserta kedaluwarsa.
- `auditLogs`: catatan aktor/peran/aksi/entitas/detail.
- Backup SQLite ada di `backups/kampus/` dan `backups/umum/`, retensi 7, tidak di-commit.
