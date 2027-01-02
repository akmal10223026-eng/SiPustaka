# SRS: Lini Produk Sirkulasi Perpustakaan SiPustaka

**Software Requirements Specification — Revisi 2 Januari 2027**

| Anggota kelompok | NIM |
|---|---|
| Asrori Muhtarom | 10223025 |
| Akmal Fauzi | 10223006 |
| Elsa Hendrayani | 10223118 |
| Rahma Laila Rasyid | 10223014 |

> Dokumen ini adalah revisi SRS SiPustaka 26 Desember 2026 agar sesuai dengan implementasi website saat ini: dua produk, **SiPustaka Kampus** dan **SiPustaka Umum**, dari satu basis kode. Perubahan yang berbeda dari SRS awal ditandai pada riwayat revisi dan Lampiran A. Perubahan tersebut **masih perlu persetujuan kelompok dan dosen** sebelum dinyatakan sebagai kebutuhan resmi final; dokumen ini tidak mengklaim persetujuan itu sudah diberikan.

## Riwayat revisi

| Versi | Tanggal | Perubahan | Status persetujuan |
|---|---|---|---|
| 1.0 | 26 Desember 2026 | SRS awal: tiga produk (Dasar, Kampus, Umum), identitas anggota nomor kartu, portal anggota hanya pada produk berportal. | Dokumen awal kelompok |
| 1.1 | 26 Desember 2026 | Beranda informasi publik, katalog cari/filter/urut, pinjam mandiri di semua produk, login email + kata sandi SiPustaka, tanpa nomor kartu, buku hilang/rusak dipisahkan dengan tarif dan keterangan. | Perlu persetujuan kelompok/dosen |
| 1.2 | 27 Desember 2026 | Produk Dasar dihapus dan layanannya disatukan ke Umum; email login dibedakan per produk; hapus anggota dengan anonimisasi riwayat. | Perlu persetujuan kelompok/dosen |
| 1.3 | 27 Desember 2026 | Reservasi kedaluwarsa 3 hari, verifikasi email, lupa kata sandi, akun petugas pribadi admin/petugas, sampul ISBN dan pagination katalog, audit log, backup otomatis, Docker sebagai opsi tambahan. | Perlu persetujuan kelompok/dosen |
| 1.4 | 29 Desember 2026 | Deploy diarahkan ke Railway: dua service dari satu repository dengan volume persisten per produk; petugas dapat menandai email anggota terverifikasi secara manual bila pengiriman email verifikasi belum dikonfigurasi. | Perlu persetujuan kelompok/dosen |
| 1.5 | 29 Desember 2026 | Deploy publik selesai di Railway dari repository GitHub `akmal10223026-eng/SiPustaka`; tautan Kampus dan Umum dicatat di lampiran, masing-masing service memakai volume persisten sendiri (`/app/data`) dan database SQLite terpisah. | Tautan terverifikasi 29 Desember 2026 |
| 1.7 | 2 Januari 2027 | Ganti buku hilang/rusak dicatat di Kampus dan Umum dengan sanksi berbeda: Kampus tarif uang, Umum skors dan penggantian eksemplar fisik; denda keterlambatan dan penagihan tetap hanya Kampus, skors tetap hanya Umum. | Perlu persetujuan kelompok/dosen |
| 1.6 | 2 Januari 2027 | Formulir lupa kata sandi dan kirim ulang verifikasi dihapus karena pengiriman email belum dikonfigurasi, diganti arahan menghubungi petugas di +62 822-9553-3585; antrean reservasi tampil untuk petugas di Sirkulasi; petugas dapat mengganti kata sandi sendiri; status bebas pinjam tampil ke anggota; bagian denda tidak tampil pada produk tanpa fitur denda. | Perlu persetujuan kelompok/dosen |

## 1. Pendahuluan

### 1.1 Tujuan

Dokumen ini menetapkan kebutuhan SiPustaka: bagian yang sama pada semua produk, bagian yang bervariasi, aturan bisnis sirkulasi, kebutuhan fungsional dan nonfungsional, model data, antarmuka, serta ketertelusuran kebutuhan ke fitur, produk, dan pengujian. Pembacanya adalah dosen penilai, anggota kelompok, pengembang, dan penguji.

### 1.2 Ruang lingkup

Termasuk dalam ruang lingkup:

- Beranda informasi publik dan katalog koleksi.
- Keanggotaan tanpa nomor kartu; identitas anggota adalah nama dan email terdaftar pada produk tersebut.
- Akun anggota pada semua produk, login email dan kata sandi khusus SiPustaka, verifikasi email, dan lupa kata sandi.
- Akun petugas pribadi dengan peran admin dan petugas.
- Peminjaman langsung oleh petugas dan pinjam mandiri oleh anggota.
- Pengembalian, perpanjangan, portal anggota, dan reservasi.
- Sanksi berupa denda keterlambatan, suspensi/skors, dan penggantian buku hilang/rusak.
- Penagihan, bebas pinjam, statistik, audit log, dan backup database.
- Konfigurasi produk dari model fitur untuk menghasilkan Kampus dan Umum.
- Menjalankan aplikasi secara biasa dengan Node.js atau sebagai opsi tambahan dengan Docker.

Tidak termasuk dalam ruang lingkup:

- Pembayaran daring; petugas menandai denda lunas secara manual.
- Pengadaan koleksi dan katalogisasi bibliografis lengkap.
- Repository karya ilmiah, e-library/e-book, unggah karya, dan CMS berita.
- Notifikasi email/pesan untuk pengingat jatuh tempo, penagihan, atau promosi. Email hanya dipakai untuk verifikasi alamat email dan reset kata sandi.
- Login dengan akun Google atau penyedia identitas eksternal lain.

### 1.3 Definisi

