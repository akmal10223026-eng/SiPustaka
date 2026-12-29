# Langkah Pembuatan Website Perpustakaan SiPustaka

Dokumen ini adalah urutan kerja yang disarankan untuk membangun SiPustaka dari scaffolding menjadi aplikasi final. Urutannya dibuat agar kelompok tidak loncat-loncat: kebutuhan dikunci dulu, lalu model fitur, basis data, backend, frontend, pengujian, deploy, dan dokumentasi akhir.

Lokasi scaffolding di laptop:

```text
D:\Sipustaka\sipustaka-scaffolding
```

Struktur utama:

```text
frontend/   antarmuka web
backend/    server, API, aturan domain, konfigurasi, basis data
docs/       SRS ringkas, arsitektur, API, planning, keputusan, checklist
test/       pengujian otomatis
scripts/    benchmark dan alat bantu
data/       file basis data lokal
```

## Prinsip kerja agar rapi

1. **Satu langkah, satu hasil yang bisa diperiksa.** Jangan mengerjakan lima fitur sekaligus tanpa pengujian.
2. **Ikuti ID kebutuhan SRS.** Setiap pekerjaan menyebut FR/NFR, misalnya `FR-PJM-03`.
3. **Backend memutuskan aturan, frontend menampilkan.** Frontend boleh menyembunyikan tombol, tetapi server tetap wajib menolak permintaan yang tidak sah.
4. **Fitur nonaktif harus tertutup dua lapis.** Menu tidak tampil di frontend dan endpoint ditolak backend.
5. **Setiap fitur selesai harus punya bukti.** Minimal pengujian otomatis atau checklist manual yang benar-benar dijalankan.
6. **Jangan tambah fitur di luar SRS menjelang tenggat.** Pembayaran daring, notifikasi, dan katalogisasi lengkap berada di luar ruang lingkup.
7. **Commit kecil dan jelas.** Contoh: `FR-PJM-03: tolak pinjaman melebihi batas judul`.

## Peta urutan besar

```text
1. Kunci kebutuhan dan keputusan
2. Siapkan repo dan cara kerja kelompok
3. Model fitur dan konfigurasi produk
4. Model domain dan basis data
5. Backend inti: katalog, anggota, pinjam, kembali
6. Backend akun, login, peran, sesi
7. Frontend inti: beranda, katalog, login, sirkulasi, anggota
8. Fitur variabel: perpanjangan, portal, reservasi, sanksi, penagihan, bebas pinjam, statistik
9. Integrasi frontend-backend dan feature gating
10. Pengujian otomatis dan manual dua produk
11. Keamanan, kinerja, responsif
12. Deploy dua produk
13. Dokumentasi akhir, refleksi, simulasi demo, pengumpulan
```

---

## Langkah 1 — Kunci kebutuhan dari SRS

**Tujuan:** semua anggota paham produk yang dibuat dan tidak menafsirkan SRS sendiri-sendiri.

Baca dan sepakati:

- ruang lingkup termasuk dan tidak termasuk;
- pengguna: pengunjung, petugas, anggota;
- fitur inti: katalog, keanggotaan, peminjaman, pengembalian;
- fitur variabel: perpanjangan, portal anggota, reservasi, sanksi, penagihan, bebas pinjam, statistik;
- dua produk: Kampus dan Umum;
- tenggat 8 Januari 2027 pukul 23.59 WIB.

File yang dipakai:

```text
docs/kebutuhan.md
docs/keputusan.md
docs/planning.md
```

**Selesai bila:** nama/NIM anggota terisi, pembagian tugas disepakati, dan keputusan yang masih ambigu dicatat di `docs/keputusan.md`.

Keputusan yang wajib dikunci sejak awal:

- username portal anggota memakai email;
- kata sandi awal anggota diatur petugas atau dibuatkan sistem;
- tanggal skors dihitung inklusif sampai tanggal tertentu;
- reservasi punya masa berlaku atau tidak;
- bebas pinjam ditolak bila masih ada reservasi;
- kata sandi deploy memakai secret, bukan kata sandi demo.

