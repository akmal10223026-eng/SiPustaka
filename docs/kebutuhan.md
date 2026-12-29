# Ringkasan Kebutuhan dari SRS

Dokumen sumber: SRS SiPustaka 26 Desember 2026.

> **SRS revisi lengkap:** lihat [`SRS.md`](SRS.md) (Revisi 27 Desember 2026). Usulan revisi di bawah sudah dimasukkan ke SRS revisi tersebut dan masih perlu persetujuan kelompok/dosen sebelum dinyatakan resmi final.


## Ruang lingkup

Termasuk katalog, keanggotaan, peminjaman, pengembalian, pinjam mandiri, perpanjangan, portal anggota, reservasi, sanksi, penagihan, bebas pinjam, statistik, dan konfigurasi produk.

Tidak termasuk pembayaran daring, pengadaan/katalogisasi bibliografis, dan notifikasi surel/pesan.

## Model variabilitas

- Wajib: katalog, keanggotaan, peminjaman, pengembalian, pinjam mandiri.
- XOR Kebijakan Pinjam: Reguler 7 hari/3 judul atau Panjang 14 hari/10 judul.
- Opsional: perpanjangan, portal anggota, reservasi, sanksi, penagihan, bebas pinjam, statistik.
- OR jenis sanksi: denda keterlambatan, suspensi, ganti buku.
- C1: reservasi membutuhkan portal anggota.
- C2: penagihan membutuhkan denda keterlambatan.
- C3: bebas pinjam membutuhkan sanksi.

## Kebutuhan fungsional

| Area | ID |
|---|---|
| Katalog dan keanggotaan | FR-KAT-01, FR-KAT-02, FR-ANG-01, FR-ANG-02 |
| Peminjaman dan pengembalian | FR-PJM-01 s.d. FR-PJM-05, FR-KMB-01 |
| Perpanjangan, portal, reservasi | FR-PPJ-01, FR-PPJ-02, FR-PTL-01, FR-RSV-01 |
| Sanksi | FR-DND-01, FR-DND-02, FR-SKR-01, FR-GNT-01 |
| Penagihan, bebas pinjam, statistik | FR-TGH-01, FR-BBS-01, FR-STK-01 |
| Pengguna dan akses | FR-USR-01, FR-USR-02 |
| Konfigurasi | FR-CFG-01, FR-CFG-02, FR-CFG-03 |
| Penyimpanan | FR-DAT-01, FR-DAT-02 |

## Kebutuhan non-fungsional

NFR-01 kinerja katalog, NFR-02 responsif 375 px, NFR-03 login/peran, NFR-04 teks aman dan batas badan permintaan, NFR-05 uang integer, NFR-06 tanpa dependensi runtime, NFR-07 pengujian kebutuhan Must, NFR-08 HTTPS deploy, NFR-09 hash kata sandi scrypt.

## Usulan perbaikan SRS dari referensi tampilan perpustakaan kampus

Referensi visual: Perpustakaan UNISA Bandung (`https://perpustakaan.unisa-bandung.ac.id/`), diperiksa 26 Desember 2026. Yang diadaptasi adalah pola tampilannya, bukan logo, teks, gambar, atau identitas institusinya.

Kebutuhan tambahan yang diusulkan:

| ID usulan | Kebutuhan | Alasan |
|---|---|---|
| FR-INF-01 | Beranda menampilkan identitas produk, pencarian katalog, akses cepat layanan, layanan utama, tentang perpustakaan, koleksi unggulan, informasi jam/kebijakan layanan, pengumuman, dan CTA | SRS lama fokus transaksi dan belum mengatur halaman informasi publik |
| FR-KAT-03 | Katalog publik mendukung pencarian judul/pengarang, filter kategori, dan pengurutan populer/judul/ketersediaan | Memperjelas perilaku katalog yang sudah diimplementasikan |
| NFR-10 | Beranda dan layar aplikasi responsif, dapat dinavigasi keyboard, fokus terlihat, dan teks kontras terbaca | Melengkapi NFR-02 yang hanya menyebut lebar 375 px |

