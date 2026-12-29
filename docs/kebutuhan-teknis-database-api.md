# Kebutuhan Teknis Database, API, dan Pendukung — SiPustaka

Dokumen ini menjelaskan kebutuhan teknis untuk membangun dan menjalankan **SiPustaka**, lini produk perangkat lunak (*Software Product Line*/SPL) sirkulasi perpustakaan. Dokumen ini melengkapi SRS dan rencana pengerjaan per bagian.

Dokumen ini membedakan tiga hal:

1. **Kebutuhan:** hal yang harus dipenuhi sistem.
2. **Implementasi saat ini:** cara kebutuhan itu dipenuhi pada versi `sipustaka-scaffolding`.
3. **Keputusan terbuka:** hal yang masih harus disetujui kelompok atau dosen sebelum diklaim sebagai kebutuhan resmi.

## 1. Ringkasan arsitektur

SiPustaka menggunakan arsitektur **monolit modular berbasis konfigurasi**. Satu basis kode menghasilkan tiga produk:

| Produk | Konfigurasi | Database lokal |
| --- | --- | --- |
| SiPustaka Dasar | `backend/config/products/dasar.json` | `data/dasar.db` |
| SiPustaka Kampus | `backend/config/products/kampus.json` | `data/kampus.db` |
| SiPustaka Umum | `backend/config/products/umum.json` | `data/umum.db` |

Backend menyajikan frontend dan API dari server yang sama. Perbedaan produk ditentukan oleh file konfigurasi fitur yang dibaca saat aplikasi dinyalakan.

```text
Browser
   |
   | HTTP/HTTPS
   v
Frontend HTML/CSS/JavaScript
   |
   | JSON melalui /api
   v
Backend Node.js
   |-- Validator model fitur
   |-- Logika domain sirkulasi
   |-- Autentikasi dan otorisasi
   `-- Akses SQLite
          |
          v
Database produk aktif
```

### Alasan arsitektur ini dipilih

- Sesuai inti SPL: satu basis kode, beberapa produk.
- Tidak memerlukan tiga repository atau tiga salinan aplikasi.
- Frontend dan backend tetap terpisah secara folder agar mudah dijelaskan.
- Teknologi bawaan Node.js mengurangi ketergantungan pada pustaka pihak ketiga.
- SQLite cukup untuk skala tugas dan satu instans per produk.

## 2. Teknologi yang dibutuhkan

| Bagian | Teknologi | Kebutuhan |
| --- | --- | --- |
| Runtime backend | Node.js 22.13 atau lebih baru | Menjalankan server, pengujian, dan SQLite bawaan |
| Frontend | HTML, CSS, JavaScript | Tanpa langkah build |
| Backend | Modul bawaan Node.js | HTTP server, JSON, kriptografi, dan akses file |
| Database | SQLite melalui `node:sqlite` | Satu file database per produk |
| Pengujian | `node:test` | Pengujian otomatis tanpa pustaka tambahan |
| Konfigurasi produk | JSON | Memilih fitur dan parameter produk |
| Hosting | Render atau layanan Node.js sejenis | Tiga layanan, satu untuk setiap produk |
| Version control | Git dan GitHub | Riwayat kerja kelompok dan CI |

File `package.json` saat ini mensyaratkan Node.js `>=22.13` dan menyediakan perintah:

```bash
npm start
npm test
npm run benchmark
npm run seed:dummy
```

## 3. Struktur folder

```text
sipustaka-scaffolding/
|-- frontend/
|   |-- index.html
|   |-- style.css
|   `-- app.js
|-- backend/
|   |-- config/
|   |   `-- products/
|   |       |-- dasar.json
|   |       |-- kampus.json
|   |       `-- umum.json
|   `-- src/
|       |-- server.js
|       |-- features.js
|       |-- library.js
|       |-- db.js
|       |-- seed.js
|       `-- schema.sql
|-- data/
|   |-- dasar.db
|   |-- kampus.db
|   `-- umum.db
|-- docs/
|-- scripts/
|-- test/
|-- package.json
`-- render.yaml
```