## Langkah 2 — Siapkan repositori dan aturan kerja kelompok

**Tujuan:** pekerjaan empat anggota tidak saling menimpa.

Lakukan:

1. Inisialisasi Git dari folder scaffolding.
2. Buat repositori GitHub.
3. Sepakati branch kecil per paket kerja, misalnya:
   - `fitur/model-fitur`
   - `fitur/peminjaman`
   - `fitur/portal-anggota`
   - `docs/srs-final`
4. Setiap pull request direview anggota lain.
5. CI GitHub Actions menjalankan `npm test` setiap push/pull request.
6. File `.env`, kata sandi asli, dan file basis data lokal tidak di-commit.

**Selesai bila:** semua anggota bisa clone, menjalankan `npm test`, dan menjalankan `npm start`.

Perintah dasar:

```powershell
cd D:\Sipustaka\sipustaka-scaffolding
npm test
npm start
```

## Langkah 3 — Model fitur dan konfigurasi produk

**Kebutuhan:** FR-CFG-01, FR-CFG-02, FR-CFG-03.

File:

```text
backend/config/products/kampus.json
backend/config/products/umum.json
backend/src/features.js
test/scaffolding.test.js
```

Kerjakan:

1. Pastikan fitur wajib ada di semua produk.
2. Pastikan Kebijakan Pinjam XOR: tepat satu Reguler atau Panjang.
3. Pastikan jenis sanksi OR: produk bersanksi punya minimal satu jenis sanksi.
4. Periksa batasan:
   - C1 reservasi membutuhkan portal anggota;
   - C2 penagihan membutuhkan denda keterlambatan;
   - C3 bebas pinjam membutuhkan sanksi.
5. Tolak konfigurasi tanpa `id`/`name` dan parameter yang tidak diizinkan.

**Selesai bila:** dua konfigurasi valid (Kampus dan Umum) dan contoh konfigurasi melanggar C1 ditolak dengan pesan yang jelas.

## Langkah 4 — Model domain dan basis data

**Kebutuhan:** FR-DAT-01, FR-DAT-02, NFR-05, NFR-09.

File:

```text
backend/src/schema.sql
backend/src/db.js
backend/src/seed.js
data/
```

Kelas/tabel:

| Kelas | Tabel | Isi utama |
|---|---|---|
| Account | accounts | username, passwordHash, role, memberId |
| Member | members | id, name, email unik, suspendedUntil, clearedAt |
| Book | books | id, title, author, type, copies, price, category |
| Loan | loans | id, memberId, bookId, borrowedAt, dueAt, renewals, returnedAt, lost |
| Reservation | reservations | id, memberId, bookId, createdAt |
| Fine | fines | id, memberId, loanId, kind, amount, paidAt |

Kerjakan berurutan:

1. Finalkan skema dan relasi foreign key.
2. Buat `openDatabase()` yang menjalankan skema.
3. Buat data contoh yang masuk akal untuk demo.
4. Implementasikan simpan/muat state dalam satu transaksi.
5. Pastikan kegagalan simpan tidak menyimpan sebagian.
6. Simpan kata sandi sebagai hash scrypt dengan salt.

**Selesai bila:** aplikasi direstart dan data tetap ada; data tidak sah ditolak basis data.

## Langkah 5 — Backend inti sirkulasi

**Kebutuhan:** FR-KAT-01, FR-KAT-02, FR-ANG-01, FR-PJM-01 s.d. FR-PJM-05, FR-KMB-01.

File utama:

```text
backend/src/library.js
backend/src/server.js
docs/api.md
test/
```

Urutan implementasi:

1. **Katalog**
   - cari judul/pengarang;
   - filter kategori;
   - hitung eksemplar tersedia;
   - tambah koleksi oleh petugas.
2. **Keanggotaan**
   - daftar anggota dengan email unik;
   - buat akun portal anggota;
   - tolak email duplikat.