Batas ruang lingkup tetap dipertahankan:

- Repository karya ilmiah, e-library eksternal, unggah karya, dan CMS berita tidak ditambahkan karena berada di luar SRS sirkulasi SiPustaka.
- Bagian pengumuman pada beranda bersifat informasi statis dari konfigurasi/kode, bukan pengelolaan berita.
- Peminjaman langsung di loket tetap dicatat petugas. Pinjam mandiri adalah pengajuan daring oleh anggota; buku baru menjadi pinjaman aktif setelah petugas menyerahkannya.
- Usulan FR-INF-01, FR-KAT-03, dan NFR-10 perlu dicatat sebagai revisi SRS dan disetujui kelompok/dosen sebelum diklaim sebagai kebutuhan resmi.


## Usulan revisi SRS: pinjam mandiri semua produk

Keputusan pengguna 26 Desember 2026: pinjam mandiri tersedia di SiPustaka Kampus dan Umum.

| ID usulan | Kebutuhan |
|---|---|
| FR-PJM-06 | Anggota yang login dapat mengajukan peminjaman buku yang tersedia dari katalog pada semua produk. Sistem memeriksa jenis koleksi, stok, batas judul, pinjaman/pengajuan ganda, denda, skors, dan status bebas pinjam. Eksemplar ditahan selama pengajuan aktif. |
| FR-PJM-07 | Pengajuan berstatus menunggu diambil dan kedaluwarsa dua hari setelah diajukan. Anggota atau petugas dapat membatalkan pengajuan aktif. |
| FR-PJM-08 | Petugas menyerahkan buku setelah mencocokkan nama dan email anggota; saat itu pengajuan selesai, pinjaman aktif dibuat, dan masa pinjam mulai berjalan. |
| FR-USR-03 | Akun login anggota dibuat pada semua produk dengan username email anggota. Portal lanjutan dan reservasi tetap menjadi pembeda SiPustaka Umum. |

Model fitur direvisi: `pinjamMandiri` menjadi fitur wajib semua produk. Perbedaan produk tetap ada pada kebijakan pinjam, perpanjangan, jenis sanksi, penagihan, bebas pinjam, portal lanjutan/reservasi, dan statistik. Revisi ini perlu disetujui kelompok/dosen sebelum diklaim sebagai SRS resmi.

## Usulan revisi SRS: buku hilang dan rusak dipisahkan

Keputusan pengguna 26 Desember 2026: kondisi buku hilang dan rusak tidak lagi digabung dalam satu tombol/catatan tanpa keterangan.

| ID usulan | Kebutuhan |
|---|---|
| FR-GNT-02 | Petugas wajib memilih kondisi `hilang`, `rusak-ringan`, `rusak-sedang`, atau `rusak-berat` dan mengisi keterangan kondisi. Sistem menampilkan harga buku, rumus, perkiraan denda, dan dampak stok sebelum disimpan. Riwayat denda menyimpan kondisi, keterangan, harga dasar, pengali, dan jumlah. |

Tarif yang diimplementasikan pada SiPustaka Kampus:

| Kondisi | Tarif | Stok |
|---|---:|---|
| Hilang | 5× harga buku | Berkurang 1 |
| Rusak berat/tidak bisa dipakai | 5× harga buku | Berkurang 1 |
| Rusak sedang | 2× harga buku | Tidak berkurang |
| Rusak ringan | Biaya perbaikan yang dimasukkan petugas, maksimal 1× harga buku | Tidak berkurang |

Denda keterlambatan tetap dihitung terpisah bila pinjaman sudah melewati jatuh tempo. Tarif rusak sedang/ringan adalah kebijakan baru dan perlu disetujui kelompok/dosen sebelum diklaim sebagai SRS resmi.

## Usulan revisi SRS: login email kampus + kata sandi SiPustaka