| Istilah | Arti |
|---|---|
| SPL | *Software product line*: keluarga produk yang dibangun dari aset inti bersama dan variasi yang dikelola. |
| Fitur | Karakteristik yang terlihat oleh pengguna dan dapat dipilih atau tidak dipilih untuk suatu produk. |
| Model fitur | Pohon fitur dengan relasi wajib, opsional, OR, dan XOR, ditambah batasan lintas-pohon. |
| Konfigurasi produk | Pilihan fitur dan parameter yang valid dan mendefinisikan satu produk. |
| Sirkulasi | Peminjaman, pengajuan pinjam mandiri, penyerahan buku, pengembalian, perpanjangan, reservasi, sanksi, penagihan, bebas pinjam, dan statistik. |
| Pinjam mandiri | Anggota mengajukan peminjaman dari katalog; eksemplar ditahan; pinjaman aktif baru dimulai ketika petugas menyerahkan buku fisik. |
| Portal anggota | Layanan lanjutan anggota pada Umum, terutama reservasi dan riwayat/status reservasi. Akun dan Pinjaman Saya dasar tersedia pada kedua produk untuk pinjam mandiri. |
| Skors/suspensi | Larangan meminjam sementara karena keterlambatan. |
| Bebas pinjam | Keterangan bahwa anggota tidak mempunyai tanggungan pinjaman/denda pada produk Kampus. |
| Audit log | Catatan aktivitas penting beserta aktor, peran, waktu, entitas, dan detail. |

### 1.4 Konvensi

- ID kebutuhan fungsional berbentuk `FR-<area>-<nomor>`; kebutuhan nonfungsional berbentuk `NFR-<nomor>`.
- Setiap kebutuhan fungsional menyebut fitur pemiliknya. “Inti” berarti kebutuhan ada pada Kampus dan Umum.
- Prioritas memakai MoSCoW: **Must** (wajib), **Should** (sebaiknya ada), dan **Could** (boleh ada).
- Tanggal disimpan sebagai teks `YYYY-MM-DD`; zona waktu Asia/Jakarta.
- Uang disimpan sebagai bilangan bulat rupiah.

## 2. Deskripsi umum

Setiap produk SiPustaka adalah aplikasi web untuk satu perpustakaan. Fitur aktif ditentukan oleh file konfigurasi produk yang dibaca saat aplikasi dinyalakan. Kampus dan Umum memakai basis kode yang sama, tetapi konfigurasi, database, dan akunnya terpisah; data tidak tersinkron antarproduk.

### 2.1 Perspektif produk

SiPustaka menggantikan pencatatan manual sirkulasi. Server menyediakan API JSON dan antarmuka web satu halaman. Frontend dan backend berada dalam folder terpisah untuk kejelasan struktur, tetapi tetap satu aplikasi monolit: backend menyajikan frontend dan API dari server yang sama.

### 2.2 Aktor dan kelompok pengguna

| Aktor | Peran | Ada di |
|---|---|---|
| Pengunjung | Melihat beranda dan mencari katalog tanpa login. | Kampus, Umum |
| Anggota | Login, melihat Pinjaman Saya, mengajukan pinjam mandiri, membatalkan pengajuan, memperpanjang pinjaman sendiri, mengganti kata sandi, dan pada Umum membuat/membatalkan reservasi. | Kampus, Umum |
| Petugas | Mengelola koleksi, anggota, sirkulasi, penyerahan buku, pengembalian, denda, dan melihat audit log sesuai fitur produk. | Kampus, Umum |
| Admin | Petugas dengan hak tambahan mengelola akun petugas dan backup database. | Kampus, Umum |

### 2.3 Lingkungan operasi

- Klien: peramban web modern pada laptop atau ponsel, lebar 375 px ke atas.
- Server: Node.js 22.13 atau lebih baru, hanya modul bawaan Node.js saat runtime.
- Basis data: SQLite melalui `node:sqlite`, satu file per produk.
- Cara jalan utama: `npm run start:all` menjalankan Kampus pada port 3000 dan Umum pada port 3002.
- Cara jalan alternatif: Docker Compose menjalankan dua container dari satu image; Kampus pada port 3000 dan Umum pada port 3002.
- Pengiriman email verifikasi/reset nyata memerlukan konfigurasi layanan email Resend; tanpa konfigurasi itu mode lokal menampilkan tautan pratinjau dan petugas dapat memverifikasi email anggota secara manual dari menu Anggota.

### 2.4 Batasan

- Antarmuka berbahasa Indonesia.
- Konfigurasi harus memenuhi model fitur; aplikasi menolak berjalan jika konfigurasi tidak valid.
- Kata sandi demo hanya untuk lokal. Pada production kata sandi awal wajib diatur melalui secret/variabel lingkungan.
- File database, backup, dan `.env` tidak boleh di-commit ke repositori.
- Sampul asli dapat berasal dari URL sampul atau Open Library; bila gambar tidak tersedia/gagal dimuat, sistem menampilkan sampul desain CSS sebagai cadangan.

### 2.5 Asumsi dan ketergantungan

- Petugas mencocokkan nama dan email anggota saat menyerahkan buku; kampus tidak menerbitkan kartu anggota sehingga nomor kartu tidak dipakai.
- Satu instalasi/produk melayani satu perpustakaan dengan satu server dan satu file database.
- Tarif denda, skors, masa tahan pengajuan, dan masa berlaku reservasi adalah kebijakan rancangan yang dicatat dalam dokumen ini.
- Pada hosting tanpa penyimpanan persisten, file SQLite dan backup dapat hilang saat server dibuat ulang; deploy harus memeriksa persistensi penyimpanan.
- Email verifikasi/reset benar-benar terkirim hanya bila `RESEND_API_KEY`, `EMAIL_FROM`, dan `APP_BASE_URL` dikonfigurasi.

## 3. Model variabilitas dan produk

### 3.1 Model fitur

Fitur wajib pada semua produk:

- Katalog
- Keanggotaan
- Peminjaman
- Pengembalian
- Pinjam Mandiri

Grup XOR Kebijakan Pinjam: tepat satu dari:

- Reguler: 7 hari, maksimal 3 judul.
- Panjang: 14 hari, maksimal 10 judul.

Fitur opsional:

- Perpanjangan
- Portal Anggota
- Reservasi
- Sanksi
- Penagihan
- Bebas Pinjam
- Statistik

Grup OR jenis Sanksi: produk yang memilih Sanksi mempunyai minimal satu dari Denda Keterlambatan, Suspensi, dan Ganti Buku.

### 3.2 Batasan lintas-pohon