### Tanggung jawab setiap bagian

| Bagian | Tanggung jawab |
| --- | --- |
| `frontend/` | Tampilan, navigasi, formulir, pemanggilan API, dan penyesuaian menu berdasarkan produk serta peran |
| `backend/src/server.js` | HTTP server, routing API, autentikasi, otorisasi, dan penyajian frontend |
| `backend/src/features.js` | Definisi model fitur dan validasi konfigurasi produk |
| `backend/src/library.js` | Aturan bisnis sirkulasi perpustakaan |
| `backend/src/db.js` | Pembukaan database, pemuatan state, dan penyimpanan transaksi |
| `backend/src/seed.js` | Data awal dan akun contoh |
| `backend/src/schema.sql` | Skema tabel SQLite |
| `backend/config/products/` | Konfigurasi fitur Dasar, Kampus, dan Umum |
| `data/` | File database lokal setiap produk |
| `test/` | Pengujian otomatis |
| `docs/` | SRS pendukung, arsitektur, API, database, keputusan, dan checklist |

## 4. Kebutuhan konfigurasi produk

### 4.1 Format konfigurasi

Setiap produk mempunyai file JSON dengan identitas, nama, daftar fitur, dan parameter opsional.

Contoh struktur:

```json
{
  "id": "kampus",
  "name": "SiPustaka Kampus",
  "features": [
    "katalog",
    "keanggotaan",
    "peminjaman",
    "pengembalian",
    "pinjamMandiri",
    "kebijakanReguler",
    "perpanjangan",
    "sanksi",
    "dendaKeterlambatan",
    "gantiBuku",
    "penagihan",
    "bebasPinjam",
    "statistik"
  ],
  "params": {
    "finePerDay": 1000,
    "lostMultiplier": 5
  }
}
```

### 4.2 Fitur inti

Fitur berikut harus ada di semua produk:

- `katalog`
- `keanggotaan`
- `peminjaman`
- `pengembalian`

Pada implementasi saat ini, `pinjamMandiri` juga aktif di semua produk. Statusnya sebagai kebutuhan resmi masih perlu dicatat dalam SRS final dan disetujui kelompok/dosen.

### 4.3 Variasi produk saat ini

| Fitur | Dasar | Kampus | Umum |
| --- | --- | --- | --- |
| Kebijakan pinjam | Reguler | Reguler | Panjang |
| Pinjam mandiri | Ya | Ya | Ya |
| Perpanjangan | Tidak | Ya | Ya |
| Portal anggota lanjutan | Tidak | Tidak | Ya |
| Reservasi | Tidak | Tidak | Ya |
| Denda keterlambatan | Tidak | Ya | Tidak |
| Suspensi/skors | Ya | Tidak | Ya |
| Ganti buku | Tidak | Ya | Tidak |
| Penagihan | Tidak | Ya | Tidak |
| Bebas pinjam | Tidak | Ya | Tidak |
| Statistik | Tidak | Ya | Ya |

### 4.4 Aturan validasi konfigurasi

Validator harus menolak aplikasi berjalan jika:

- Identitas atau nama produk tidak ada.
- Fitur wajib tidak dipilih.
- Fitur yang dipilih tidak dikenal.
- Parameter yang tidak dikenal diberikan.
- Kebijakan Pinjam tidak dipilih atau dipilih lebih dari satu.
- Sanksi dipilih tanpa minimal satu jenis sanksi.
- Reservasi dipilih tanpa Portal Anggota.
- Penagihan dipilih tanpa Denda Keterlambatan.
- Bebas Pinjam dipilih tanpa Sanksi.
- Parameter angka berada di luar batas yang diizinkan.

Pesan kesalahan harus menyebut pelanggaran yang ditemukan, bukan hanya menyatakan konfigurasi tidak valid.

## 5. Kebutuhan database

### 5.1 Prinsip database