3. **Peminjaman**
   - anggota harus terdaftar;
   - hanya koleksi buku yang dapat dipinjam;
   - batas judul mengikuti kebijakan;
   - stok harus tersedia;
   - anggota diskors/punya denda/bebas pinjam ditolak;
   - jatuh tempo = tanggal pinjam + lama kebijakan.
4. **Pengembalian**
   - tandai tanggal kembali;
   - hitung hari terlambat;
   - stok tersedia lagi;
   - sanksi diterapkan sesuai fitur produk.

**Selesai bila:** skenario pinjam-kembali berjalan lewat API dan pengujian FR inti lulus.

## Langkah 6 — Backend akun, login, peran, dan sesi

**Kebutuhan:** FR-USR-01, FR-USR-02, NFR-03, NFR-09.

File:

```text
backend/src/server.js
backend/src/db.js
```

Kerjakan:

1. Login petugas.
2. Login anggota hanya pada produk berportal.
3. Token sesi dengan masa berlaku.
4. Logout menghapus sesi di server.
5. Endpoint petugas menolak pengguna tanpa login dan peran anggota.
6. Endpoint anggota hanya dapat mengakses datanya sendiri.
7. Produksi menolak kata sandi demo bawaan; secret wajib diatur.

**Selesai bila:** token lama ditolak setelah logout dan endpoint petugas tidak dapat diakses anggota.

## Langkah 7 — Frontend inti

**Kebutuhan:** FR-KAT-01, FR-CFG-03, NFR-02, NFR-04.

File:

```text
frontend/index.html
frontend/style.css
frontend/app.js
```

Urutan layar:

1. Beranda dan identitas produk.
2. Katalog, pencarian, kategori, ketersediaan.
3. Login dan status sesi.
4. Sirkulasi untuk petugas.
5. Anggota untuk petugas.
6. Pesan sukses/error yang jelas.
7. Tampilan responsif lebar 375 px.

Aturan frontend:

- baca `GET /api/product` untuk mengetahui fitur aktif;
- jangan tampilkan menu fitur nonaktif;
- tampilkan masukan pengguna sebagai teks, bukan HTML;
- jangan menaruh aturan bisnis final hanya di frontend;
- disable pilihan yang pasti ditolak, misalnya koleksi nonbuku atau stok habis, tetapi server tetap memvalidasi.

**Selesai bila:** petugas dapat melakukan alur katalog-anggota-pinjam-kembali dari antarmuka tanpa membuka API manual.

## Langkah 8 — Fitur variabel satu per satu

Kerjakan fitur variabel setelah inti stabil. Jangan semuanya sekaligus.

### 8.1 Perpanjangan

**FR-PPJ-01, FR-PPJ-02**

- maksimal dua kali;
- pinjaman terlambat tidak dapat diperpanjang;
- pinjaman yang direservasi tidak dapat diperpanjang;
- hanya petugas atau anggota pemilik.

### 8.2 Portal anggota

**FR-PTL-01**

- anggota melihat pinjaman;
- anggota melihat denda belum lunas;
- anggota melihat reservasi dan status skors;
- anggota dapat memperpanjang dari portal bila fiturnya aktif.

### 8.3 Reservasi

**FR-RSV-01**

- hanya produk berportal;
- hanya buku yang habis/eksemplarnya ditahan antrean;
- eksemplar kembali ditahan untuk pemesan pertama;
- putuskan masa berlaku dan pembatalan reservasi.

### 8.4 Sanksi

**FR-DND-01, FR-DND-02, FR-SKR-01, FR-GNT-01**

- denda keterlambatan per hari;
- denda belum lunas memblokir pinjaman baru;
- petugas menandai denda lunas;
- skors selama hari keterlambatan menurut definisi tanggal yang disepakati;
- buku hilang/rusak didenda lima kali harga dan stok dikurangi.

### 8.5 Penagihan, bebas pinjam, statistik

**FR-TGH-01, FR-BBS-01, FR-STK-01**