| ID | Aturan | Formula | Alasan |
|---|---|---|---|
| C1 | Reservasi membutuhkan Portal Anggota | `reservasi → portalAnggota` | Anggota membuat dan mengelola reservasi sendiri. |
| C2 | Penagihan membutuhkan Denda Keterlambatan | `penagihan → dendaKeterlambatan` | Daftar penagihan memuat perkiraan denda. |
| C3 | Bebas Pinjam membutuhkan Sanksi | `bebasPinjam → sanksi` | Kewajiban sanksi harus diperiksa sebelum bebas pinjam diterbitkan. |

Validator konfigurasi memeriksa fitur wajib, grup XOR/OR, batasan C1–C3, dan kesesuaian parameter tarif dengan fitur pemiliknya.

### 3.3 Dua produk yang dihasilkan

Produk Dasar pada SRS awal **dihapus** pada revisi 27 Desember 2026. Alasannya, perbedaan layanan Dasar dan Umum dinilai tidak cukup penting untuk dipertahankan sebagai produk terpisah; kebutuhan perpustakaan kecil/sekolah/komunitas dilayani oleh Umum. Penghapusan ini masih perlu persetujuan kelompok/dosen.

| Fitur/kebijakan | SiPustaka Kampus | SiPustaka Umum |
|---|---|---|
| Sasaran | Mahasiswa/perpustakaan kampus | Warga/perpustakaan publik |
| Kebijakan pinjam | Reguler 7 hari, maks. 3 judul | Panjang 14 hari, maks. 10 judul |
| Email login anggota | Wajib `@student.sttcipasung.ac.id` | Email pribadi valid, misalnya Gmail/Yahoo |
| Pinjam mandiri | Ya | Ya |
| Perpanjangan | Ya, maks. 2 kali | Ya, maks. 2 kali |
| Portal anggota lanjutan | Tidak | Ya |
| Reservasi | Tidak | Ya, berlaku 3 hari |
| Denda keterlambatan | Ya, Rp1.000/hari | Tidak |
| Suspensi/skors | Tidak | Ya |
| Ganti buku hilang/rusak | Ya | Tidak |
| Penagihan | Ya | Tidak |
| Bebas pinjam | Ya | Tidak |
| Statistik | Ya | Ya |
| Database | `data/kampus.db` | `data/umum.db` |
| Alamat lokal | `http://localhost:3000` | `http://localhost:3002` |

## 4. Model domain dan data

### 4.1 Kelas domain

| Kelas | Fitur | Deskripsi |
|---|---|---|
| Account | Inti | Akun login anggota atau petugas; menyimpan nama petugas, email, peran, peran petugas admin/petugas, status aktif, status verifikasi email, dan hash kata sandi. |
| Member | Inti | Anggota perpustakaan yang dikenali dari nama dan email; dapat memiliki status skors, bebas pinjam, dan penanda terhapus/anonim. |
| Book | Inti | Judul koleksi beserta pengarang, jenis, kategori, eksemplar, harga, ISBN, dan URL sampul. |
| BorrowRequest | Pinjam Mandiri | Pengajuan anggota untuk mengambil buku fisik; memiliki tanggal pengajuan, kedaluwarsa, status, dan tanggal penyerahan/pembatalan. |
| Loan | Inti | Satu transaksi peminjaman satu judul oleh satu anggota. |
| Reservation | Reservasi | Antrean anggota untuk judul yang tidak tersedia; memiliki masa berlaku dan status aktif/dibatalkan/kedaluwarsa. |
| Fine | Sanksi | Denda keterlambatan, buku hilang, atau buku rusak, termasuk kondisi, keterangan, harga dasar, dan pengali. |
| AuthToken | Inti | Hash token sekali pakai untuk verifikasi email atau reset kata sandi. |
| AuditLog | Inti | Catatan aktivitas penting beserta aktor dan detailnya. |

### 4.2 Enumerasi

| Enumerasi | Nilai |
|---|---|
| Role | `petugas`, `anggota` |
| StaffRole | `admin`, `petugas` |
| CollectionType | `buku`, `referensi`, `skripsi`, `majalah`, `jurnal` |
| BorrowRequestStatus | `pending`, `fulfilled`, `cancelled` |
| ReservationStatus | `active`, `cancelled`, `expired` |
| FineKind | `keterlambatan`, `buku hilang`, `buku rusak`; nilai lama `buku hilang/rusak` hanya untuk riwayat lama |
| BookCondition | `hilang`, `rusak-ringan`, `rusak-sedang`, `rusak-berat` |
| AuthTokenPurpose | `verify-email`, `reset-password` |

### 4.3 Skema basis data

Satu produk memakai satu file SQLite. Tabel utama:

| Tabel | Isi |
|---|---|
| `accounts` | Akun anggota/petugas, hash kata sandi, email, nama, peran petugas, status aktif, verifikasi email |
| `members` | Anggota, email unik, skors, bebas pinjam, penanda terhapus |
| `books` | Koleksi, eksemplar, harga, kategori, ISBN, URL sampul |
| `borrowRequests` | Pengajuan pinjam mandiri dan statusnya |
| `loans` | Peminjaman, jatuh tempo, perpanjangan, pengembalian, kondisi hilang/rusak |
| `reservations` | Reservasi, masa berlaku, status, pembatalan |
| `fines` | Denda dan rincian kondisi/keterangan/tarif |
| `authTokens` | Hash token verifikasi/reset, kedaluwarsa, pemakaian |
| `auditLogs` | Audit aktivitas |
| `counters` | Nomor urut ID berikutnya |

Database lama dimigrasikan otomatis saat server dimulai untuk kolom/fitur baru, termasuk penghapusan kolom nomor kartu lama.

## 5. Aturan bisnis