1. Setiap produk memakai database terpisah.
2. Database lokal disimpan sebagai file SQLite di folder `data/`.
3. File database lokal tidak boleh di-commit ke GitHub.
4. Tanggal transaksi disimpan sebagai teks `YYYY-MM-DD` agar konsisten dengan zona waktu Asia/Jakarta.
5. Uang disimpan sebagai bilangan bulat rupiah.
6. Kata sandi tidak pernah disimpan sebagai teks biasa.
7. Relasi antar-tabel dilindungi foreign key.
8. Transaksi yang gagal tidak boleh menyimpan data sebagian.
9. Data contoh harus dapat dibuat ulang melalui seed tanpa menghapus data pengguna secara tidak sengaja.

### 5.2 Tabel database

#### `members`

Menyimpan anggota perpustakaan.

| Kolom | Tipe | Aturan |
| --- | --- | --- |
| `id` | TEXT | Primary key |
| `name` | TEXT | Wajib |
| `card` | TEXT | Wajib dan unik |
| `suspendedUntil` | TEXT | Tanggal akhir skors, boleh kosong |
| `clearedAt` | TEXT | Tanggal bebas pinjam, boleh kosong |

#### `accounts`

Menyimpan akun login petugas dan anggota.

| Kolom | Tipe | Aturan |
| --- | --- | --- |
| `username` | TEXT | Primary key |
| `passwordHash` | TEXT | Wajib, hasil hash kata sandi |
| `role` | TEXT | Hanya `petugas` atau `anggota` |
| `memberId` | TEXT | Foreign key ke `members.id`, unik jika terisi |

Satu anggota maksimal mempunyai satu akun. Akun petugas tidak terhubung ke data anggota.

#### `books`

Menyimpan judul koleksi dan jumlah eksemplarnya.

| Kolom | Tipe | Aturan |
| --- | --- | --- |
| `id` | TEXT | Primary key |
| `title` | TEXT | Wajib |
| `author` | TEXT | Wajib |
| `type` | TEXT | `buku`, `referensi`, `skripsi`, `majalah`, atau `jurnal` |
| `copies` | INTEGER | Minimal 0 |
| `price` | INTEGER | Minimal 0, dalam rupiah |
| `category` | TEXT | Kategori koleksi |

Hanya koleksi berjenis `buku` yang boleh dipinjam, diajukan untuk pinjam mandiri, atau direservasi.

#### `loans`

Menyimpan transaksi peminjaman aktif dan riwayatnya.

| Kolom | Tipe | Aturan |
| --- | --- | --- |
| `id` | TEXT | Primary key |
| `memberId` | TEXT | Foreign key ke `members.id` |
| `bookId` | TEXT | Foreign key ke `books.id` |
| `borrowedAt` | TEXT | Tanggal pinjam |
| `dueAt` | TEXT | Tanggal jatuh tempo |
| `renewals` | INTEGER | Jumlah perpanjangan, minimal 0 |
| `returnedAt` | TEXT | Kosong jika belum kembali |
| `lost` | INTEGER | `0` atau `1` |

Pinjaman dianggap aktif jika `returnedAt` kosong dan buku tidak dinyatakan hilang/rusak.

#### `borrowRequests`

Menyimpan pengajuan pinjam mandiri oleh anggota.

| Kolom | Tipe | Aturan |
| --- | --- | --- |
| `id` | TEXT | Primary key |
| `memberId` | TEXT | Foreign key ke `members.id` |
| `bookId` | TEXT | Foreign key ke `books.id` |
| `requestedAt` | TEXT | Tanggal pengajuan |
| `expiresAt` | TEXT | Batas pengambilan |
| `status` | TEXT | `pending`, `fulfilled`, atau `cancelled` |
| `fulfilledAt` | TEXT | Tanggal buku diserahkan petugas |
| `cancelledAt` | TEXT | Tanggal pengajuan dibatalkan |

Pengajuan `pending` menahan satu eksemplar. Pinjaman baru dianggap aktif dan masa pinjam baru mulai berjalan setelah petugas menyerahkan buku.

#### `reservations`

Menyimpan antrean anggota untuk buku yang stoknya habis.

