# Checklist Review Kelompok SiPustaka — Revisi 29 Desember 2026

Checklist ini menggantikan checklist lama yang masih menyebut tiga produk (Dasar/Kampus/Umum), nomor kartu anggota, dan portal hanya di Umum. Versi yang direview di sini adalah website scaffolding:

```text
D:\Sipustaka\sipustaka-scaffolding
```

Dua produk dari satu basis kode:

| Produk | Alamat lokal | Database | Email anggota |
|---|---|---|---|
| SiPustaka Kampus | `http://localhost:3000` | `kampus.db` | wajib email kampus |
| SiPustaka Umum | `http://localhost:3002` | `umum.db` | email pribadi, misalnya Gmail/Yahoo |

Tenggat pengumpulan: **8 Januari 2027 pukul 23.59 WIB**.
Jendela review kelompok menurut planning: **27–30 Desember 2026**.

## Cara memakai

1. Isi akun GitHub tiap anggota lebih dulu; nama/NIM sudah terisi.
2. Review silang: jangan hanya memeriksa bagian sendiri.
3. Isi **Hasil** dengan `Lulus`, `Gagal`, atau `Belum` hanya setelah benar-benar dicoba.
4. Temuan gagal masuk **Daftar perbaikan**; jangan dihapus, ubah statusnya setelah uji ulang.
5. Jangan menjalankan `seed:dummy` atau reset database tanpa memberi tahu pemilik data — seed pernah menghidupkan lagi akun dummy yang sudah dihapus.

## Identitas kelompok

| Anggota | Nama | NIM | Fokus review | Akun GitHub |
|---|---|---|---|---|
| Anggota 1 | Asrori Muhtarom | 10223025 | SRS, model fitur, konfigurasi |  |
| Anggota 2 | Akmal Fauzi | 10223006 | Backend, database, aturan sirkulasi |  |
| Anggota 3 | Elsa Hendrayani | 10223118 | Frontend, katalog, tampilan |  |
| Anggota 4 | Rahma Laila Rasyid | 10223014 | Deploy Railway, dokumentasi, demo |  |

| Informasi | Isi |
|---|---|
| Tanggal review |  |
| Versi/commit yang direview |  |
| Link repository GitHub |  |
| Link deploy Kampus |  |
| Link deploy Umum |  |

---

## 1. Keputusan yang perlu disetujui kelompok/dosen

Perubahan dari SRS awal ini belum resmi sampai disetujui. Tandai keputusan kelompok, jangan diklaim sepihak di laporan.

| No | Keputusan | Setuju? | Catatan |
|---|---|---|---|
| 1.1 | Produk Dasar dihapus; tinggal Kampus dan Umum | Belum |  |
| 1.2 | Pinjam mandiri (pengajuan, lalu ambil di perpustakaan) di Kampus dan Umum | Belum |  |
| 1.3 | Login anggota memakai email + kata sandi SiPustaka; tanpa Google, tanpa nomor kartu | Belum |  |
| 1.4 | Kampus wajib email kampus, Umum boleh email pribadi | Belum |  |
| 1.5 | Verifikasi email, reset kata sandi, ganti kata sandi sendiri | Belum |  |
| 1.6 | Akun petugas pribadi (admin/petugas), bukan satu akun bersama | Belum |  |
| 1.7 | Hapus anggota: ditolak bila ada kewajiban aktif; berriwayat dianonimkan | Belum |  |
| 1.8 | Tarif hilang/rusak dipisah per kondisi, bukan satu tarif umum | Belum |  |
| 1.9 | Reservasi Umum kedaluwarsa 3 hari dan bisa dibatalkan | Belum |  |
| 1.10 | Sampul buku, pagination katalog, audit log, backup otomatis | Belum |  |
| 1.11 | Docker sebagai opsi tambahan, jalur utama tetap `npm run start:all` | Belum |  |

## 2. Persiapan dan menjalankan aplikasi

| No | Pemeriksaan | Hasil | Pemeriksa/tanggal | Catatan |
|---|---|---|---|---|
| 2.1 | Semua anggota bisa membuka/clone proyek | Belum |  |  |
| 2.2 | `npm test` lulus (terakhir terverifikasi 33/33 pada 27 Des) | Belum |  |  |
| 2.3 | Kampus jalan di port 3000, Umum di port 3002, tidak tertukar | Belum |  |  |
| 2.4 | Tidak ada server lama yang masih memegang port 3000/3002 | Belum |  |  |
| 2.5 | Docker dan `npm run start:all` tidak dijalankan bersamaan | Belum |  |  |
| 2.6 | Struktur `frontend/` dan `backend/` jelas bagi semua anggota | Belum |  |  |
| 2.7 | File `.db`, `.env`, dan kata sandi asli tidak masuk Git | Belum |  |  |

## 3. Perbedaan dua produk

