# Dokumentasi Penggunaan AI — SiPustaka

Dokumen ini mencatat secara jujur penggunaan asisten AI (Muse) selama pengerjaan proyek SiPustaka, mata kuliah Rekayasa Perangkat Lunak Spesifik Domain. Kelompok: Asrori Muhtarom (10223025), Akmal Fauzi (10223006), Elsa Hendrayani (10223118), Rahma Laila Rasyid (10223014).

## Peran AI dalam pengerjaan

AI dipakai sebagai rekan kerja teknis, bukan pengganti keputusan kelompok. Keputusan produk tetap diambil kelompok, antara lain: menghapus produk Dasar dan menyatukan layanannya ke Umum, memakai login email per produk dengan kata sandi SiPustaka (bukan login Google), menghapus nomor kartu anggota, memisahkan tarif buku hilang dan rusak, serta menyembunyikan formulir lupa kata sandi karena pengiriman email belum terkonfigurasi.

Bagian yang dibantu AI:

1. **Review SRS dan kode awal** — menemukan ketidaksesuaian antara SRS dan implementasi, misalnya anggota baru yang belum bisa login dan klaim kebutuhan yang belum terbukti.
2. **Pengembangan website scaffolding** — struktur `frontend/` dan `backend/`, konfigurasi dua produk Kampus dan Umum dari satu basis kode, pinjam mandiri, reservasi kedaluwarsa, verifikasi email manual oleh petugas, audit log, backup otomatis, dan Docker sebagai opsi tambahan.
3. **Pengujian** — menyusun dan menjalankan tes otomatis (33 tes) serta audit fitur untuk menemukan bug sebelum deploy.
4. **Dokumentasi** — merevisi SRS sampai versi 1.5, README, panduan deploy Railway, dan pembagian file push GitHub per anggota.
5. **Deploy** — menyiapkan konfigurasi Railway dua service dengan volume persisten, membantu memindahkan database laptop ke website publik, dan mengisi deskripsi About repository dengan link produk yang live.
6. **Pemeriksaan kesesuaian** — membandingkan website live dengan SRS, menemukan fitur lupa kata sandi yang tampil tetapi emailnya tidak terkirim, lalu memperbaikinya menjadi petunjuk menghubungi petugas.

## Contoh prompt yang dipakai

Prompt ditulis dengan konteks, batasan, dan hasil yang diharapkan. Contoh bentuk prompt yang digunakan selama pengerjaan (dirapikan redaksinya):

1. "Tolong review SRS dan kode SiPustaka ini. Bandingkan kebutuhan di SRS dengan implementasinya, tunjukkan bagian yang belum sesuai, dan beri rekomendasi perbaikannya beserta alasannya. Jangan mengubah file sebelum saya setuju."
2. "Buatkan website SiPustaka dengan folder frontend dan backend terpisah. Satu basis kode menghasilkan dua produk: Kampus (7 hari, maks 3 judul, login email kampus) dan Umum (14 hari, maks 10 judul, login email pribadi). Fitur inti sama, fitur variabel berbeda per produk sesuai model fitur."
3. "Bagaimana anggota bisa meminjam kalau tidak login? Tolong buat alur pinjam mandiri: anggota login, mengajukan dari katalog, buku ditahan, lalu petugas menyerahkan buku fisik dengan mencocokkan nama dan email."
4. "Tolong test website-nya, apakah siap deploy atau masih ada yang kurang. Buktikan dengan hasil tes, bukan hanya klaim."
5. "Cek kedua website live dan samakan dengan SRS secara teliti. Kalau ada fitur yang tampil tetapi tidak benar-benar berjalan, laporkan dan perbaiki SRS serta tampilannya tanpa merusak bagian lain."
6. "Clone dulu repository-nya, lalu push perubahan SRS dengan akun kampus saya. Hati-hati jangan sampai konflik atau menimpa push teman-teman saya."

## Verifikasi hasil AI

Hasil AI tidak diterima begitu saja. Kelompok memverifikasi dengan cara:

- Menjalankan `npm test` dan memastikan seluruh tes lulus sebelum commit dan push.
- Membuka kedua website live dan mencoba login Kampus dengan email kampus serta Umum dengan email pribadi.
- Membandingkan isi repository GitHub dengan folder lokal sebelum dan sesudah push.
- Memeriksa riwayat commit untuk memastikan push anggota lain tidak tertimpa.
- Mengoreksi AI ketika jawabannya keliru, misalnya ketika AI menyebut warga bisa mendaftar sendiri padahal pendaftaran dilakukan melalui petugas.

## Batasan yang diakui

- Pengiriman email verifikasi dan reset kata sandi belum terkonfigurasi, sehingga kedua proses itu ditangani petugas.
- Sesi login disimpan di memori server dan hilang saat server dimulai ulang.
- Pemilihan fitur produk masih melalui file konfigurasi, belum ada alat generator produk otomatis.
- Revisi SRS dari versi awal masih memerlukan persetujuan kelompok dan dosen.

## Refleksi

Penggunaan AI mempercepat pengerjaan dan membantu menemukan masalah yang mudah terlewat, seperti fitur yang tampil tetapi tidak berfungsi dan database publik yang berbeda dari database laptop. Namun AI juga bisa keliru dan membuat perubahan yang salah sasaran, sehingga setiap hasil tetap harus diuji, dibaca, dan diputuskan oleh kelompok. Pemahaman konsep RPL Spesifik Domain tetap menjadi tanggung jawab kelompok: fitur inti bersama, fitur variabel per produk, aturan ketergantungan antarfitur, dan kebijakan sebagai konfigurasi.