| Kolom | Tipe | Aturan |
| --- | --- | --- |
| `id` | TEXT | Primary key |
| `memberId` | TEXT | Foreign key ke `members.id` |
| `bookId` | TEXT | Foreign key ke `books.id` |
| `createdAt` | TEXT | Tanggal reservasi dibuat |

Kombinasi `memberId` dan `bookId` harus unik agar anggota yang sama tidak mengantre judul yang sama dua kali.

#### `fines`

Menyimpan denda keterlambatan dan penggantian buku.

| Kolom | Tipe | Aturan |
| --- | --- | --- |
| `id` | TEXT | Primary key |
| `memberId` | TEXT | Foreign key ke `members.id` |
| `loanId` | TEXT | Foreign key ke `loans.id` |
| `kind` | TEXT | `keterlambatan` atau `buku hilang/rusak` |
| `amount` | INTEGER | Lebih dari 0, dalam rupiah |
| `paidAt` | TEXT | Kosong jika belum lunas |

#### `counters`

Menyimpan nomor urut untuk pembuatan ID.

| Kolom | Tipe | Aturan |
| --- | --- | --- |
| `name` | TEXT | Primary key |
| `value` | INTEGER | Nilai urutan terakhir |

### 5.3 Relasi database

```text
members 1 ---- 0..1 accounts
members 1 ---- * loans
books   1 ---- * loans
members 1 ---- * borrowRequests
books   1 ---- * borrowRequests
members 1 ---- * reservations
books   1 ---- * reservations
members 1 ---- * fines
loans   1 ---- * fines
```

### 5.4 Perhitungan ketersediaan buku

Eksemplar tersedia dihitung dari:

```text
jumlah eksemplar
- pinjaman aktif
- pengajuan pinjam mandiri yang masih pending
```

Reservasi tidak mengurangi stok secara langsung, tetapi eksemplar yang kembali harus diprioritaskan untuk anggota pertama dalam antrean sesuai aturan yang ditetapkan.

### 5.5 Integritas dan transaksi

Operasi berikut harus bersifat atomik:

- Membuat anggota beserta akunnya.
- Menyerahkan buku dari pengajuan pinjam mandiri dan membuat pinjaman aktif.
- Mengembalikan buku dan membuat denda/skors.
- Menyatakan buku hilang/rusak, mengurangi stok, dan membuat denda.
- Menerbitkan bebas pinjam dan membatalkan reservasi terkait jika aturan itu dipertahankan.
- Memperbarui counter bersamaan dengan pembuatan data baru.

Jika salah satu langkah gagal, seluruh perubahan harus dibatalkan.

### 5.6 Seed dan data contoh

Seed dibutuhkan untuk:

- Akun petugas awal.
- Anggota contoh.
- Koleksi contoh.
- Pinjaman dan riwayat contoh untuk demo.
- Data dummy yang dapat dimasukkan ulang tanpa menggandakan data.

Seed tidak boleh menimpa akun atau data yang sudah dibuat pengguna. Kata sandi demo hanya boleh dipakai untuk pengembangan lokal dan demo terkontrol, bukan sebagai kata sandi produksi.

### 5.7 Backup dan pemulihan

Untuk pengembangan lokal:

- Salin file database sebelum perubahan skema besar.
- Beri nama backup dengan tanggal dan alasan perubahan.
- Jangan mengedit file database secara manual tanpa backup.

Untuk deploy:

- Periksa apakah hosting menyediakan penyimpanan permanen.
- Jika penyimpanan tidak permanen, nyatakan bahwa data dapat kembali ke data contoh setelah layanan dibuat ulang.
- Jangan mengklaim persistensi cloud sebelum diuji dengan memulai ulang layanan.

## 6. Kebutuhan API

### 6.1 Konvensi API

- Semua endpoint API berada di bawah `/api`.
- Request dan response memakai JSON.
- Endpoint selain endpoint publik memerlukan header:

```http
Authorization: Bearer <token>
```

- Token diperoleh dari `POST /api/login`.
- Error memakai bentuk yang konsisten:

