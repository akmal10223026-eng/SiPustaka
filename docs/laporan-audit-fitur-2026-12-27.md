# Laporan Audit Fitur SiPustaka — 27 Desember 2026

Folder yang diaudit dan diperbaiki: `D:\Sipustaka\sipustaka-scaffolding`.

## Hasil pengujian

- Pengujian otomatis proyek: **28/28 lulus** di salinan Muse dan di laptop.
- QA tambahan tiga produk: konfigurasi, katalog, login/logout/peran/rate-limit, anggota/email/kata sandi, pinjam langsung, pinjam mandiri, pengembalian, perpanjangan, denda, hilang/rusak, penagihan, bebas pinjam, statistik, reservasi, suspensi, feature gating, persistensi, migrasi database, XSS, dan input tidak valid.
- Benchmark katalog lokal sebelumnya: 1.000 judul, 200 permintaan, p95 sekitar 55 ms. Ini bukti lokal, bukan cloud.

## Bug yang ditemukan dan diperbaiki

1. Akun awal Andi/petugas tidak lagi menimpa email/kata sandi setiap server restart.
2. `seed:dummy` tidak lagi menimpa edit buku, stok, email, atau akun yang sudah ada.
3. `seed:dummy` menaikkan counter ID agar ID dummy tidak dipakai ulang transaksi baru.
4. Sesi anggota lain dibatalkan setelah ganti/reset kata sandi.
5. Input non-string dan nilai ekstrem menghasilkan error validasi, bukan 500.
6. Reservasi dapat dibatalkan anggota dari Pinjaman Saya.
7. Pencarian katalog mempertahankan fokus dan posisi kursor setelah debounce.
8. Tombol Reservasi tampil bila stok tersedia seluruhnya ditahan antrean.
9. Kredensial demo tidak ditampilkan pada `NODE_ENV=production`.
10. Kartu beranda mengikuti peran pengguna.
11. Email kampus diwajibkan konsisten pada Dasar, Kampus, dan Umum.
12. Chip perpanjangan hanya tampil pada produk yang memiliki fitur perpanjangan.
13. Statistik eksemplar tersedia hanya menghitung buku yang dapat dipinjam.
14. Koleksi unggulan beranda tidak ikut terfilter pencarian katalog.
15. Parameter tarif konfigurasi ditolak bila fitur terkait tidak aktif.
16. Pesan error lama “Kartu anggota tidak terdaftar” diganti “Anggota tidak ditemukan”.
17. Dokumentasi API, README, dan database diperbarui.

## Kesesuaian fitur

- Dasar: katalog, keanggotaan, peminjaman, pengembalian, pinjam mandiri, kebijakan 7 hari/3 judul, sanksi suspensi.
- Kampus: fitur Dasar ditambah perpanjangan, denda, ganti buku hilang/rusak terpisah, penagihan, bebas pinjam, statistik.
- Umum: katalog, keanggotaan, peminjaman, pengembalian, pinjam mandiri, kebijakan 14 hari/10 judul, perpanjangan, portal, reservasi, suspensi, statistik.
- Semua produk: login anggota email kampus, ganti kata sandi sendiri, tanpa nomor kartu.

## Catatan yang masih perlu keputusan kelompok/dosen

- Usulan revisi SRS FR-INF-01, FR-KAT-03, NFR-10, FR-PJM-06–08, FR-USR-03, FR-GNT-02, dan FR-USR-04 belum menjadi SRS resmi sebelum disetujui.
- Reservasi sekarang dapat dibatalkan, tetapi belum mempunyai masa kedaluwarsa otomatis karena aturan itu belum diputuskan.
- Deploy HTTPS, persistensi SQLite hosting, benchmark cloud, nama/NIM, review kelompok, dan refleksi belum selesai.

## Screenshot

Screenshot 01–16 mencakup beranda, katalog/pencarian, login, Pinjaman Saya/ganti kata sandi, pinjam mandiri, sirkulasi, anggota, dialog atur kata sandi, denda, penagihan, statistik, dialog hilang/rusak, reservasi Umum, pembatalan reservasi, beranda Dasar, dan tampilan mobile 375 px.