1. Hanya koleksi berjenis `buku` yang dapat dipinjam, diajukan untuk dipinjam mandiri, atau direservasi.
2. Jatuh tempo pinjaman adalah tanggal penyerahan/peminjaman ditambah lama pinjam kebijakan produk.
3. Batas judul menghitung pinjaman aktif dan pengajuan pinjam mandiri yang masih menunggu diambil.
4. Anggota tidak dapat meminjam/mengajukan judul yang sama dua kali secara bersamaan.
5. Eksemplar tersedia adalah jumlah eksemplar dikurangi pinjaman aktif dan pengajuan pinjam mandiri yang belum kedaluwarsa. Reservasi aktif menahan prioritas antrean untuk eksemplar yang kembali/tersedia.
6. Pengajuan pinjam mandiri berlaku 2 hari. Selama aktif, satu eksemplar ditahan. Pengajuan dapat dibatalkan anggota pemilik atau petugas.
7. Pinjaman dari pengajuan baru aktif setelah petugas menyerahkan buku; masa pinjam mulai pada tanggal penyerahan.
8. Perpanjangan maksimal 2 kali, masing-masing menambah satu lama pinjam. Pinjaman terlambat atau judul yang direservasi anggota lain tidak dapat diperpanjang.
9. Denda keterlambatan Kampus adalah hari terlambat × Rp1.000. Anggota dengan denda belum lunas tidak dapat meminjam/mengajukan/reservasi baru.
10. Skors Umum adalah satu hari skors per hari keterlambatan, dihitung dari tanggal pengembalian atau akhir skors yang masih berjalan.
11. Tarif buku hilang/rusak Kampus: hilang 5× harga, rusak berat 5× harga, rusak sedang 2× harga, rusak ringan sebesar biaya perbaikan yang dimasukkan petugas dengan maksimum 1× harga. Denda keterlambatan dihitung terpisah.
12. Stok berkurang satu untuk buku hilang dan rusak berat; tidak berkurang untuk rusak sedang dan rusak ringan.
13. Reservasi Umum berlaku 3 hari sejak dibuat. Hanya reservasi aktif yang belum kedaluwarsa yang dihitung dalam antrean; riwayat dibatalkan/kedaluwarsa tetap terlihat anggota.
14. Anggota yang diskors, mempunyai denda belum lunas, sudah bebas pinjam, atau sudah dihapus tidak dapat membuat pinjaman/pengajuan/reservasi baru sesuai aturan produk.
15. Bebas pinjam Kampus hanya diterbitkan bila tidak ada pinjaman aktif, pengajuan aktif, reservasi aktif, dan denda belum lunas. Setelah bebas pinjam, anggota tidak dapat meminjam lagi pada produk itu.
16. Penghapusan anggota ditolak bila masih ada pinjaman aktif, pengajuan menunggu diambil, reservasi aktif, atau denda belum lunas.
17. Anggota terhapus tanpa riwayat dihapus permanen. Anggota berriwayat dianonimkan menjadi “Anggota terhapus”, email dan akun login dihapus, riwayat transaksi dipertahankan untuk audit.
18. Email anggota unik dalam satu produk. Kampus mewajibkan domain `student.sttcipasung.ac.id`; Umum menerima email pribadi yang valid.
19. Kata sandi SiPustaka minimal 8 dan maksimal 128 karakter, disimpan sebagai hash scrypt dengan salt. Lima login gagal dalam 15 menit dibatasi sementara.
20. Anggota/petugas baru dan email yang diganti belum terverifikasi. Login tetap boleh sebelum verifikasi, tetapi pinjam mandiri dan reservasi menunggu verifikasi email. Akun lama dimigrasi sebagai terverifikasi.
21. Token verifikasi email berlaku 24 jam; token reset kata sandi berlaku 1 jam. Token hanya dapat dipakai sekali dan disimpan sebagai hash.
22. Petugas nonaktif tidak dapat login dan sesinya dicabut. Hanya admin yang mengelola akun petugas dan backup manual.
23. Backup database dibuat otomatis tiap 24 jam dan saat server mulai bila backup terakhir lebih dari 24 jam; retensi 7 backup per produk.

## 6. Kebutuhan fungsional

### 6.1 Beranda, katalog, dan keanggotaan

| ID | Kebutuhan | Fitur | Prioritas |
|---|---|---|---|
| FR-INF-01 | Beranda menampilkan identitas produk, pencarian katalog, akses cepat layanan, layanan utama, tentang perpustakaan, koleksi unggulan, informasi jam/kebijakan layanan, pengumuman/panduan, dan CTA. | Inti | Should |
| FR-KAT-01 | Pengguna dapat mencari koleksi menurut judul/pengarang, menelusuri menurut kategori, dan melihat ketersediaan serta status bisa dipinjam. | Inti | Must |
| FR-KAT-02 | Petugas dapat menambah koleksi dengan judul, pengarang, jenis, eksemplar, harga, kategori, ISBN, dan URL sampul. | Inti | Must |
| FR-KAT-03 | Katalog mendukung filter kategori, filter hanya yang bisa dipinjam, dan pengurutan populer/judul/ketersediaan. | Inti | Should |
| FR-KAT-04 | Katalog mendukung pagination dari server dan menampilkan sampul asli dari URL sampul/ISBN/Open Library dengan cadangan sampul CSS. | Inti | Should |
| FR-ANG-01 | Petugas mendaftarkan anggota dengan nama dan email unik sesuai aturan produk, tanpa nomor kartu, dan sistem membuat akun login anggota. | Inti | Must |
| FR-ANG-02 | Petugas dapat menghapus anggota setelah konfirmasi dengan pengaman kewajiban aktif; akun/sesi dicabut dan riwayat dianonimkan bila ada. | Keanggotaan | Should |

### 6.2 Peminjaman, pinjam mandiri, dan pengembalian

| ID | Kebutuhan | Fitur | Prioritas |
|---|---|---|---|
| FR-PJM-01 | Sistem mencatat pinjaman langsung oleh petugas dan menghitung jatuh tempo sesuai kebijakan produk. | Inti | Must |
| FR-PJM-02 | Sistem menolak peminjaman koleksi selain buku. | Inti | Must |
| FR-PJM-03 | Sistem menolak peminjaman/pengajuan yang melampaui batas judul produk. | Inti | Must |
| FR-PJM-04 | Sistem menolak anggota yang tidak ditemukan, terhapus, bebas pinjam, diskors, atau mempunyai denda belum lunas. | Inti | Must |
| FR-PJM-05 | Sistem menolak peminjaman bila tidak ada eksemplar tersedia atau eksemplar ditahan antrean reservasi di depan anggota. | Inti | Must |
| FR-PJM-06 | Anggota terverifikasi yang login dapat mengajukan pinjam mandiri dari katalog pada Kampus dan Umum; sistem memeriksa jenis, stok, batas, duplikasi, denda, skors, bebas pinjam, dan antrean, lalu menahan satu eksemplar. | Pinjam Mandiri | Must |
| FR-PJM-07 | Pengajuan berstatus menunggu diambil, kedaluwarsa 2 hari setelah diajukan, dan dapat dibatalkan anggota pemilik atau petugas. | Pinjam Mandiri | Must |
| FR-PJM-08 | Petugas menyerahkan buku setelah mencocokkan nama dan email anggota; pengajuan selesai, pinjaman aktif dibuat, dan masa pinjam mulai berjalan. | Pinjam Mandiri | Must |
| FR-KMB-01 | Petugas mencatat pengembalian; stok tersedia dan keterlambatan/sanksi diperbarui. | Inti | Must |

