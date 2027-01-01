# SiPustaka — Website Perpustakaan

Website lini produk perangkat lunak (SPL) sirkulasi perpustakaan berdasarkan SRS SiPustaka revisi 29 Desember 2026 (lihat `docs/SRS.md`).

> Status: **website fungsional untuk demo/tugas.** Frontend dinamis, backend API, aturan sirkulasi, akun/sesi, dan database SQLite sudah berjalan untuk dua produk. Reservasi kedaluwarsa, verifikasi/reset email, akun petugas pribadi, sampul asli, pagination, audit log, dan backup otomatis sudah tersedia. Review kelompok, deploy publik, konfigurasi email nyata, dan refleksi tetap harus diselesaikan sebelum pengumpulan.

Folder proyek yang sudah jadi di `D:\Sipustaka\sipustaka` tidak ditimpa oleh scaffolding ini.

## Kelompok

| Nama | NIM |
|---|---|
| Asrori Muhtarom | 10223025 |
| Akmal Fauzi | 10223006 |
| Elsa Hendrayani | 10223118 |
| Rahma Laila Rasyid | 10223014 |

## Menjalankan

Butuh Node.js 22.13 atau lebih baru. Tidak ada dependensi runtime pihak ketiga.

```powershell
cd D:\Sipustaka\sipustaka-scaffolding
npm test
npm start
```

Buka <http://localhost:3000>. Produk bawaan adalah Kampus.

Memilih produk lain di PowerShell:

```powershell
npm run start:kampus  # http://localhost:3000, database data/kampus.db
npm run start:umum    # http://localhost:3002, database data/umum.db
npm run start:all
```

Deploy publik diarahkan ke **Railway**: dua service (`sipustaka-kampus` dan `sipustaka-umum`) dari satu repository, masing-masing dengan volume persisten untuk database SQLite. Panduan lengkapnya ada di `docs/deploy-railway.md`.

Link produk yang sudah live:

- SiPustaka Kampus: https://sipustaka-kampus-production.up.railway.app
- SiPustaka Umum: https://sipustaka-umum-production.up.railway.app

Alternatif menjalankan lokal dengan Docker (Kampus dan Umum sekaligus):

```powershell
docker compose up --build     # menjalankan dua produk bersamaan
```

Akun demo lokal: petugas `petugas`, anggota contoh `andi@student.sttcipasung.ac.id` pada kedua produk. Kata sandi demo hanya untuk lokal; produksi wajib memakai secret `PETUGAS_PASSWORD` dan `ANGGOTA_PASSWORD`. Lihat `.env.example`.

## Database

Database memakai SQLite bawaan Node.js (`node:sqlite`), tanpa server database terpisah dan tanpa dependensi runtime.

File database dibuat otomatis per produk:

```text
data/kampus.db
data/umum.db
```

Tabelnya adalah `accounts`, `members`, `books`, `loans`, `borrowRequests`, `reservations`, `fines`, `authTokens`, `auditLogs`, dan `counters`. Kata sandi disimpan sebagai hash scrypt. File `.db` tidak di-commit ke Git.

Lokasi database dapat diganti lewat variabel lingkungan `DB_FILE`.

Data dummy demo berisi 40 koleksi, 8 anggota contoh, pinjaman aktif, dan riwayat pinjaman. Untuk memasukkannya ke database Kampus dan Umum yang sudah ada tanpa menghapus data pengguna:

```powershell
npm run seed:dummy
```

Perintah tersebut aman dijalankan ulang karena data yang sudah ada tidak digandakan dan tidak ditimpa. Katalog menampilkan status **Bisa dipinjam**, jumlah eksemplar tersedia, dan filter **Hanya yang bisa dipinjam**.

## Dua produk

| Produk | Kebijakan | Fitur pembeda |
|---|---|---|
| Kampus | Reguler 7 hari/3 judul | Pinjam mandiri, perpanjangan, denda, ganti buku, penagihan, bebas pinjam, statistik |
| Umum | Panjang 14 hari/10 judul | Pinjam mandiri, portal anggota, reservasi, perpanjangan, suspensi, statistik |

Fitur inti semua produk: katalog, keanggotaan, peminjaman, pengembalian, dan pinjam mandiri.

