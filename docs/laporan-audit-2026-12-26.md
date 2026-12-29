# Laporan Audit SiPustaka — 26 Desember 2026

Lokasi proyek: `D:\Sipustaka\sipustaka-scaffolding`

## Sudah dibuat dan terverifikasi

- Struktur `frontend/` dan `backend/` dalam satu aplikasi monolit.
- Konfigurasi Dasar, Kampus, dan Umum serta validator model fitur XOR, OR, dan C1–C3.
- Frontend dinamis: beranda, katalog pencarian/filter/urutan, login, sirkulasi, anggota, denda, penagihan, statistik, dan Pinjaman Saya.
- Backend API dan aturan domain: katalog, anggota, pinjam, kembali, perpanjangan, sanksi, denda, buku hilang/rusak, penagihan, bebas pinjam, statistik, portal, dan reservasi.
- Akun petugas/anggota, sesi 8 jam, logout server, dan penolakan akses sesuai peran/fitur.
- Database SQLite per produk: `data/dasar.db`, `data/kampus.db`, `data/umum.db`.
- Dokumen kebutuhan, arsitektur, API, planning, keputusan, langkah pembuatan, database, checklist verifikasi, dan checklist review kelompok.
- CI GitHub Actions, `render.yaml`, `.env.example`, dan benchmark katalog.
- Pengujian otomatis dan pengujian fitur menyeluruh.

## Bug yang ditemukan dan diperbaiki

1. Tombol formulir memakai `type="button"` sehingga klik Login tidak mengirim formulir. Diperbaiki menjadi `type="submit"`.
2. Pendaftaran anggota pada produk tanpa portal tetap membuat akun anggota dan menampilkan kata sandi, padahal akun itu tidak bisa login. Sekarang akun hanya dibuat pada produk berportal dan tampilan menjelaskan hal tersebut.
3. Permintaan HTTP terlalu besar memutus koneksi sehingga klien menerima kegagalan jaringan. Sekarang server membalas status 413 dengan pesan yang jelas.
4. Beberapa dokumen masih menyebut proyek sebagai kerangka/TODO padahal fiturnya sudah berjalan. Label dokumen diperbarui.

## Hasil pengujian audit

- Pengujian fitur menyeluruh: 34 skenario lulus, 0 gagal.
- Pengujian otomatis proyek: 10 lulus, 0 gagal.
- Benchmark katalog lokal: 1.000 judul, 200 permintaan, p95 29,2 ms pada laptop pengguna.

Angka benchmark adalah bukti lokal, bukan bukti cloud.

## Belum dibuat atau belum selesai

- Nama/NIM tiga anggota dan pembagian tugas resmi belum diisi.
- Review kelompok belum ditandatangani/diisi pada checklist.
- Repositori GitHub kelompok dan commit dari akun tiap anggota belum terkonfirmasi.
- Deploy publik Dasar, Kampus, dan Umum belum dilakukan; belum ada tiga link HTTPS.
- Secret deploy belum diatur di penyedia hosting.
- Persistensi database SQLite di hosting belum diverifikasi; filesystem hosting dapat bersifat sementara.
- Benchmark cloud belum dilakukan.
- SRS final/PDF terbaru untuk folder website ini belum dibuat.
- Dokumentasi penggunaan AI, refleksi kelompok, dan skrip demo final belum selesai.
- Simulasi demo dosen belum dilakukan.
- Keputusan versi mana yang dikumpulkan — proyek asli, salinan kerangka, atau website scaffolding — belum dinyatakan kelompok.

## Keterbatasan yang perlu diputuskan kelompok

- Reservasi belum memiliki masa berlaku dan pembatalan oleh anggota.
- Belum ada sampul buku asli, pagination katalog, audit log, dan backup database otomatis.
- Kata sandi demo hanya untuk lokal dan tidak boleh dipakai saat deploy.