| ID usulan | Kebutuhan |
|---|---|
| FR-USR-04 | Anggota masuk memakai email dan kata sandi khusus SiPustaka. Pada produk Kampus email wajib berdomain `student.sttcipasung.ac.id`; pada produk Umum anggota dapat memakai email pribadi yang valid, misalnya Gmail atau Yahoo. SiPustaka tidak memakai nomor kartu anggota; identitas anggota adalah nama dan email yang terdaftar pada produk tersebut. Kata sandi awal minimal 8 karakter, ditampilkan dalam dialog yang dapat disalin, disimpan sebagai hash, dan percobaan login gagal dibatasi. |

## Usulan revisi SRS: hapus anggota

| ID usulan | Kebutuhan |
|---|---|
| FR-ANG-02 | Petugas dapat menghapus anggota dari menu Anggota setelah konfirmasi. Penghapusan ditolak bila anggota masih memiliki pinjaman aktif, pengajuan pinjam mandiri yang menunggu diambil, reservasi, atau denda belum lunas. Akun login dan sesi anggota yang dihapus dibatalkan. Anggota tanpa riwayat transaksi dihapus permanen. Anggota yang memiliki riwayat transaksi dianonimkan menjadi “Anggota terhapus”, emailnya dihapus, dan riwayat transaksinya dipertahankan untuk audit. |

FR-ANG-02 adalah revisi yang diusulkan dan perlu disetujui kelompok/dosen sebelum diklaim sebagai SRS resmi.

## Usulan revisi SRS: produk Dasar dihapus

Keputusan pengguna 27 Desember 2026: SiPustaka hanya menghasilkan dua produk, yaitu **Kampus** untuk mahasiswa dan **Umum** untuk warga/perpustakaan publik. Produk Dasar dihapus karena perbedaan layanannya dianggap tidak cukup penting dibandingkan Umum. Server, konfigurasi, database, dan rencana deploy Dasar dihapus; kebutuhan sekolah/komunitas kecil dilayani produk Umum. Revisi ini perlu disetujui kelompok/dosen karena SRS awal menyebut tiga produk.


## Usulan revisi 27 Desember 2026: penyelesaian keterbatasan

| ID usulan | Kebutuhan |
|---|---|
| FR-RSV-02 | Reservasi Umum berlaku 3 hari sejak dibuat. Status aktif/dibatalkan/kedaluwarsa tetap terlihat anggota; antrean hanya menghitung reservasi aktif yang belum kedaluwarsa. |
| FR-USR-05 | Anggota/petugas baru dan email yang diganti wajib verifikasi email (tautan sekali pakai, hash token, berlaku 24 jam). Login tetap boleh sebelum verifikasi, tetapi pinjam mandiri dan reservasi menunggu verifikasi. Bila layanan email belum dikonfigurasi, petugas dapat menandai email anggota terverifikasi secara manual setelah memastikan identitasnya (tercatat di audit log). Akun lama dianggap terverifikasi. |
| FR-USR-06 | Lupa kata sandi memakai tautan reset sekali pakai berlaku 1 jam. Email nyata dikirim via Resend bila `RESEND_API_KEY` dan `EMAIL_FROM` diisi; mode lokal menampilkan tautan pratinjau, production tidak membocorkan token. |
| FR-USR-07 | Petugas memiliki akun pribadi (nama, email, peran admin/petugas, aktif/nonaktif). Akun lama `petugas` menjadi admin awal. Hanya admin mengelola akun petugas; petugas nonaktif tidak dapat login. |
| FR-KAT-04 | Buku dapat memiliki ISBN dan URL sampul. Sampul asli ditampilkan dari URL/ISBN Open Library atau pencarian Open Library, dengan fallback sampul CSS. Katalog mendukung pagination server-side. |
| FR-AUD-01 | Sistem mencatat audit log (waktu, aktor, peran, aksi, entitas, detail) untuk login, sirkulasi, anggota, denda, reservasi, akun petugas, dan backup. Petugas dapat melihatnya dengan pagination. |
| FR-DAT-03 | Database SQLite di-backup otomatis tiap 24 jam (dan saat start bila backup terakhir lebih dari 24 jam), retensi 7 per produk, dapat dibuat manual oleh admin/`npm run backup`. |

Usulan ini perlu disetujui kelompok/dosen sebelum diklaim sebagai SRS resmi.