- penagihan menampilkan pinjaman terlambat dan perkiraan denda;
- bebas pinjam hanya tanpa pinjaman aktif, denda, dan reservasi;
- statistik menampilkan ringkasan dan judul terpopuler.

**Selesai bila:** setiap fitur punya pengujian, layar/API yang sesuai, dan tertutup pada produk yang tidak memilihnya.

## Langkah 9 — Integrasi frontend dan backend

**Tujuan:** memastikan dua produk benar-benar berbeda karena konfigurasi, bukan karena kode bercabang sembarangan.

Periksa untuk Kampus dan Umum:

| Pemeriksaan | Kampus | Umum |
|---|---|---|---|
| Kebijakan | 7 hari/3 judul | 14 hari/10 judul |
| Portal anggota | Tidak ada | Ada |
| Reservasi | Tidak ada | Ada |
| Denda uang | Ada | Tidak ada |
| Skors | Tidak ada | Ada |
| Penagihan | Ada | Tidak ada |
| Bebas pinjam | Ada | Tidak ada |
| Statistik | Ada | Ada |

**Selesai bila:** menu frontend dan endpoint backend sama-sama mengikuti konfigurasi produk.

## Langkah 10 — Pengujian otomatis dan manual

**Kebutuhan:** NFR-07 dan seluruh FR.

Aturan:

- setiap kebutuhan Must punya minimal satu pengujian otomatis;
- nama pengujian memuat ID kebutuhan;
- pengujian negatif sama pentingnya dengan pengujian berhasil;
- checklist manual diisi setelah benar-benar diperiksa.

Contoh pengujian penting:

- batas 3 judul pada kebijakan Reguler;
- denda 6 hari × Rp1.000 = Rp6.000;
- perpanjangan ketiga ditolak;
- reservasi tanpa portal ditolak;
- anggota baru dapat login portal;
- token lama ditolak setelah logout;
- endpoint reservasi tertutup pada produk Kampus;
- data bertahan setelah restart.

File:

```text
test/
docs/checklist-verifikasi.md
```

**Selesai bila:** `npm test` lulus dan checklist dua produk terisi dengan nama pemeriksa serta tanggal.

## Langkah 11 — Keamanan, kinerja, dan responsif

**Kebutuhan:** NFR-01 s.d. NFR-09.

Periksa:

1. Katalog 1.000 judul, 200 permintaan, p95 kurang dari 1 detik.
2. Semua layar dapat dipakai pada lebar 375 px.
3. Login dan peran membatasi endpoint.
4. Masukan ditampilkan sebagai teks dan badan permintaan dibatasi.
5. Uang memakai bilangan bulat rupiah.
6. Tidak ada dependensi runtime pihak ketiga.
7. Deploy memakai HTTPS.
8. Kata sandi disimpan sebagai hash scrypt.
9. Secret deploy tidak ada di repositori.

File:

```text
scripts/benchmark-katalog.js
docs/checklist-verifikasi.md
.env.example
render.yaml
```

**Selesai bila:** hasil benchmark lokal dan cloud dicatat terpisah, bukan dicampur menjadi satu klaim.

## Langkah 12 — Deploy dua produk

**Tujuan:** satu basis kode menjadi dua layanan.

Urutan:

1. Pastikan `npm test` dan CI lulus.
2. Unggah repositori ke GitHub.
3. Deploy lewat `render.yaml`.
4. Atur secret `PETUGAS_PASSWORD` dan `ANGGOTA_PASSWORD` untuk tiap layanan.
5. Buka dua link publik lewat HTTPS.
6. Uji login, katalog, pinjam, dan perbedaan fitur pada tiap produk.
7. Salin link ke README dan laporan.

**Selesai bila:** Kampus dan Umum dapat dibuka publik dan menunjukkan perbedaan fitur yang benar.

## Langkah 13 — Dokumentasi akhir dan demo

Lakukan terakhir, tetapi jangan ditinggal sampai hari tenggat:

1. Samakan SRS, README, API, arsitektur, planning, dan checklist.
2. Generate ulang SRS PDF dari versi terbaru.
3. Isi nama/NIM dan pembagian tugas.
4. Tulis dokumentasi penggunaan AI dan refleksi kelompok dengan jujur.
5. Buat skrip demo:
   - model fitur dan konfigurasi tidak valid;
   - Kampus;
   - Umum;
   - pengujian otomatis;
   - keterbatasan yang jujur.
6. Simulasi demo dari awal sampai akhir.
7. Periksa file pengumpulan dari clone/unduhan bersih.

**Selesai bila:** kelompok dapat menjelaskan apa yang dibuat, mengapa, bagaimana variabilitas bekerja, dan apa keterbatasannya tanpa membaca kode baris demi baris.

---

## Jadwal yang disarankan

| Tanggal | Fokus | Hasil |
|---|---|---|
| 27–28 Des | Review SRS, keputusan, repo, model fitur | Kelompok paham ruang lingkup dan scaffolding berjalan |
| 29–30 Des | Backend inti, akun, frontend inti | Pinjam-kembali berjalan dari antarmuka |
| 31 Des–1 Jan | Fitur variabel dan integrasi dua produk | Perbedaan Kampus/Umum terbukti |
| 2–3 Jan | Pengujian, keamanan, benchmark, deploy awal | Dua link publik teruji |
| 4–5 Jan | Dokumentasi, refleksi, perbaikan bug | SRS/README/checklist konsisten |
| 6 Jan | Simulasi demo dan freeze fitur | Demo berjalan tanpa fitur baru |
| 7 Jan | Pemeriksaan akhir | Clone bersih, test lulus, link hidup |
| 8 Jan | Pengumpulan | Dikumpulkan sebelum tenggat malam |

## Pembagian kerja empat anggota

| Anggota | Fokus utama | Bukti kerja |
|---|---|---|
| Asrori Muhtarom (10223025) | Model fitur, konfigurasi, SRS, validator | FR-CFG, konfigurasi dua produk, dokumen variabilitas |
| Akmal Fauzi (10223006) | Domain sirkulasi, basis data, akun/sesi | FR-PJM, FR-KMB, FR-DAT, FR-USR, sanksi |
| Elsa Hendrayani (10223118) | Frontend, katalog, tampilan, API docs | Layar per fitur, katalog, dokumentasi API |
| Rahma Laila Rasyid (10223014) | Deploy Railway, checklist, demo | Link publik Kampus/Umum, checklist verifikasi, skrip demo |
| Semua | Review silang, refleksi, presentasi | Komentar PR, checklist, simulasi demo |

Pembagian ini bukan berarti anggota lain tidak perlu paham. Setiap anggota harus dapat menjelaskan alur besar dan bagian yang dikerjakannya.

## Definition of Done

Satu fitur dianggap selesai hanya bila:

- [ ] kebutuhan SRS-nya jelas;
- [ ] backend menerapkan aturannya;
- [ ] frontend menampilkan/menyembunyikannya sesuai konfigurasi;
- [ ] endpoint fitur nonaktif ditolak;
- [ ] pengujian otomatis lulus;
- [ ] skenario manual pada produk relevan berhasil;
- [ ] dokumentasi API/SRS diperbarui;
- [ ] anggota lain sudah mereview;
- [ ] tidak ada kata sandi asli atau placeholder tertinggal.

## Kesalahan yang harus dihindari

- Membuat frontend bagus dulu tetapi aturan pinjam belum jelas.
- Menambah fitur di luar SRS sebelum inti selesai.
- Membuat tiga aplikasi terpisah untuk Kampus dan Umum.
- Mengklaim selesai hanya karena menu tampil, padahal endpoint belum menolak fitur nonaktif.
- Menulis kata sandi deploy di README/repositori.
- Mengumpulkan SRS PDF lama setelah SRS berubah.
- Menunggu deploy sampai hari tenggat.
- Membiarkan satu anggota mengerjakan semua tanpa review dan refleksi kelompok.
