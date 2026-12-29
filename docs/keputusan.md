# Keputusan Proyek

- Satu basis kode menghasilkan Kampus dan Umum lewat konfigurasi fitur.
- Website dikembangkan di folder scaffolding terpisah agar proyek asli tidak tertimpa.
- Parameter konfigurasi yang boleh diubah hanya tarif denda dan pengali buku hilang/rusak.
- Batas perpanjangan dua kali adalah aturan SRS, bukan parameter bebas.
- Kata sandi demo hanya untuk lokal; produksi wajib secret.
- Keputusan lama akun anggota hanya pada produk berportal digantikan keputusan 26 Desember 2026: akun anggota dibuat di semua produk untuk pinjam mandiri.
- Keputusan berikutnya dicatat di sini beserta alasan dan dampaknya ke SRS/kode/pengujian.
- Tampilan beranda diadaptasi dari pola website perpustakaan kampus: hero dengan pencarian, akses cepat, layanan utama, tentang, koleksi unggulan, informasi layanan, pengumuman, dan CTA. Identitas, logo, teks, dan gambar referensi tidak disalin.
- Repository, e-library eksternal, unggah karya, dan CMS berita tidak masuk ruang lingkup SiPustaka.
- Pinjam mandiri tersedia di Kampus dan Umum sebagai pengajuan daring: anggota klik Pinjam Buku, eksemplar ditahan maksimal dua hari, lalu petugas menyerahkan buku dan masa pinjam mulai berjalan. Reservasi/portal lanjutan tetap pembeda Umum.
- Buku hilang dan rusak dipisahkan sejak 26 Desember 2026. Petugas memilih hilang, rusak ringan, rusak sedang, atau rusak berat dan wajib mengisi keterangan. Tarif Kampus: hilang 5× harga, rusak berat 5× harga, rusak sedang 2× harga, rusak ringan biaya perbaikan maksimal 1× harga. Stok hanya berkurang untuk hilang dan rusak berat. Kebijakan ini dicatat sebagai usulan FR-GNT-02 dan perlu persetujuan kelompok/dosen.
- Login anggota diganti pada 26 Desember 2026 menjadi email kampus `@student.sttcipasung.ac.id` + kata sandi khusus SiPustaka, menggantikan rencana login Google yang belum diaktifkan. Nomor kartu anggota dihapus karena kampus tidak menerbitkan kartu anggota; identitas anggota memakai nama dan email kampus; petugas lokal tetap memakai username petugas. Kata sandi awal minimal 8 karakter, ditampilkan dalam dialog yang dapat disalin, dan login gagal dibatasi. Panduan: `docs/login-email-kampus.md`.

- 27 Desember 2026: petugas dapat menghapus anggota dengan konfirmasi. Penghapusan ditolak bila masih ada pinjaman aktif, pengajuan pinjam mandiri, reservasi, atau denda belum lunas. Akun dan sesi anggota dihapus. Anggota tanpa riwayat dihapus permanen; anggota berriwayat dianonimkan agar audit transaksi tetap utuh. Kebutuhan dicatat sebagai usulan FR-ANG-02.
- 27 Desember 2026: domain email login dibedakan per produk. Kampus wajib email `@student.sttcipasung.ac.id`; Umum memakai email pribadi yang valid, misalnya Gmail/Yahoo. Akun tetap terpisah per database produk.
- 27 Desember 2026: produk Dasar dihapus dan layanannya disatukan ke Umum. SiPustaka kini hanya Kampus dan Umum; konfigurasi, server, database, seed, dan deploy Dasar dihapus. Revisi SRS perlu persetujuan kelompok/dosen.

- 27 Desember 2026: reservasi Umum kedaluwarsa otomatis setelah 3 hari; riwayat status tetap terlihat.
- 27 Desember 2026: verifikasi email dan reset kata sandi memakai token hash sekali pakai (24 jam/1 jam), pengiriman nyata via Resend bila env diisi, pratinjau tautan hanya mode lokal. Login boleh sebelum verifikasi; pinjam mandiri/reservasi menunggu verifikasi; akun lama dianggap terverifikasi.
- 27 Desember 2026: akun petugas pribadi dengan peran admin/petugas dan status aktif; akun lama `petugas` menjadi admin awal agar tidak terkunci.
- 27 Desember 2026: sampul asli via ISBN/URL/Open Library dengan fallback CSS, pagination katalog server-side, audit log petugas, dan backup SQLite otomatis 24 jam retensi 7.

- Docker disediakan sebagai opsi tambahan menjalankan Kampus dan Umum dari satu image dengan volume persisten untuk `data/` dan `backups/`; cara biasa `npm run start:all` tetap didukung. Panduan: `docs/docker.md`.