| No | Pemeriksaan | Kampus | Umum | Catatan |
|---|---|---|---|---|
| 3.1 | Nama produk dan kebijakan pinjam benar | Belum | Belum |  |
| 3.2 | Menu fitur mengikuti konfigurasi produk | Belum | Belum |  |
| 3.3 | Endpoint fitur nonaktif ditolak backend, bukan hanya disembunyikan | Belum | Belum |  |
| 3.4 | Database terpisah: data Kampus tidak muncul di Umum, dan sebaliknya | Belum | Belum |  |
| 3.5 | Aturan email diterapkan: Kampus menolak email pribadi, Umum menerimanya | Belum | Belum |  |
| 3.6 | Konfigurasi tidak valid ditolak validator | Belum | Belum |  |

## 4. Akun dan login — uji dengan akun sendiri, bukan hanya demo

| No | Skenario | Hasil | Pemeriksa/tanggal | Catatan |
|---|---|---|---|---|
| 4.1 | Anggota mendaftar/login dengan akunnya sendiri di Kampus | Belum |  |  |
| 4.2 | Anggota mendaftar/login dengan akunnya sendiri di Umum | Belum |  |  |
| 4.3 | Kata sandi awal bisa ditentukan sendiri dan disalin dari dialog | Belum |  |  |
| 4.4 | Verifikasi email: tautan berlaku 24 jam, sekali pakai | Belum |  |  |
| 4.5 | Sebelum terverifikasi boleh login, tetapi pinjam mandiri/reservasi menunggu | Belum |  |  |
| 4.6 | Reset kata sandi: tautan berlaku 1 jam, sekali pakai | Belum |  |  |
| 4.7 | Ganti kata sandi sendiri membatalkan sesi lain | Belum |  |  |
| 4.8 | Sesi lama setelah reset/ganti kata sandi ditolak | Belum |  |  |
| 4.9 | Akun petugas pribadi: admin dan petugas bisa dibedakan | Belum |  |  |
| 4.10 | Kredensial demo tidak bisa dipakai di production | Belum |  |  |
| 4.11 | Pengiriman email nyata: Resend terkonfigurasi, atau mode lokal dinyatakan jujur sebagai pratinjau | Belum |  |  |

Catatan: pengiriman email nyata masih memerlukan `RESEND_API_KEY`, `EMAIL_FROM`, dan `APP_BASE_URL` di `.env`/secret hosting. Tanpa itu, tautan hanya tampil sebagai pratinjau lokal — jangan diklaim email terkirim.

## 5. Katalog dan sirkulasi

| No | Skenario | Hasil | Pemeriksa/tanggal | Catatan |
|---|---|---|---|---|
| 5.1 | Pencarian, filter kategori, dan urutan katalog bekerja | Belum |  |  |
| 5.2 | Pagination katalog 12 per halaman | Belum |  |  |
| 5.3 | Sampul tampil (ISBN/URL/Open Library) atau fallback CSS rapi | Belum |  |  |
| 5.4 | Hanya koleksi buku yang bisa dipinjam/diajukan | Belum |  |  |
| 5.5 | Pinjam mandiri: pengajuan menahan eksemplar, petugas menyerahkan, masa pinjam mulai saat penyerahan | Belum |  |  |
| 5.6 | Pengajuan ganda dan melebihi batas judul ditolak | Belum |  |  |
| 5.7 | Anggota berdenda/terkena skors tidak bisa meminjam | Belum |  |  |
| 5.8 | Pengembalian tepat waktu dan terlambat (denda tampil di Pinjaman Saya) | Belum |  |  |
| 5.9 | Perpanjangan sesuai batas, pinjaman terlambat ditolak | Belum |  |  |
| 5.10 | Hilang/rusak: petugas memilih kondisi, rumus dan dampak stok tampil sebelum disimpan | Belum |  |  |
| 5.11 | Reservasi Umum: buat, batalkan, kedaluwarsa 3 hari, antrean pertama ditahan | Belum |  |  |
| 5.12 | Penagihan, bebas pinjam, dan statistik sesuai produk | Belum |  |  |
| 5.13 | Input tidak valid memberi pesan error, bukan error 500 | Belum |  |  |

## 6. Anggota, data, dan keamanan

| No | Pemeriksaan | Hasil | Pemeriksa/tanggal | Catatan |
|---|---|---|---|---|
| 6.1 | Identitas anggota nama + email; tidak ada nomor kartu di tampilan/API | Belum |  |  |
| 6.2 | Hapus anggota ditolak bila ada pinjaman/pengajuan/reservasi/denda aktif | Belum |  |  |
| 6.3 | Anggota tanpa riwayat terhapus permanen; berriwayat jadi “Anggota terhapus” | Belum |  |  |
| 6.4 | Kata sandi tersimpan sebagai hash, token verifikasi/reset ter-hash | Belum |  |  |
| 6.5 | Endpoint petugas menolak belum-login dan peran anggota | Belum |  |  |
| 6.6 | Masukan pengguna tampil sebagai teks, bukan HTML | Belum |  |  |
| 6.7 | Audit log mencatat tindakan penting petugas | Belum |  |  |
| 6.8 | Backup SQLite otomatis 24 jam, retensi 7 per produk; cara restore diketahui | Belum |  |  |
| 6.9 | Data tetap ada setelah server restart | Belum |  |  |
| 6.10 | Tampilan lebar 375 px bisa dipakai | Belum |  |  |