### 6.3 Perpanjangan, portal, dan reservasi

| ID | Kebutuhan | Fitur | Prioritas |
|---|---|---|---|
| FR-PPJ-01 | Pinjaman dapat diperpanjang paling banyak 2 kali oleh petugas atau anggota pemilik. | Perpanjangan | Must |
| FR-PPJ-02 | Pinjaman terlambat atau judul yang direservasi anggota lain tidak dapat diperpanjang. | Perpanjangan | Must |
| FR-PTL-01 | Anggota melihat pengajuan, pinjaman, denda, dan status verifikasi pada Pinjaman Saya; pada Umum juga melihat reservasi dan riwayat statusnya. | Pinjam Mandiri/Portal Anggota | Must |
| FR-RSV-01 | Anggota Umum yang terverifikasi dapat mengantre buku yang tidak tersedia dan membatalkan reservasinya. | Reservasi | Should |
| FR-RSV-02 | Reservasi berlaku 3 hari; status aktif/dibatalkan/kedaluwarsa tetap terlihat dan hanya reservasi aktif yang dihitung dalam antrean. | Reservasi | Should |

### 6.4 Sanksi, penagihan, bebas pinjam, dan statistik

| ID | Kebutuhan | Fitur | Prioritas |
|---|---|---|---|
| FR-DND-01 | Sistem menghitung denda keterlambatan Kampus Rp1.000 per hari dan menahan transaksi baru sampai lunas. | Denda Keterlambatan | Must |
| FR-DND-02 | Petugas dapat melihat denda belum lunas dan menandainya lunas. | Sanksi | Must |
| FR-SKR-01 | Anggota Umum diskors selama jumlah hari keterlambatan. | Suspensi | Must |
| FR-GNT-01 | Petugas mencatat buku hilang/rusak dan sistem membuat denda penggantian di luar denda keterlambatan. | Ganti Buku | Must |
| FR-GNT-02 | Petugas wajib memilih hilang/rusak ringan/rusak sedang/rusak berat dan mengisi keterangan; sistem menampilkan harga, rumus, perkiraan denda, dan dampak stok sebelum disimpan serta menyimpan rincian pada riwayat. | Ganti Buku | Must |
| FR-TGH-01 | Petugas Kampus melihat pinjaman terlambat beserta perkiraan denda. | Penagihan | Should |
| FR-BBS-01 | Bebas pinjam Kampus diterbitkan hanya tanpa pinjaman/pengajuan/reservasi aktif dan denda belum lunas; setelahnya anggota tidak dapat meminjam. | Bebas Pinjam | Should |
| FR-STK-01 | Petugas melihat ringkasan transaksi, pengajuan menunggu, keterlambatan, peminjam, dan judul terpopuler. | Statistik | Should |

### 6.5 Pengguna, akun, dan akses

| ID | Kebutuhan | Fitur | Prioritas |
|---|---|---|---|
| FR-USR-01 | Petugas dan anggota login dengan email/nama pengguna yang sah dan kata sandi SiPustaka; sesi berakhir setelah logout atau kedaluwarsa sesi. | Inti | Must |
| FR-USR-02 | Setiap endpoint dan layar hanya dapat diakses peran yang membutuhkannya; fitur nonaktif ditolak backend. | Inti | Must |
| FR-USR-03 | Akun login anggota dibuat pada Kampus dan Umum dengan email sebagai identitas login. | Pinjam Mandiri | Must |
| FR-USR-04 | Kampus mewajibkan email `@student.sttcipasung.ac.id`; Umum menerima email pribadi valid. Tanpa nomor kartu dan tanpa login Google. Kata sandi awal dapat diatur petugas/anggota, ditampilkan dalam dialog yang dapat disalin bila dibuat sistem, dan login gagal dibatasi. | Inti | Must |
| FR-USR-05 | Anggota/petugas baru dan email yang diganti memverifikasi email dengan tautan sekali pakai berlaku 24 jam; pinjam mandiri/reservasi menunggu verifikasi. Bila layanan email belum dikonfigurasi, petugas dapat menandai email anggota terverifikasi secara manual setelah memastikan identitasnya, dan tindakan itu tercatat di audit log. | Inti | Should |
| FR-USR-06 | Pengguna dapat meminta reset kata sandi melalui tautan sekali pakai berlaku 1 jam; email nyata dikirim bila layanan email dikonfigurasi. | Inti | Should |
| FR-USR-07 | Petugas mempunyai akun pribadi nama/email/peran admin-petugas/status aktif. Hanya admin mengelola akun petugas; petugas nonaktif tidak dapat login. | Inti | Should |
| FR-USR-08 | Anggota dapat mengganti kata sandinya sendiri setelah memasukkan kata sandi saat ini; sesi lain dicabut. Petugas dapat mengatur ulang kata sandi anggota dan sesi anggota dicabut. | Inti | Should |

### 6.6 Konfigurasi, data, audit, dan backup