### Cara anggota meminjam sendiri

1. Anggota Kampus login memakai email kampus; anggota Umum memakai email pribadi. Semuanya memakai kata sandi SiPustaka.
2. Buka **Katalog**, lalu klik **Pinjam Buku** pada buku yang tersedia.
3. Pengajuan berstatus **Menunggu diambil** dan eksemplar ditahan maksimal dua hari.
4. Anggota datang ke perpustakaan dan menyebutkan nama serta emailnya.
5. Petugas membuka **Sirkulasi**, lalu klik **Serahkan buku** pada pengajuan tersebut.
6. Pinjaman menjadi aktif dan masa pinjam mulai berjalan.

Akun demo anggota `andi@student.sttcipasung.ac.id` memakai kata sandi `anggota123`. Setelah `npm run seed:dummy`, anggota dummy juga memakai kata sandi `anggota123` bila akunnya belum ada.

## Struktur

```text
frontend/                 antarmuka web (HTML, CSS, JavaScript)
  index.html
  style.css
  app.js
backend/                  server, API, aturan domain, basis data
  config/products/        konfigurasi Kampus dan Umum
  src/features.js         model fitur dan validator konfigurasi
  src/library.js          aturan domain sirkulasi
  src/server.js           HTTP/API, login/logout, feature gating
  src/db.js               SQLite transaksional dan hash kata sandi
  src/schema.sql          skema Account, Member, Book, Loan, Reservation, Fine
  src/seed.js             data contoh awal
docs/                     kebutuhan, arsitektur, API, planning, keputusan, checklist
test/                     pengujian otomatis
scripts/                  benchmark katalog NFR-01
data/                     file basis data lokal (tidak di-commit)
```

Folder `frontend/` dan `backend/` dibuat eksplisit agar pembagian kerja kelompok lebih jelas. Keduanya tetap satu aplikasi/monolit: backend menyajikan frontend dan API JSON dari server yang sama, sesuai SRS.

SRS revisi lengkap ada di `docs/SRS.md`. Panduan langkah lengkap ada di `docs/langkah-pembuatan.md`. Checklist review kelompok ada di `docs/checklist-review-kelompok.md`. Penjelasan kode dan file database ada di `docs/database.md`.

Beranda memakai pola website perpustakaan kampus: hero dengan pencarian katalog, akses cepat, layanan utama, tentang, koleksi unggulan, informasi jam/kebijakan, pengumuman, dan CTA. Usulan kebutuhan tambahannya dicatat sebagai FR-INF-01, FR-KAT-03, dan NFR-10 di `docs/kebutuhan.md`; repository, e-library eksternal, unggah karya, dan CMS berita tetap di luar ruang lingkup.

## Urutan implementasi yang disarankan

1. FR-KAT-02 dan FR-ANG-01: tambah koleksi, daftar anggota + akun portal.
2. FR-PJM-01 s.d. FR-PJM-05 dan FR-KMB-01: pinjam dan kembali.
3. FR-PPJ, FR-DND, FR-SKR, FR-GNT: perpanjangan dan sanksi.
4. FR-PTL, FR-RSV, FR-TGH, FR-BBS, FR-STK: portal dan fitur variabel lain.
5. FR-DAT dan FR-USR: SQLite transaksional, akun, sesi, peran.
6. NFR-01 s.d. NFR-09: benchmark, responsif 375 px, keamanan, HTTPS, hash kata sandi.
7. Deploy dua produk, isi checklist verifikasi, refleksi, dan simulasi demo.

Setiap kebutuhan Must wajib punya pengujian otomatis dengan ID kebutuhan pada nama pengujiannya.


## Email dan backup

- Isi `RESEND_API_KEY`, `EMAIL_FROM`, dan `APP_BASE_URL` di `.env`/secret hosting agar email verifikasi/reset benar-benar terkirim. Tanpa itu, mode lokal menampilkan tautan pratinjau di UI.
- Backup manual: `npm run backup`. Backup otomatis berjalan saat server mulai bila backup terakhir lebih dari 24 jam dan berkala tiap 24 jam ke `backups/<produk>/` (retensi 7).