## 7. SRS dan dokumentasi

| No | Pemeriksaan | Hasil | Catatan |
|---|---|---|---|
| 7.1 | SRS revisi 26 halaman (DOCX/PDF) sesuai implementasi dua produk | Belum |  |
| 7.2 | Placeholder nama/NIM terisi | Belum |  |
| 7.3 | Institusi/prodi/mata kuliah/dosen terisi bila diminta format | Belum |  |
| 7.4 | Catatan persetujuan revisi SRS terisi setelah kelompok/dosen setuju | Belum |  |
| 7.5 | README: cara jalan Kampus/Umum, akun demo lokal, link deploy | Belum |  |
| 7.6 | Dokumentasi API, arsitektur, dan planning tidak bertentangan dengan SRS revisi | Belum |  |
| 7.7 | Checklist lama tiga produk tidak ikut terkumpul | Belum |  |
| 7.8 | Refleksi dan dokumentasi penggunaan AI ditulis jujur | Belum |  |
| 7.9 | Keterbatasan ditulis jujur (email nyata, persistensi hosting, benchmark cloud) | Belum |  |

## 8. GitHub dan deploy

| No | Pemeriksaan | Hasil | Catatan |
|---|---|---|---|
| 8.1 | Repository dibuat, semua anggota bisa clone dan menjalankan | Belum |  |
| 8.2 | Setiap anggota commit dari akunnya sendiri | Belum |  |
| 8.3 | Pilihan hosting diputuskan kelompok (persistensi data demo dipertimbangkan) | Belum |  |
| 8.4 | Dua layanan terdeploy: Kampus dan Umum, HTTPS aktif | Belum |  |
| 8.5 | Secret deploy terpasang; kata sandi demo bawaan ditolak di production | Belum |  |
| 8.6 | Link publik diuji dari perangkat/jaringan lain | Belum |  |
| 8.7 | Perilaku data setelah restart layanan diketahui dan dicatat | Belum |  |
| 8.8 | Link deploy masuk README dan laporan | Belum |  |

## 9. Simulasi demo

| Urutan | Yang ditunjukkan | Penanggung jawab | Hasil |
|---|---|---|---|
| 1 | Masalah dan konsep SPL: satu basis kode, dua produk |  | Belum |
| 2 | Model fitur dan konfigurasi tidak valid ditolak |  | Belum |
| 3 | Kampus: login email kampus, pinjam mandiri, denda, penagihan, bebas pinjam |  | Belum |
| 4 | Umum: login email pribadi, reservasi, perpanjangan, statistik |  | Belum |
| 5 | Perbedaan database dan aturan email antarproduk |  | Belum |
| 6 | `npm test` dan audit log/backup |  | Belum |
| 7 | Keterbatasan dan rencana perbaikan |  | Belum |
| 8 | Refleksi kerja kelompok dan penggunaan AI |  | Belum |

Setiap anggota harus bisa menjawab: apa beda Kampus dan Umum, bagaimana satu basis kode menghasilkan keduanya, di mana aturan bisnis diputuskan (backend), bagaimana database menyimpan data, apa bukti fitur nonaktif tertutup, dan apa keterbatasan terbesar proyek.

## Daftar perbaikan

| No | Temuan | Dampak | Penanggung jawab | Tenggat | Status | Uji ulang oleh/tanggal |
|---|---|---|---|---|---|---|
| 1 |  |  |  |  | Belum |  |
| 2 |  |  |  |  | Belum |  |
| 3 |  |  |  |  | Belum |  |
| 4 |  |  |  |  | Belum |  |
| 5 |  |  |  |  | Belum |  |

Prioritas: **kritis** = aplikasi tidak jalan, data hilang, login gagal, aturan pinjam salah, link mati. **Penting** = fitur/dokumen tidak konsisten. **Kecil** = teks dan tampilan.

## Definition of Done

- [ ] Keputusan revisi SRS disetujui kelompok (dan dosen bila diperlukan).
- [ ] `npm test` lulus dari clone bersih.
- [ ] Kampus dan Umum menunjukkan perbedaan fitur yang benar.
- [ ] Login akun sendiri terkonfirmasi di kedua produk.
- [ ] SRS, README, API, arsitektur, planning, dan checklist ini konsisten — tidak ada sisa tiga produk/nomor kartu.
- [ ] Nama/NIM, pembagian tugas, refleksi, dan dokumentasi AI terisi jujur.
- [ ] Tidak ada kata sandi asli, file `.db`, atau placeholder pada bahan pengumpulan.
- [ ] Link deploy dua produk teruji, atau keterbatasan hosting dicatat jujur.
- [ ] Simulasi demo selesai tanpa langkah macet.