| ID | Kebutuhan | Fitur | Prioritas |
|---|---|---|---|
| FR-CFG-01 | Sistem membentuk produk Kampus/Umum dari file konfigurasi fitur dan parameter. | Inti | Must |
| FR-CFG-02 | Sistem menolak berjalan jika konfigurasi melanggar model fitur dan menyebut pelanggarannya. | Inti | Must |
| FR-CFG-03 | Menu/tombol fitur yang tidak dipilih disembunyikan dan endpoint-nya menolak permintaan. | Inti | Must |
| FR-DAT-01 | Data tersimpan pada SQLite per produk dan tetap ada setelah aplikasi/container dimulai ulang bila penyimpanan persisten. | Inti | Must |
| FR-DAT-02 | Basis data menolak relasi/nilai tidak sah dan perubahan state disimpan transaksional tanpa menyimpan sebagian. | Inti | Must |
| FR-DAT-03 | Database di-backup otomatis tiap 24 jam dengan retensi 7 per produk dan dapat di-backup manual oleh admin/perintah `npm run backup`. | Inti | Should |
| FR-AUD-01 | Sistem mencatat audit log login/logout, koleksi, anggota, sirkulasi, denda, reservasi, akun petugas, verifikasi/reset, dan backup; petugas dapat melihatnya dengan pagination. Kata sandi/token tidak dicatat. | Inti | Should |
| FR-DEP-01 | Aplikasi dapat dijalankan dengan Node.js biasa dan, sebagai opsi tambahan, Docker Compose satu image untuk Kampus dan Umum dengan volume persisten `data/` dan `backups/`. | Inti | Could |

### 6.7 Kriteria penerimaan utama

```gherkin
# language: id
Fitur: Batas jumlah judul (FR-PJM-03)
  Skenario: Anggota Kampus sudah meminjam tiga judul
    Dengan produk SiPustaka Kampus
    Dan anggota sedang meminjam 3 judul
    Ketika petugas atau anggota mencoba judul keempat
    Maka sistem menolak dengan pesan batas 3 judul tercapai

Fitur: Pinjam mandiri (FR-PJM-06 sampai FR-PJM-08)
  Skenario: Anggota mengajukan lalu mengambil buku
    Dengan anggota terverifikasi dan buku tersedia
    Ketika anggota menekan Pinjam Buku
    Maka pengajuan menunggu diambil dan satu eksemplar ditahan maksimal 2 hari
    Ketika petugas menekan Serahkan buku
    Maka pinjaman aktif dibuat dan masa pinjam mulai berjalan

Fitur: Denda keterlambatan (FR-DND-01)
  Skenario: Buku Kampus dikembalikan terlambat enam hari
    Dengan tarif denda Rp1.000 per hari
    Ketika petugas mencatat pengembalian terlambat 6 hari
    Maka sistem mencatat denda Rp6.000
    Dan transaksi baru ditolak sampai denda lunas

Fitur: Reservasi kedaluwarsa (FR-RSV-02)
  Skenario: Reservasi Umum melewati masa berlaku
    Dengan reservasi dibuat lebih dari 3 hari yang lalu
    Ketika katalog atau Pinjaman Saya dibuka
    Maka status reservasi adalah Kedaluwarsa
    Dan reservasi tidak dihitung dalam antrean

Fitur: Konfigurasi tidak valid (FR-CFG-02)
  Skenario: Reservasi tanpa Portal Anggota
    Dengan konfigurasi memilih reservasi tanpa portalAnggota
    Ketika sistem dinyalakan
    Maka sistem berhenti dan menyebut pelanggaran C1
```

## 7. Kebutuhan nonfungsional

| ID | Kategori | Kebutuhan | Cara verifikasi/status |
|---|---|---|---|
| NFR-01 | Kinerja | Daftar katalog 1.000 judul dijawab kurang dari 1 detik pada persentil ke-95. | Benchmark lokal tersedia; benchmark cloud belum dilakukan. |
| NFR-02 | Kegunaan | Halaman dapat dipakai pada lebar 375 px; tabel lebar digulir dalam bingkainya. | Pemeriksaan responsif dan screenshot. |
| NFR-03 | Keamanan | Operasi petugas/anggota memerlukan login dan dibatasi peran/fitur. | Uji API otomatis. |
| NFR-04 | Keamanan | Masukan ditampilkan sebagai teks, bukan HTML; badan permintaan dibatasi 10.000 karakter dan masukan divalidasi tipe/panjang/rentang. | Uji otomatis dan tinjauan kode. |
| NFR-05 | Integritas data | Uang bilangan bulat rupiah dan perhitungan denda dilakukan server. | Uji otomatis. |
| NFR-06 | Pemeliharaan | Runtime tidak bergantung pada pustaka pihak ketiga; frontend tanpa langkah build. | Tinjauan `package.json`. |
| NFR-07 | Pengujian | Kebutuhan Must dan revisi penting mempunyai uji otomatis; `npm test` harus lulus. | Pengujian otomatis proyek. |
| NFR-08 | Keamanan deploy | Produk yang di-deploy diakses lewat HTTPS dan secret production diatur di hosting. | Terverifikasi 29 Desember 2026: kedua produk live lewat HTTPS di Railway. |
| NFR-09 | Keamanan kata sandi | Kata sandi disimpan sebagai hash scrypt dengan salt; token email/reset disimpan sebagai hash. | Uji otomatis/tinjauan kode. |
| NFR-10 | Aksesibilitas | Beranda dan layar aplikasi responsif, dapat dinavigasi keyboard, fokus terlihat, dan teks kontras terbaca. | Pemeriksaan tampilan. |
| NFR-11 | Ketersediaan data | Database dan backup berada pada penyimpanan persisten; backup retensi 7 per produk. | Pemeriksaan folder/volume dan daftar backup. |
| NFR-12 | Portabilitas | Aplikasi dapat dijalankan dengan Node.js biasa atau Docker tanpa mengubah kode produk. | Uji jalan lokal/Docker. |

## 8. Antarmuka eksternal

### 8.1 Layar

