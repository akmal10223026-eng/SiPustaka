# Urutan Pembuatan SiPustaka Secara Tersusun

Dokumen ini menjelaskan urutan membangun SiPustaka dari awal sampai siap deploy dan demo. Urutannya dibuat berdasarkan ketergantungan antarfitur, bukan berdasarkan bagian yang paling mudah atau paling menarik tampilannya.

## Prinsip utama

SiPustaka **tidak dibuat dengan menyelesaikan seluruh database terlebih dahulu**, dan juga tidak dibuat dengan menyelesaikan seluruh tampilan terlebih dahulu.

Cara yang dipakai adalah **irisan vertikal per fitur**:

```text
Kebutuhan fitur
    -> tabel/kolom database yang dibutuhkan
    -> aturan bisnis di backend
    -> endpoint API
    -> tampilan frontend
    -> pengujian
    -> dokumentasi
```

Contohnya, fitur Katalog dibuat dengan urutan:

```text
Kebutuhan katalog
    -> tabel books
    -> aturan ketersediaan buku
    -> GET /api/books
    -> halaman katalog
    -> pengujian pencarian dan stok
```

Setelah satu fitur selesai dan teruji, barulah lanjut ke fitur berikutnya. Cara ini mencegah database, API, dan tampilan berkembang sendiri-sendiri lalu sulit disatukan.

## Peta urutan pembuatan

| Langkah | Yang dibuat | Alasan urutan |
| --- | --- | --- |
| 0 | Keputusan ruang lingkup | Mencegah fitur berubah di tengah jalan |
| 1 | Kerangka proyek | Menyiapkan tempat frontend, backend, test, dan dokumen |
| 2 | Model fitur dan konfigurasi produk | Inti SPL harus ditentukan sebelum fitur variabel dibuat |
| 3 | Fondasi database | Tabel inti dan seed dibutuhkan fitur berikutnya |
| 4 | Akun, login, dan hak akses | Endpoint petugas/anggota membutuhkan autentikasi |
| 5 | Fitur Katalog | Data buku dibutuhkan peminjaman dan reservasi |
| 6 | Fitur Keanggotaan | Anggota dibutuhkan semua transaksi |
| 7 | Peminjaman dan pengembalian inti | Alur utama sirkulasi perpustakaan |
| 8 | Pinjam mandiri | Bergantung pada akun, katalog, anggota, dan pinjaman |
| 9 | Perpanjangan | Bergantung pada pinjaman aktif |
| 10 | Sanksi: denda, skors, ganti buku | Bergantung pada pengembalian dan buku hilang |
| 11 | Portal anggota dan reservasi | Bergantung pada akun anggota dan stok buku |
| 12 | Penagihan, bebas pinjam, statistik | Bergantung pada pinjaman, denda, dan sanksi |
| 13 | Penyempurnaan frontend | Dilakukan setelah alur dan API stabil |
| 14 | Keamanan dan NFR | Menguji batas akses, kinerja, dan responsivitas |
| 15 | Integrasi tiga produk | Membuktikan satu basis kode menghasilkan tiga produk |
| 16 | GitHub dan review kelompok | Memastikan proses kelompok tercatat |
| 17 | Deploy tiga produk | Menghasilkan link publik |
| 18 | Dokumentasi akhir dan demo | Menyelaraskan SRS, README, refleksi, dan presentasi |

---

## Langkah 0 — Kunci ruang lingkup

### Yang dibuat

- Keputusan versi folder final.
- Daftar fitur Dasar, Kampus, dan Umum.
- Daftar fitur di luar ruang lingkup.
- Keputusan pinjam mandiri, portal anggota, reservasi, dan sanksi.
- Pembagian tanggung jawab anggota.

### File yang diubah

```text
docs/keputusan.md
docs/kebutuhan.md
README.md
```

### Selesai jika

- Kelompok sepakat folder mana yang menjadi versi final.
- Tidak ada fitur besar yang statusnya masih belum diputuskan.
- Setiap anggota tahu bagian yang menjadi tanggung jawabnya.

### Jangan lanjut jika