```json
{
  "error": "Pesan kesalahan"
}
```

- Status HTTP yang dipakai:
  - `200` untuk operasi berhasil.
  - `400` untuk masukan tidak valid.
  - `401` untuk belum login atau token tidak valid.
  - `403` untuk peran atau fitur yang tidak diizinkan.
  - `404` untuk data atau endpoint yang tidak ditemukan.
  - `409` untuk konflik aturan bisnis, misalnya stok habis atau batas pinjam tercapai.
  - `413` untuk badan permintaan terlalu besar.
  - `500` untuk kesalahan server yang tidak terduga.

### 6.2 Endpoint publik

| Metode dan path | Kegunaan |
| --- | --- |
| `GET /api/product` | Mengambil identitas, fitur, dan parameter produk aktif |
| `GET /api/books?q=&category=` | Mencari dan menelusuri katalog |
| `POST /api/login` | Login petugas atau anggota |

Frontend memakai `GET /api/product` untuk menentukan menu dan tombol yang ditampilkan. Penyembunyian menu di frontend tidak menggantikan otorisasi di backend.

### 6.3 Endpoint akun dan anggota

| Metode dan path | Peran | Kegunaan |
| --- | --- | --- |
| `POST /api/logout` | Pengguna login | Mengakhiri sesi |
| `GET /api/members` | Petugas | Melihat daftar anggota |
| `POST /api/members` | Petugas | Mendaftarkan anggota |
| `POST /api/members/:id/account` | Petugas | Membuat atau mengatur akun anggota |
| `POST /api/members/:id/clearance` | Petugas | Menerbitkan bebas pinjam jika fiturnya aktif |
| `GET /api/me` | Anggota | Melihat data anggota, pinjaman, pengajuan, denda, dan reservasi miliknya |

Anggota hanya boleh melihat dan mengubah data miliknya sendiri.

### 6.4 Endpoint katalog

| Metode dan path | Peran | Kegunaan |
| --- | --- | --- |
| `GET /api/books?q=&category=` | Publik | Mencari judul/pengarang dan memfilter kategori |
| `POST /api/books` | Petugas | Menambah koleksi |

Response katalog harus memuat informasi yang dibutuhkan tampilan, termasuk judul, pengarang, jenis, kategori, jumlah eksemplar, eksemplar tersedia, dan status dapat dipinjam.

### 6.5 Endpoint peminjaman oleh petugas

| Metode dan path | Peran | Kegunaan |
| --- | --- | --- |
| `GET /api/loans` | Petugas | Melihat pinjaman aktif |
| `POST /api/loans` | Petugas | Mencatat peminjaman langsung |
| `POST /api/loans/:id/return` | Petugas | Mencatat pengembalian |
| `POST /api/loans/:id/renew` | Petugas atau anggota pemilik | Memperpanjang pinjaman |
| `POST /api/loans/:id/lost` | Petugas | Mencatat buku hilang/rusak |

Contoh request peminjaman:

```http
POST /api/loans
Authorization: Bearer <token>
Content-Type: application/json

{
  "card": "AGT-003",
  "bookId": "B3"
}
```

Contoh response:

```json
{
  "id": "P101",
  "memberId": "A3",
  "bookId": "B3",
  "borrowedAt": "2026-12-26",
  "dueAt": "2027-01-02",
  "renewals": 0,
  "returnedAt": null,
  "lost": false
}
```

### 6.6 Endpoint pinjam mandiri

| Metode dan path | Peran | Kegunaan |
| --- | --- | --- |
| `GET /api/borrow-requests` | Petugas | Melihat pengajuan yang menunggu diserahkan |
| `POST /api/borrow-requests` | Anggota | Mengajukan peminjaman buku |
| `POST /api/borrow-requests/:id/fulfill` | Petugas | Menyerahkan buku dan mengaktifkan pinjaman |
| `POST /api/borrow-requests/:id/cancel` | Anggota pemilik | Membatalkan pengajuan |

Aturan pinjam mandiri:

- Anggota harus login.
- Buku harus berjenis `buku`.
- Eksemplar harus tersedia.
- Anggota tidak boleh melampaui batas judul.
- Anggota yang diskors, mempunyai denda belum lunas, atau sudah bebas pinjam tidak boleh mengajukan.
- Pengajuan menahan eksemplar sampai batas pengambilan.
- Masa pinjam mulai berjalan saat petugas menyerahkan buku.
- Pengajuan yang kedaluwarsa tidak boleh lagi diserahkan.

### 6.7 Endpoint reservasi

| Metode dan path | Peran | Kegunaan |
| --- | --- | --- |
| `POST /api/reservations` | Anggota | Mengantre buku yang stoknya habis |

Reservasi hanya tersedia pada produk dengan fitur Reservasi dan Portal Anggota. Pada konfigurasi saat ini, produk tersebut adalah SiPustaka Umum.

### 6.8 Endpoint sanksi, penagihan, dan statistik

| Metode dan path | Peran | Fitur | Kegunaan |
| --- | --- | --- | --- |
| `GET /api/fines` | Petugas | Sanksi | Melihat denda belum lunas |
| `POST /api/fines/:id/pay` | Petugas | Sanksi | Menandai denda lunas |
| `GET /api/billing` | Petugas | Penagihan | Melihat pinjaman terlambat dan perkiraan denda |
| `GET /api/stats` | Petugas | Statistik | Melihat ringkasan transaksi dan judul terpopuler |

Endpoint fitur yang tidak dipilih harus menolak permintaan, walaupun pengguna mengetahui URL-nya.

### 6.9 Validasi API

Backend harus memvalidasi:

- JSON yang dikirim valid.
- Field wajib tersedia.
- Tipe data sesuai.
- String tidak kosong untuk field wajib.
- Angka tidak negatif untuk stok, harga, dan parameter.
- ID anggota, buku, pinjaman, pengajuan, dan denda benar-benar ada.
- Peran pengguna sesuai.
- Fitur produk aktif.
- Aturan bisnis sirkulasi terpenuhi.
- Badan permintaan tidak melebihi batas ukuran.

Validasi frontend hanya membantu pengguna; keputusan akhir tetap berada di backend.

## 7. Kebutuhan frontend

Frontend harus:

- Berbahasa Indonesia.
- Dapat digunakan pada laptop dan ponsel mulai lebar 375 piksel.
- Menampilkan katalog tanpa login.
- Menyediakan pencarian judul/pengarang dan filter kategori.
- Menampilkan ketersediaan buku secara jelas.
- Menyesuaikan menu dengan fitur produk.
- Menyesuaikan menu dengan peran pengguna.
- Menampilkan pesan berhasil dan gagal yang dapat dipahami.
- Tidak menampilkan kata sandi, token, atau data anggota lain.
- Menampilkan masukan pengguna sebagai teks agar tidak menjadi HTML berbahaya.
- Tetap dapat dinavigasikan dengan keyboard untuk alur utama.

Layar utama:

| Layar | Pengguna | Isi |
| --- | --- | --- |
| Beranda | Semua | Informasi layanan, pencarian katalog, koleksi pilihan |
| Katalog | Semua | Daftar buku, pencarian, filter, ketersediaan |
| Login | Petugas dan anggota | Formulir login |
| Sirkulasi | Petugas | Peminjaman, pengembalian, perpanjangan, buku hilang, penyerahan pengajuan |
| Anggota | Petugas | Daftar dan pendaftaran anggota, bebas pinjam |
| Denda | Petugas | Denda belum lunas dan pembayaran manual |
| Penagihan | Petugas | Pinjaman terlambat |
| Statistik | Petugas | Ringkasan dan judul terpopuler |
| Pinjaman Saya | Anggota | Pinjaman, pengajuan, denda, perpanjangan, dan reservasi milik anggota |

## 8. Kebutuhan keamanan