| Layar | Pengguna | Fitur | Isi utama |
|---|---|---|---|
| Beranda | Semua | Inti | Identitas produk, pencarian, akses cepat, layanan, koleksi unggulan, informasi layanan, pengumuman |
| Katalog | Semua | Inti | Kartu buku/sampul, pencarian, kategori, filter tersedia, urutan, pagination, status stok |
| Login | Anggota, petugas | Inti | Email/nama pengguna, kata sandi, petunjuk hubungi petugas untuk reset kata sandi/verifikasi email selama pengiriman email belum dikonfigurasi; ganti kata sandi sendiri tersedia setelah login di Pinjaman Saya |
| Pinjaman Saya | Anggota | Pinjam Mandiri/Portal | Pengajuan, pinjaman, denda, reservasi Umum, verifikasi, ganti kata sandi |
| Sirkulasi | Petugas | Inti | Antrean pengajuan, serahkan buku, pinjam langsung, kembali, perpanjang, hilang/rusak |
| Anggota | Petugas | Keanggotaan | Daftar/daftar anggota, email, kata sandi, bebas pinjam, hapus anggota |
| Denda | Petugas | Denda/Ganti Buku | Denda belum lunas, rincian kondisi, tandai lunas |
| Penagihan | Petugas Kampus | Penagihan | Pinjaman terlambat dan perkiraan denda |
| Statistik | Petugas | Statistik | Ringkasan dan judul terpopuler |
| Akun Petugas | Admin | Inti | Tambah petugas, peran, aktif/nonaktif, reset kata sandi |
| Audit Log | Petugas | Inti | Aktivitas penting dengan pagination |
| Backup | Admin | Inti | Buat backup dan daftar backup |

### 8.2 REST API

Endpoint nonpublik memakai header `Authorization: Bearer <token>`. Semua error berbentuk `{ "error": "pesan" }` dengan status yang sesuai, misalnya 400, 401, 403, 404, 409, 413, 429, atau 500.

| Metode dan path | Kegunaan | Peran |
|---|---|---|
| `GET /api/product` | Fitur dan parameter produk | Publik |
| `GET /api/books?q=&category=&page=&pageSize=&sort=&availableOnly=` | Katalog dan pagination | Publik |
| `POST /api/login`, `POST /api/logout` | Login dan logout | Publik/login |
| `POST /api/email/verify`, `POST /api/email/resend` | Verifikasi dan kirim ulang email | Publik/anggota |
| `POST /api/password/forgot`, `POST /api/password/reset` | Lupa dan reset kata sandi | Publik |
| `POST /api/books` | Tambah koleksi | Petugas |
| `GET/POST /api/members` | Lihat dan daftarkan anggota | Petugas |
| `POST /api/members/:id/email` | Atur email anggota | Petugas |
| `POST /api/members/:id/account` | Atur/reset kata sandi anggota | Petugas |
| `POST /api/members/:id/delete` | Hapus anggota | Petugas |
| `POST /api/members/:id/clearance` | Bebas pinjam | Petugas Kampus |
| `GET/POST /api/loans` | Lihat dan catat pinjaman langsung | Petugas |
| `GET/POST /api/borrow-requests` | Antrean petugas/ajukan pinjam mandiri | Petugas/anggota |
| `POST /api/borrow-requests/:id/fulfill` | Serahkan buku | Petugas |
| `POST /api/borrow-requests/:id/cancel` | Batalkan pengajuan | Petugas/anggota pemilik |
| `POST /api/loans/:id/return` | Pengembalian | Petugas |
| `POST /api/loans/:id/renew` | Perpanjangan | Petugas/anggota pemilik |
| `POST /api/loans/:id/lost` | Catat hilang/rusak dengan kondisi dan keterangan | Petugas Kampus |
| `GET /api/fines`, `POST /api/fines/:id/pay` | Denda dan pembayaran manual | Petugas Kampus |
| `GET /api/billing` | Penagihan | Petugas Kampus |
| `GET /api/stats` | Statistik | Petugas |
| `GET /api/me`, `POST /api/me/password` | Data anggota dan ganti kata sandi sendiri | Anggota |
| `POST /api/reservations`, `POST /api/reservations/:id/cancel` | Reservasi dan pembatalan | Anggota Umum |
| `GET/POST /api/staff`, `POST /api/staff/action` | Kelola akun petugas | Admin |
| `GET /api/audit?page=&pageSize=` | Audit log | Petugas |
| `GET/POST /api/backups` | Daftar dan buat backup | Admin |

Contoh mencatat pinjaman langsung:

```http
POST /api/loans
{ "memberId": "A3", "bookId": "B3" }
```

ID anggota pada API adalah ID internal database; anggota tidak perlu menghafalnya dan tidak ada nomor kartu.

## 9. Matriks ketertelusuran

Pengujian otomatis berada pada `test/scaffolding.test.js` dan dijalankan dengan `npm test`. Nama pengujian menyebut ID kebutuhan untuk kebutuhan utama/revisi penting.

| Fitur | Jenis | Kebutuhan | Produk | Bukti pengujian |
|---|---|---|---|---|
| Beranda/katalog/keanggotaan | Wajib | FR-INF-01, FR-KAT-01–04, FR-ANG-01–02 | Kampus, Umum | Uji katalog, beranda, dummy, pagination/sampul, hapus anggota |
| Peminjaman/pengembalian | Wajib | FR-PJM-01–05, FR-KMB-01 | Kampus, Umum | Uji pinjam/kembali dan batas/stok |
| Pinjam mandiri | Wajib | FR-PJM-06–08, FR-USR-03 | Kampus, Umum | Uji pengajuan, tahan stok, batal, serah buku |
| Perpanjangan | Opsional | FR-PPJ-01–02 | Kampus, Umum | Uji sirkulasi/perpanjangan |
| Portal/reservasi | Opsional | FR-PTL-01, FR-RSV-01–02 | Umum untuk reservasi | Uji portal, batal reservasi, kedaluwarsa 3 hari |
| Denda/ganti buku | OR sanksi | FR-DND-01–02, FR-GNT-01–02 | Kampus | Uji denda dan kondisi hilang/rusak |
| Suspensi | OR sanksi | FR-SKR-01 | Umum | Uji sirkulasi Umum |
| Penagihan/bebas pinjam/statistik | Opsional | FR-TGH-01, FR-BBS-01, FR-STK-01 | Kampus/Umum sesuai tabel produk | Uji fitur produk dan feature gating |
| Akun/akses | Wajib | FR-USR-01–08 | Kampus, Umum | Uji login email, kata sandi, verifikasi/reset, akun petugas |
| Konfigurasi | Wajib | FR-CFG-01–03 | Kampus, Umum | Uji dua konfigurasi valid dan C1 |
| Data/audit/backup | Wajib | FR-DAT-01–03, FR-AUD-01 | Kampus, Umum | Uji persistensi, audit, backup |
| Deploy/Docker | Opsi | FR-DEP-01, NFR-08, NFR-12 | Kampus, Umum | Uji jalan lokal/Docker dan deploy publik Railway terverifikasi HTTPS |