Masih ada dua versi proyek yang sama-sama dianggap final atau fitur utama masih berubah-ubah.

---

## Langkah 1 — Buat kerangka proyek

### Yang dibuat

Struktur folder frontend dan backend yang eksplisit:

```text
sipustaka/
|-- frontend/
|   |-- index.html
|   |-- style.css
|   `-- app.js
|-- backend/
|   |-- config/products/
|   `-- src/
|-- data/
|-- docs/
|-- scripts/
|-- test/
|-- package.json
`-- render.yaml
```

Pada langkah ini juga dibuat:

- Perintah `npm start`.
- Perintah `npm test`.
- Server kosong yang dapat menyajikan halaman frontend.
- `.gitignore` untuk database lokal, `.env`, dan file sementara.
- README awal berisi cara menjalankan proyek.

### Selesai jika

- Server dapat dinyalakan.
- Halaman awal dapat dibuka di browser.
- Pengujian awal dapat dijalankan.
- Struktur frontend dan backend sudah jelas.

---

## Langkah 2 — Buat model fitur dan konfigurasi tiga produk

### Mengapa langkah ini sebelum fitur lain?

Karena SiPustaka adalah SPL. Sistem harus tahu fitur apa yang aktif sebelum menentukan menu, endpoint, dan aturan yang boleh digunakan.

### Yang dibuat

- Definisi fitur inti.
- Definisi fitur opsional.
- Kelompok XOR Kebijakan Pinjam.
- Kelompok OR Jenis Sanksi.
- Batasan C1, C2, dan C3.
- Validator konfigurasi.
- Konfigurasi Dasar.
- Konfigurasi Kampus.
- Konfigurasi Umum.
- Endpoint `GET /api/product`.

### File utama

```text
backend/src/features.js
backend/config/products/dasar.json
backend/config/products/kampus.json
backend/config/products/umum.json
```

### Pengujian

- Tiga konfigurasi produk diterima.
- Konfigurasi tanpa fitur wajib ditolak.
- Dua kebijakan pinjam sekaligus ditolak.
- Reservasi tanpa portal ditolak.
- Penagihan tanpa denda ditolak.
- Bebas pinjam tanpa sanksi ditolak.

### Selesai jika

Aplikasi dapat dinyalakan sebagai Dasar, Kampus, atau Umum hanya dengan mengganti file konfigurasi.

---

## Langkah 3 — Buat fondasi database

### Mengapa database dibuat di sini?

Database fondasi dibuat setelah model fitur jelas, tetapi sebelum fitur transaksi. Pada langkah ini dibuat skema inti, bukan seluruh aturan bisnis.

### Tabel yang dibuat

```text
members
accounts
books
loans
borrowRequests
reservations
fines
counters
```

### Yang dibuat

- `backend/src/schema.sql`
- Pembukaan database SQLite.
- Pembuatan tabel jika belum ada.
- Foreign key.
- Seed akun dan data contoh.
- Database terpisah untuk Dasar, Kampus, dan Umum.
- Mekanisme transaksi agar perubahan yang gagal dibatalkan.

### File utama

```text
backend/src/schema.sql
backend/src/db.js
backend/src/seed.js
data/dasar.db
data/kampus.db
data/umum.db
```

### Selesai jika

- Tiga database dapat dibuat dari awal.
- Seed dapat dijalankan tanpa menggandakan data.
- Data tetap ada setelah server dimulai ulang.
- File database tidak masuk GitHub.

### Catatan penting

Skema boleh dirancang lengkap sejak awal, tetapi aturan setiap tabel tetap diimplementasikan dan diuji mengikuti fiturnya. Misalnya, tabel `fines` boleh sudah ada, tetapi perhitungan denda baru dibuat pada Langkah 10.

---

## Langkah 4 — Buat akun, login, dan hak akses

### Mengapa sebelum fitur transaksi?

Karena endpoint petugas dan anggota harus dilindungi sejak awal. Jika hak akses ditambahkan belakangan, banyak endpoint harus diubah ulang.

### Yang dibuat

- Hash kata sandi dengan salt.
- Login petugas.
- Login anggota.
- Token sesi.
- Masa berlaku sesi.
- Logout di server.
- Middleware atau pemeriksa peran.
- Penolakan endpoint petugas untuk anggota.
- Penolakan endpoint anggota untuk pengguna yang belum login.

### API

```text
POST /api/login
POST /api/logout
GET  /api/me
```

### Frontend

- Formulir login.
- Nama pengguna dan peran setelah login.
- Tombol logout.
- Menu berubah mengikuti peran.

### Pengujian

- Login benar diterima.
- Kata sandi salah ditolak.
- Token tidak valid ditolak.
- Anggota tidak dapat membuka endpoint petugas.
- Token lama tidak dapat dipakai setelah logout.

### Selesai jika

Petugas dan anggota dapat login, logout, dan hanya mengakses fungsi sesuai perannya.

---

## Langkah 5 — Fitur 1: Katalog

### Mengapa katalog dibuat pertama?

Karena peminjaman, pinjam mandiri, dan reservasi semuanya membutuhkan data buku dan ketersediaan eksemplar.

### Database

Tabel yang dipakai:

```text
books
loans
borrowRequests
```

Pada tahap awal, ketersediaan dihitung dari jumlah eksemplar dikurangi pinjaman aktif dan pengajuan pinjam mandiri yang masih menunggu.

### Backend

- Daftar koleksi.
- Pencarian judul dan pengarang.
- Filter kategori.
- Pengurutan katalog.
- Perhitungan eksemplar tersedia.
- Penambahan koleksi oleh petugas.
- Validasi jenis koleksi, stok, harga, dan kategori.

### API

```text
GET  /api/books?q=&category=
POST /api/books
```

### Frontend

- Beranda dan pencarian katalog.
- Kartu atau tabel buku.
- Label Bisa dipinjam, Sedang habis, dan Baca di tempat.
- Filter kategori.
- Formulir tambah koleksi untuk petugas.

### Pengujian

- Pencarian menemukan buku yang benar.
- Filter kategori bekerja.
- Koleksi selain buku tidak ditandai dapat dipinjam.
- Stok tersedia tidak menjadi negatif.
- Pengunjung dapat melihat katalog tanpa login.
- Pengunjung tidak dapat menambah buku.

### Selesai jika

Pengunjung dapat mencari buku dan melihat ketersediaannya, sedangkan petugas dapat menambah koleksi.

---

## Langkah 6 — Fitur 2: Keanggotaan

### Mengapa setelah katalog?

Karena transaksi peminjaman membutuhkan anggota yang terdaftar. Katalog dan anggota adalah dua data utama sebelum transaksi dibuat.

### Database

Tabel yang dipakai:

```text
members
accounts
counters
```

### Backend

- Pendaftaran anggota.
- Nomor kartu unik.
- Pembuatan akun anggota.
- Pengaturan atau reset kata sandi anggota oleh petugas.
- Daftar anggota untuk petugas.

### API

```text
GET  /api/members
POST /api/members
POST /api/members/:id/account
```

### Frontend

- Layar daftar anggota.
- Formulir pendaftaran anggota.
- Informasi nomor kartu dan username.
- Pesan jika nomor kartu sudah dipakai.

### Pengujian

- Anggota baru tersimpan.
- Nomor kartu duplikat ditolak.
- Akun anggota dapat login.
- Anggota tidak dapat melihat daftar seluruh anggota.

### Selesai jika

Petugas dapat mendaftarkan anggota dan anggota tersebut dapat login dengan akunnya.

---

## Langkah 7 — Fitur 3: Peminjaman dan pengembalian inti

### Mengapa ini fitur inti?

Karena sirkulasi perpustakaan adalah domain utama SiPustaka. Fitur variabel lain bergantung pada transaksi ini.

### Database

Tabel yang dipakai:

```text
members
books
loans
counters
```

### Backend peminjaman

Petugas mencatat peminjaman dengan memeriksa:

- Anggota terdaftar.
- Buku ada dan berjenis `buku`.
- Eksemplar tersedia.
- Anggota belum mencapai batas judul.
- Anggota tidak sedang diskors.
- Anggota tidak mempunyai denda belum lunas.
- Anggota belum dinyatakan bebas pinjam.
- Anggota tidak meminjam judul yang sama dua kali jika aturan itu dipertahankan.
- Masa pinjam mengikuti kebijakan produk.

### Backend pengembalian

- Pinjaman aktif ditandai kembali.
- Tanggal pengembalian dicatat.
- Keterlambatan dihitung.
- Akibat keterlambatan diteruskan ke fitur sanksi pada Langkah 10.

### API

```text
GET  /api/loans
POST /api/loans
POST /api/loans/:id/return
```

### Frontend

- Layar Sirkulasi.
- Formulir peminjaman.
- Daftar pinjaman aktif.
- Tombol pengembalian.
- Pesan penolakan yang jelas.

### Pengujian

- Peminjaman berhasil mengurangi ketersediaan.
- Batas tiga judul pada kebijakan Reguler bekerja.
- Batas sepuluh judul pada kebijakan Panjang bekerja.
- Masa pinjam tujuh dan empat belas hari benar.
- Buku habis tidak dapat dipinjam.
- Koleksi referensi tidak dapat dipinjam.
- Pengembalian membuat eksemplar tersedia lagi.

### Selesai jika

Alur pinjam dan kembali dapat dilakukan dari awal sampai akhir di ketiga produk.

---

## Langkah 8 — Fitur 4: Pinjam mandiri

### Mengapa setelah peminjaman inti?

Karena pinjam mandiri bukan transaksi yang sepenuhnya baru. Fitur ini membuat pengajuan terlebih dahulu, lalu petugas menyerahkan buku dan pinjaman aktif dibuat dengan aturan Langkah 7.

### Database

Tabel yang dipakai:

```text
borrowRequests
members
books
loans
```

### Backend

- Anggota mengajukan buku dari katalog.
- Eksemplar ditahan selama pengajuan menunggu.
- Anggota dapat membatalkan pengajuan.
- Pengajuan kedaluwarsa setelah batas pengambilan.
- Petugas melihat pengajuan yang menunggu.
- Petugas menyerahkan buku.
- Pinjaman aktif dibuat saat buku diserahkan.
- Masa pinjam mulai berjalan saat penyerahan.

### API

```text
GET  /api/borrow-requests
POST /api/borrow-requests
POST /api/borrow-requests/:id/fulfill
POST /api/borrow-requests/:id/cancel
```

### Frontend

- Tombol Pinjam Buku di katalog.
- Status pengajuan di Pinjaman Saya.
- Tombol batal untuk anggota.
- Daftar pengajuan dan tombol Serahkan buku untuk petugas.

### Pengujian

- Pengajuan mengurangi ketersediaan.
- Pembatalan mengembalikan ketersediaan.
- Pengajuan kedaluwarsa tidak dapat diserahkan.
- Penyerahan membuat pinjaman aktif.
- Anggota tidak dapat membatalkan pengajuan anggota lain.
- Fitur bekerja di Dasar, Kampus, dan Umum jika keputusan itu dipertahankan.

### Selesai jika

Anggota dapat mengajukan, membatalkan, dan menerima buku melalui petugas tanpa melanggar batas pinjam.

---

## Langkah 9 — Fitur 5: Perpanjangan

### Mengapa setelah pinjaman aktif stabil?

Karena perpanjangan mengubah tanggal jatuh tempo pinjaman yang sudah ada.

### Database

Kolom yang dipakai:

```text
loans.dueAt
loans.renewals
reservations
```

### Backend

- Perpanjangan maksimal dua kali.
- Setiap perpanjangan menambah masa pinjam sesuai kebijakan.
- Pinjaman terlambat tidak dapat diperpanjang.
- Pinjaman yang bukunya direservasi anggota lain tidak dapat diperpanjang.
- Produk tanpa fitur Perpanjangan menolak endpoint.

### API

```text
POST /api/loans/:id/renew
```

### Frontend

- Tombol Perpanjang untuk petugas atau anggota pemilik.
- Jumlah perpanjangan dan tanggal jatuh tempo baru ditampilkan.

### Pengujian

- Perpanjangan pertama dan kedua berhasil.
- Perpanjangan ketiga ditolak.
- Perpanjangan pinjaman terlambat ditolak.
- Perpanjangan di Dasar ditolak.

### Selesai jika

Perpanjangan bekerja di Kampus dan Umum, tetapi tidak tersedia di Dasar.

---

## Langkah 10 — Fitur 6: Sanksi

Sanksi dibuat dalam tiga sublangkah karena setiap jenis sanksi mempunyai aturan berbeda.

### Langkah 10A — Denda keterlambatan

#### Database

```text
fines
loans
members
```

#### Backend

- Hitung hari keterlambatan.
- Kalikan dengan tarif per hari.
- Simpan denda sebagai bilangan bulat rupiah.
- Anggota dengan denda belum lunas tidak dapat meminjam.
- Petugas menandai denda lunas.

#### API

```text
GET  /api/fines
POST /api/fines/:id/pay
```

### Langkah 10B — Skors

#### Database

```text
members.suspendedUntil
loans
```

#### Backend

- Tentukan lama skors dari hari keterlambatan.
- Anggota yang masih diskors tidak dapat meminjam atau mengajukan pinjam mandiri.
- Setelah tanggal skors lewat, anggota dapat meminjam lagi.

### Langkah 10C — Ganti buku hilang/rusak

#### Database

```text
books.copies
loans.lost
fines
```

#### Backend

- Petugas mencatat buku hilang/rusak.
- Jumlah eksemplar berkurang.
- Denda dihitung dari harga buku dikali pengali yang disepakati.
- Denda buku hilang tidak dicampur dengan denda keterlambatan.

#### API

```text
POST /api/loans/:id/lost
```

### Frontend

- Layar Denda.
- Informasi skors anggota.
- Tombol catat buku hilang/rusak.
- Tombol tandai denda lunas.

### Pengujian

- Perhitungan denda benar.
- Pembayaran denda membuka kembali hak pinjam.
- Skors aktif menolak peminjaman.
- Skors yang sudah lewat tidak menolak peminjaman.
- Buku hilang mengurangi stok dan membuat denda yang benar.
- Produk tanpa jenis sanksi terkait menolak endpoint-nya.

### Selesai jika

Akibat keterlambatan dan buku hilang sesuai konfigurasi setiap produk.

---

## Langkah 11 — Fitur 7: Portal anggota dan reservasi

### Mengapa setelah akun dan transaksi inti?

Karena portal menampilkan data transaksi anggota, sedangkan reservasi bergantung pada stok dan antrean.

### Portal anggota

Anggota dapat melihat:

- Data dirinya.
- Pinjaman aktif.
- Pengajuan pinjam mandiri.
- Denda.
- Reservasi.
- Status skors atau bebas pinjam.

### Reservasi

- Hanya untuk buku yang stoknya habis.
- Hanya pada produk dengan Portal Anggota dan Reservasi.
- Satu anggota tidak dapat mengantre judul yang sama dua kali.
- Antrean mengikuti urutan waktu.
- Buku yang kembali diprioritaskan untuk antrean pertama.

### API

```text
GET  /api/me
POST /api/reservations
```

### Frontend

- Layar Pinjaman Saya.
- Tombol Reservasi pada buku yang habis.
- Status antrean anggota.

### Pengujian

- Anggota hanya melihat datanya sendiri.
- Reservasi buku tersedia ditolak jika aturan mengharuskan stok habis.
- Reservasi duplikat ditolak.
- Reservasi di Dasar dan Kampus ditolak.
- Reservasi di Umum berhasil.

### Selesai jika

Portal dan reservasi menjadi pembeda yang jelas untuk SiPustaka Umum.

---

## Langkah 12 — Fitur 8: Penagihan, bebas pinjam, dan statistik

### Mengapa dibuat terakhir di antara fitur bisnis?

Karena ketiganya membaca atau menyimpulkan data dari fitur sebelumnya.

### Penagihan

- Menampilkan pinjaman yang sudah melewati jatuh tempo.
- Menghitung perkiraan denda.
- Hanya tersedia jika Denda Keterlambatan dan Penagihan aktif.

```text
GET /api/billing
```

### Bebas pinjam

- Anggota tidak mempunyai pinjaman aktif.
- Anggota tidak mempunyai denda belum lunas.
- Anggota tidak sedang diskors.
- Tanggal bebas pinjam dicatat.
- Setelah bebas pinjam, anggota tidak dapat meminjam lagi.

```text
POST /api/members/:id/clearance
```

### Statistik

- Jumlah koleksi.
- Jumlah anggota.
- Jumlah pinjaman.
- Pinjaman aktif dan terlambat.
- Judul terpopuler.
- Ringkasan lain yang disepakati.

```text
GET /api/stats
```

### Frontend

- Layar Penagihan.
- Tombol Bebas Pinjam pada data anggota.
- Layar Statistik.

### Pengujian

- Pinjaman belum terlambat tidak masuk penagihan.
- Bebas pinjam ditolak jika masih ada kewajiban.
- Statistik sesuai data transaksi.
- Endpoint ditolak pada produk tanpa fiturnya.

### Selesai jika

Fitur pendukung Kampus dan Umum bekerja tanpa mengubah aturan transaksi inti.

---

## Langkah 13 — Penyempurnaan frontend

### Mengapa tampilan disempurnakan setelah fitur stabil?

Karena perubahan API dan aturan bisnis dapat mengubah tombol, formulir, dan status yang harus ditampilkan. Tampilan awal tetap dibuat pada setiap fitur, tetapi penyempurnaan visual dilakukan setelah alur stabil.

### Yang dibuat

- Beranda informasi perpustakaan.
- Header dan navigasi yang konsisten.
- Pencarian katalog yang menonjol.
- Kartu buku dan status ketersediaan.
- Menu berdasarkan produk dan peran.
- Pesan berhasil dan gagal.
- Tampilan ponsel dan laptop.
- Navigasi keyboard untuk alur utama.
- Keadaan kosong, misalnya katalog tidak ditemukan atau tidak ada pinjaman.

### Selesai jika

- Semua alur utama dapat dilakukan tanpa mengubah URL manual.
- Tidak ada tombol fitur yang tidak aktif.
- Tampilan tetap rapi pada lebar 375 piksel.
- Pengguna memahami status buku, pinjaman, pengajuan, dan denda.

---

## Langkah 14 — Keamanan dan kebutuhan non-fungsional

### Yang diperiksa

- Hash kata sandi.
- Sesi dan logout.
- Hak akses endpoint.
- Fitur tidak aktif ditolak backend.
- Batas ukuran request.
- Masukan pengguna ditampilkan sebagai teks.
- Secret tidak masuk repository.
- Database lokal tidak masuk repository.
- Benchmark katalog 1.000 judul.
- Responsivitas.
- Integritas transaksi database.

### Selesai jika

- Pengujian keamanan dasar lulus.
- Benchmark mempunyai hasil p95 dan lingkungan pengujian yang jelas.
- Klaim NFR sesuai bukti yang tersedia.

---

## Langkah 15 — Integrasi dan pengujian tiga produk

Pada langkah ini aplikasi dijalankan tiga kali dengan konfigurasi berbeda.

### Pemeriksaan Dasar

- Kebijakan Reguler.
- Pinjam mandiri.
- Skors.
- Tidak ada perpanjangan, reservasi, denda, penagihan, bebas pinjam, dan statistik.

### Pemeriksaan Kampus

- Kebijakan Reguler.
- Pinjam mandiri.
- Perpanjangan.
- Denda, ganti buku, penagihan, bebas pinjam, dan statistik.
- Tidak ada reservasi.

### Pemeriksaan Umum

- Kebijakan Panjang.
- Pinjam mandiri.
- Perpanjangan.
- Portal anggota dan reservasi.
- Skors dan statistik.
- Tidak ada denda, penagihan, dan bebas pinjam.

### Selesai jika

Perbedaan ketiga produk terlihat di menu, API, dan aturan bisnis, walaupun basis kodenya sama.

---

## Langkah 16 — GitHub dan review kelompok

### Yang dibuat

- Repository kelompok.
- `.gitignore`.
- Branch utama.
- Commit setiap anggota dari akunnya sendiri.
- Pesan commit yang menyebut fitur atau ID kebutuhan.
- Checklist review kelompok.
- CI untuk menjalankan `npm test`.

### Selesai jika

- Repository hanya berisi versi final.
- Tidak ada database lokal atau secret.
- Setiap anggota dapat menjelaskan bagian yang dikerjakannya.
- Pengujian otomatis lulus di CI.

---

## Langkah 17 — Deploy tiga produk

### Yang dibuat

Tiga layanan dari basis kode yang sama:

```text
sipustaka-dasar
sipustaka-kampus
sipustaka-umum
```

Setiap layanan mempunyai:

- `PRODUCT_CONFIG` berbeda.
- Database berbeda.
- Secret kata sandi berbeda atau dikelola terpisah.
- Link HTTPS sendiri.

### Pengujian setelah deploy

- Ketiga link dapat dibuka.
- Login berhasil.
- Fitur pembeda sesuai produk.
- Data tetap ada setelah layanan dimulai ulang.
- Benchmark cloud dilakukan jika diklaim dalam SRS.

### Selesai jika

Dosen dapat membuka tiga link publik dan melihat perbedaan produk tanpa menjalankan server lokal.

---

## Langkah 18 — Dokumentasi akhir dan demo

### Dokumentasi

- SRS final.
- README.
- Dokumentasi API.
- Dokumentasi database.
- Arsitektur dan model fitur.
- Checklist verifikasi.
- Catatan penggunaan AI.
- Refleksi kelompok.
- Pembagian tugas.

### Demo

Urutan demo mengikuti urutan pembuatan:

1. Jelaskan domain dan model fitur.
2. Tunjukkan konfigurasi tiga produk.
3. Tunjukkan katalog.
4. Tunjukkan anggota.
5. Lakukan peminjaman dan pengembalian.
6. Tunjukkan pinjam mandiri.
7. Tunjukkan perpanjangan.
8. Tunjukkan sanksi.
9. Tunjukkan portal dan reservasi.
10. Tunjukkan penagihan, bebas pinjam, dan statistik.
11. Tunjukkan konfigurasi tidak valid yang ditolak.
12. Tutup dengan pengujian, deploy, keterbatasan, dan refleksi.

### Selesai jika

SRS, aplikasi, repository, link deploy, dan penjelasan kelompok saling konsisten.

---

## Urutan singkat untuk diingat

```text
0  Kunci ruang lingkup
1  Kerangka proyek
2  Model fitur dan konfigurasi
3  Fondasi database
4  Akun dan hak akses
5  Katalog
6  Keanggotaan
7  Peminjaman dan pengembalian
8  Pinjam mandiri
9  Perpanjangan
10 Sanksi
11 Portal dan reservasi
12 Penagihan, bebas pinjam, statistik
13 Penyempurnaan frontend
14 Keamanan dan NFR
15 Integrasi tiga produk
16 GitHub dan review kelompok
17 Deploy
18 Dokumentasi dan demo
```

## Aturan selama pengerjaan

1. Satu langkah diselesaikan dan diuji sebelum lanjut.
2. Setiap fitur dibuat dari database, backend, API, frontend, sampai pengujian.
3. Fitur variabel harus ditolak di backend jika tidak dipilih dalam konfigurasi.
4. Perubahan aturan bisnis harus diikuti perubahan SRS dan pengujian.
5. Tampilan tidak boleh menjadi satu-satunya pengaman hak akses.
6. Bug pada langkah awal diperbaiki sebelum membangun fitur yang bergantung padanya.
7. Setelah Langkah 0, fitur baru tidak ditambahkan tanpa keputusan kelompok.