1. Kata sandi disimpan dengan hash scrypt dan salt.
2. Token sesi harus acak dan mempunyai masa berlaku.
3. Logout harus mengakhiri sesi di server.
4. Endpoint petugas hanya dapat diakses petugas.
5. Endpoint anggota hanya dapat mengakses data anggota yang login.
6. Fitur yang tidak aktif harus ditolak di backend.
7. Badan permintaan dibatasi ukurannya.
8. Masukan ditampilkan sebagai teks, bukan HTML.
9. Secret deploy disimpan di dashboard hosting.
10. File `.env`, database lokal, token, dan kata sandi asli tidak boleh masuk GitHub.
11. Produk publik harus diakses melalui HTTPS.
12. Akun demo produksi harus memakai kata sandi yang ditentukan melalui secret, bukan kata sandi bawaan kode.

## 9. Kebutuhan pengujian

Pengujian otomatis harus mencakup:

- Validasi konfigurasi produk.
- Batasan C1, C2, dan C3.
- Login, logout, dan pembatasan peran.
- Katalog dan penambahan koleksi.
- Pendaftaran anggota.
- Peminjaman dan batas judul.
- Pengembalian tepat waktu dan terlambat.
- Perpanjangan.
- Denda dan pembayaran.
- Skors.
- Buku hilang/rusak.
- Reservasi.
- Penagihan.
- Bebas pinjam.
- Statistik.
- Pinjam mandiri di ketiga produk.
- Penolakan endpoint fitur yang tidak aktif.
- Integritas database dan transaksi yang gagal.
- Badan permintaan yang terlalu besar.

Perintah pengujian:

```bash
npm test
```

Setiap kebutuhan fungsional Must harus mempunyai minimal satu pengujian otomatis atau alasan tertulis mengapa pengujian manual dipakai.

## 10. Kebutuhan kinerja dan responsivitas

- Katalog berisi 1.000 judul harus dijawab kurang dari satu detik pada persentil ke-95.
- Benchmark harus menyebut jumlah data, jumlah permintaan, lingkungan, dan hasil p95.
- Hasil benchmark lokal tidak boleh diklaim sebagai hasil benchmark cloud.
- Halaman utama harus dapat digunakan pada lebar 375 piksel.
- Tabel lebar harus dapat digulir di dalam bingkainya tanpa merusak tata letak halaman.

Perintah benchmark saat ini:

```bash
npm run benchmark
```

## 11. Variabel lingkungan dan deploy

Variabel lingkungan yang dibutuhkan:

| Variabel | Kegunaan |
| --- | --- |
| `NODE_ENV` | `development` untuk lokal, `production` untuk deploy |
| `PRODUCT_CONFIG` | Path file konfigurasi produk aktif |
| `PORT` | Port server, biasanya disediakan hosting |
| `DB_FILE` | Path file SQLite; jika kosong memakai `data/<id-produk>.db` |
| `PETUGAS_PASSWORD` | Kata sandi awal petugas pada deploy |
| `ANGGOTA_PASSWORD` | Kata sandi awal anggota contoh pada deploy |

Contoh menjalankan produk Kampus secara lokal di PowerShell:

```powershell
$env:PRODUCT_CONFIG = "backend/config/products/kampus.json"
npm start
```

Contoh menjalankan produk Umum:

```powershell
$env:PRODUCT_CONFIG = "backend/config/products/umum.json"
npm start
```

Untuk deploy, tiga layanan memakai basis kode yang sama tetapi `PRODUCT_CONFIG`, database, dan secret masing-masing berbeda.

File `render.yaml` saat ini mendefinisikan:

- `sipustaka-dasar`
- `sipustaka-kampus`
- `sipustaka-umum`

Kata sandi deploy pada `render.yaml` memakai `sync: false`, sehingga nilainya harus diisi melalui dashboard hosting dan tidak ditulis di repository.

## 12. Kebutuhan dokumentasi

Dokumen minimum yang harus tersedia:

| Dokumen | Isi |
| --- | --- |
| SRS | Kebutuhan resmi, model domain, model fitur, FR, NFR, dan keterlacakan |
| `docs/rencana-pengerjaan-per-bagian.md` | Urutan kerja, hasil, dan kriteria selesai |
| `docs/kebutuhan-teknis-database-api.md` | Dokumen ini |
| `docs/api.md` | Referensi endpoint yang ringkas |
| `docs/database.md` | Penjelasan skema dan relasi database |
| `docs/arsitektur.md` | Struktur sistem dan alasan teknologi |
| `docs/keputusan.md` | Keputusan ruang lingkup dan perubahan penting |
| `docs/checklist-review-kelompok.md` | Review dan persetujuan kelompok |
| `docs/checklist-verifikasi.md` | Pemeriksaan sebelum deploy dan pengumpulan |
| README | Cara menjalankan, menguji, men-deploy, dan link produk |

Dokumen harus diperbarui setiap kali fitur, endpoint, skema, atau konfigurasi berubah.

## 13. Keterlacakan teknis

Setiap perubahan penting harus dapat ditelusuri melalui hubungan berikut:

```text
Fitur
  -> Kebutuhan fungsional
  -> Kelas/tabel database
  -> Endpoint API
  -> Layar frontend
  -> Pengujian otomatis
  -> Skenario demo
```

Contoh:

| Fitur | Kebutuhan | Database | API | Pengujian |
| --- | --- | --- | --- | --- |
| Peminjaman | FR-PJM-01 s.d. FR-PJM-05 | `loans`, `members`, `books` | `POST /api/loans` | Batas judul, stok, jenis koleksi |
| Reservasi | FR-RSV-01 | `reservations` | `POST /api/reservations` | Antrean dan penolakan di produk tanpa reservasi |
| Denda | FR-DND-01, FR-DND-02 | `fines`, `loans` | `GET /api/fines`, `POST /api/fines/:id/pay` | Perhitungan dan pembayaran denda |
| Konfigurasi | FR-CFG-01 s.d. FR-CFG-03 | Konfigurasi JSON | `GET /api/product` | Konfigurasi valid dan tidak valid |
| Pinjam mandiri | Usulan FR-PJM-06 s.d. FR-PJM-08 | `borrowRequests`, `loans` | `/api/borrow-requests` | Pengajuan, pembatalan, penyerahan |

## 14. Keputusan terbuka

Hal berikut masih memerlukan keputusan kelompok atau dosen:

1. Folder mana yang menjadi versi final resmi?
2. Apakah pinjam mandiri di semua produk menjadi kebutuhan resmi SRS?
3. Apakah akun anggota di Dasar dan Kampus disebut portal anggota atau hanya akun pinjam mandiri?
4. Berapa lama eksemplar ditahan untuk pengajuan pinjam mandiri?
5. Apakah reservasi mempunyai masa berlaku dan dapat dibatalkan anggota?
6. Apakah bebas pinjam membatalkan reservasi anggota?
7. Apakah tarif denda Rp1.000 per hari dan denda ganti buku lima kali harga dipertahankan?
8. Apakah hosting yang dipilih menyediakan penyimpanan SQLite permanen?
9. Format akhir SRS yang diminta dosen: DOCX, PDF, atau keduanya?
10. Siapa anggota yang bertanggung jawab atas backend, frontend, pengujian, deploy, dan dokumentasi?

Keputusan tersebut harus dicatat di `docs/keputusan.md` sebelum SRS final dikunci.

## 15. Kriteria teknis selesai

Sistem dianggap siap deploy dan demo jika:

- [ ] Tiga konfigurasi produk valid.
- [ ] Konfigurasi tidak valid ditolak.
- [ ] Database ketiga produk dapat dibuat dari skema dan seed.
- [ ] Seluruh pengujian otomatis lulus.
- [ ] Endpoint sesuai peran dan fitur.
- [ ] Frontend sesuai peran dan fitur.
- [ ] Tidak ada secret atau database lokal di GitHub.
- [ ] Tiga produk berhasil di-deploy melalui HTTPS.
- [ ] Persistensi database hosting sudah diuji atau keterbatasannya ditulis jujur.
- [ ] Benchmark mempunyai bukti hasil.
- [ ] SRS, API, database, README, dan demo saling konsisten.