## 10. Teknologi dan cara variabilitas diwujudkan

| Lapisan | Pilihan | Alasan |
|---|---|---|
| Frontend | HTML, CSS, JavaScript | Tanpa langkah build, mudah diperiksa kelompok |
| Backend | Node.js 22.13+, modul bawaan | Tanpa instalasi pustaka runtime |
| Basis data | SQLite `node:sqlite` | Tanpa server database terpisah, satu file per produk |
| Pengujian | `node:test` | Bawaan Node.js |
| Email | Resend API bila dikonfigurasi | Verifikasi/reset tanpa dependensi runtime |
| Hosting | Railway (dua service dari satu repository, volume persisten per service) atau hosting Node/Docker lain | Satu layanan/container per produk; lihat `docs/deploy-railway.md` |
| Container opsional | Docker dan Docker Compose | Lingkungan konsisten; satu image untuk dua produk |

Cara variabilitas diwujudkan:

- `backend/config/products/kampus.json` dan `umum.json` memilih fitur serta parameter produk.
- `backend/src/features.js` memvalidasi konfigurasi terhadap model fitur.
- `backend/src/library.js` menerapkan aturan domain dan memeriksa fitur.
- `backend/src/server.js` menerapkan autentikasi, otorisasi, feature gating endpoint, email token, audit, dan backup.
- Frontend membaca `GET /api/product` dan hanya menampilkan menu/tombol fitur aktif serta peran pengguna.
- Docker Compose memakai image yang sama untuk Kampus dan Umum; perbedaan hanya konfigurasi, database, dan port.

Contoh konfigurasi Kampus:

```json
{
  "id": "kampus",
  "name": "SiPustaka Kampus",
  "features": [
    "katalog", "keanggotaan", "peminjaman", "pengembalian",
    "pinjamMandiri", "kebijakanReguler", "perpanjangan", "sanksi",
    "dendaKeterlambatan", "gantiBuku", "penagihan", "bebasPinjam",
    "statistik"
  ],
  "params": {
    "finePerDay": 1000,
    "lostMultiplier": 5,
    "damagedHeavyMultiplier": 5,
    "damagedMediumMultiplier": 2,
    "damagedLightMaxMultiplier": 1,
    "memberEmailDomain": "student.sttcipasung.ac.id"
  }
}
```

## 11. Batasan, risiko, dan pekerjaan sebelum pengumpulan

- Revisi yang berbeda dari SRS awal perlu persetujuan kelompok/dosen.
- Deploy publik HTTPS dan persistensi SQLite hosting sudah terverifikasi 29 Desember 2026 (dua service Railway, volume persisten per produk); benchmark cloud belum dilakukan. Kata sandi petugas publik wajib diganti dari kata sandi demo database salinan laptop sebelum demo/pengumpulan.
- Email verifikasi/reset nyata memerlukan konfigurasi Resend dan domain pengirim.
- Sampul Open Library bergantung pada ketersediaan layanan dan kecocokan ISBN/judul; fallback CSS tetap disediakan.
- Sesi login disimpan di memori server dan hilang saat server dimulai ulang.
- Review kelompok, refleksi penggunaan AI, repository/commit kelompok, dan simulasi demo tetap harus diselesaikan sebelum pengumpulan.

## Lampiran A. Keputusan revisi dari SRS awal

| Keputusan | Alasan | Dampak |
|---|---|---|
| Produk Dasar dihapus, layanan disatukan ke Umum | Perbedaan Dasar–Umum dinilai tidak cukup penting | Hanya Kampus dan Umum; konfigurasi/database/deploy Dasar dihapus |
| Pinjam mandiri wajib di semua produk | Anggota perlu dapat mengajukan buku tanpa menunggu petugas mencatat dari awal | Akun anggota ada di Kampus dan Umum; portal lanjutan/reservasi tetap pembeda Umum |
| Tanpa nomor kartu | Kampus tidak menerbitkan kartu anggota | Identitas nama + email; penyerahan buku dicocokkan dengan nama/email |
| Login email per produk | Kampus mempunyai email institusi; Umum untuk warga | Kampus wajib domain kampus; Umum email pribadi |
| Tanpa login Google | Keputusan diganti menjadi email + kata sandi SiPustaka agar alur demo dan akun lebih terkendali | Tidak ada OAuth Google pada implementasi |
| Hilang/rusak dipisahkan | Kondisi dan tarifnya berbeda, perlu keterangan | Formulir kondisi, tarif berbeda, dampak stok berbeda |
| Hapus anggota dengan anonimisasi | Anggota dapat dihapus tanpa merusak audit riwayat | Akun dicabut; riwayat dipertahankan tanpa identitas |
| Reservasi 3 hari | Antrean tidak boleh menggantung tanpa batas | Status kedaluwarsa dan antrean hanya yang aktif |
| Verifikasi/reset email | Email login perlu dibuktikan dan kata sandi dapat dipulihkan | Token hash sekali pakai; email nyata perlu konfigurasi Resend |
| Akun petugas pribadi | Tindakan petugas harus dapat ditelusuri per orang | Peran admin/petugas dan status aktif |
| Sampul ISBN/pagination | Katalog lebih realistis dan tidak memuat semua judul sekaligus | ISBN/URL sampul, pagination server-side |
| Audit log dan backup | Akuntabilitas dan pemulihan data | Audit aktivitas; backup 24 jam retensi 7 |
| Docker opsi tambahan | Lingkungan jalan konsisten tanpa memaksa semua pengguna memakai Docker | Satu image dua container; cara Node biasa tetap didukung |

## Lampiran B. Placeholder yang harus diisi

- Asrori Muhtarom, 10223025
- Akmal Fauzi, 10223006
- Elsa Hendrayani, 10223118
- Rahma Laila Rasyid, 10223014
- Nama institusi/program studi/mata kuliah/dosen bila format sampul tugas memerlukannya: [diisi kelompok]
- Tautan deploy Kampus: https://sipustaka-kampus-production.up.railway.app
- Tautan deploy Umum: https://sipustaka-umum-production.up.railway.app
- Repository: https://github.com/akmal10223026-eng/SiPustaka
- Persetujuan revisi oleh kelompok/dosen: [belum dicatat]
