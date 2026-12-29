# Rencana Pengerjaan per Bagian — SiPustaka

Dokumen ini adalah rencana kerja proyek **SiPustaka**, tugas Rekayasa Perangkat Lunak spesifik domain berupa lini produk perangkat lunak (*Software Product Line*/SPL) untuk sirkulasi perpustakaan.

Tujuan akhirnya bukan sekadar menghasilkan aplikasi perpustakaan, tetapi membuktikan bahwa satu basis kode dapat menghasilkan tiga produk berbeda melalui konfigurasi fitur yang valid:

1. **SiPustaka Dasar**
2. **SiPustaka Kampus**
3. **SiPustaka Umum**

Tenggat proyek: **8 Januari 2027 pukul 23.59 WIB**.

## Prinsip pengerjaan

1. **Satu versi final.** Hanya satu folder yang menjadi versi resmi untuk dikembangkan, di-deploy, dan dikumpulkan. Versi lain hanya menjadi cadangan dan tidak diubah lagi.
2. **Ruang lingkup dikunci.** Setelah Bagian 1 selesai, tidak ada fitur baru. Pekerjaan berikutnya hanya menyelaraskan SRS, memperbaiki bug, menguji, men-deploy, dan mendokumentasikan.
3. **SRS, kode, pengujian, dan demo harus konsisten.** Fitur yang ada di aplikasi harus tertulis di SRS. Kebutuhan yang tertulis di SRS harus dapat ditunjukkan di aplikasi atau dinyatakan belum selesai secara jujur.
4. **Setiap bagian mempunyai hasil dan kriteria selesai.** Bagian berikutnya tidak dimulai sebelum hasil bagian sebelumnya diperiksa, kecuali pekerjaan yang memang dapat berjalan paralel.
5. **Klaim harus mempunyai bukti.** Status “selesai” atau “terverifikasi” hanya dipakai setelah ada hasil pengujian, link publik, screenshot, atau bukti lain yang dapat diperiksa.
6. **Kerja kelompok harus nyata.** Setiap anggota membaca, menguji, atau memperbaiki bagian yang menjadi tanggung jawabnya dan melakukan commit dari akun GitHubnya sendiri.

## Ringkasan urutan kerja

| Bagian | Pekerjaan | Jadwal | Hasil utama |
| --- | --- | --- | --- |
| 1 | Tentukan versi final dan kunci ruang lingkup | 26–27 Desember 2026 | Keputusan versi final dan daftar fitur resmi |
| 2 | Samakan SRS dengan aplikasi | 27–28 Desember 2026 | SRS final yang konsisten |
| 3 | Rapikan model fitur dan konfigurasi produk | 28 Desember 2026 | Validator dan tiga konfigurasi valid |
| 4 | Audit backend dan aturan bisnis | 28–29 Desember 2026 | Aturan sirkulasi teruji |
| 5 | Audit frontend per peran dan produk | 29 Desember 2026 | Tampilan sesuai fitur dan peran |
| 6 | Keamanan dan kebutuhan non-fungsional | 29–30 Desember 2026 | Bukti keamanan, responsif, dan kinerja |
| 7 | Repository GitHub dan kerja kelompok | 27–30 Desember 2026 | Repository dan riwayat commit kelompok |
| 8 | Deploy tiga produk | 31 Desember 2026–3 Januari 2027 | Tiga link publik HTTPS |
| 9 | Dokumentasi akhir | 3–6 Januari 2027 | SRS, README, refleksi, dan dokumen pendukung |
| 10 | Skrip dan simulasi demo | 6–7 Januari 2027 | Demo siap dipresentasikan |
| — | Pemeriksaan akhir dan pengumpulan | 7–8 Januari 2027 | Paket pengumpulan final |

---

## Bagian 1 — Tentukan versi final dan kunci ruang lingkup

### Tujuan

Menghilangkan kebingungan akibat beberapa versi proyek dan mencegah ruang lingkup terus berubah.

### Pekerjaan

- [ ] Kelompok memilih satu folder sebagai versi final.
- [ ] Versi lain dinyatakan sebagai cadangan dan tidak dikembangkan lagi.
- [ ] Putuskan apakah **pinjam mandiri** dipertahankan di Dasar, Kampus, dan Umum.
- [ ] Putuskan apakah tampilan referensi dan data dummy dipertahankan.
- [ ] Tetapkan fitur resmi setiap produk.
- [ ] Tetapkan fitur yang berada di luar ruang lingkup.
- [ ] Catat keputusan dan alasannya di `docs/keputusan.md`.
- [ ] Bekukan penambahan fitur setelah keputusan dibuat.

### Keputusan yang harus dijawab

1. Folder mana yang menjadi versi final?
2. Apakah anggota boleh mengajukan peminjaman sendiri di semua produk?
3. Apakah petugas tetap wajib menyerahkan buku sebelum pinjaman aktif?
4. Apakah portal anggota hanya untuk Umum atau akun anggota tersedia di semua produk?
5. Apakah reservasi tetap hanya untuk Umum?
6. Apakah pembayaran daring, notifikasi, pengadaan koleksi, repository karya ilmiah, dan CMS berita tetap di luar ruang lingkup?

### Hasil

- Satu versi final yang disepakati.
- Matriks fitur Dasar, Kampus, dan Umum.
- Daftar keputusan ruang lingkup.

### Kriteria selesai

- Semua anggota mengetahui folder mana yang dikerjakan.
- Tidak ada lagi dua versi yang sama-sama dianggap final.
- Tidak ada fitur besar yang statusnya masih “mungkin ditambahkan”.

---

## Bagian 2 — Samakan SRS dengan aplikasi

### Tujuan

Memastikan SRS benar-benar menggambarkan aplikasi final.

### Pekerjaan

- [ ] Perbarui pendahuluan, tujuan, dan ruang lingkup.
- [ ] Perbarui kelompok pengguna dan hak aksesnya.
- [ ] Perbarui model domain, termasuk kelas atau tabel baru seperti pengajuan pinjam mandiri jika dipertahankan.
- [ ] Perbarui model fitur dan batasan lintas-pohon.
- [ ] Perbarui matriks tiga produk.
- [ ] Perbarui kebutuhan fungsional dan ID-nya.
- [ ] Tambahkan kebutuhan yang sudah ada di aplikasi tetapi belum tertulis.
- [ ] Hapus atau tandai kebutuhan yang tidak lagi diterapkan.
- [ ] Perbarui kebutuhan non-fungsional dan cara verifikasinya.
- [ ] Perbarui daftar layar dan endpoint API.
- [ ] Perbarui matriks keterlacakan.
- [ ] Isi nama, NIM, dan pembagian tugas anggota.
- [ ] Periksa asumsi tarif denda, skors, masa penahanan buku, dan aturan antrean.

### Hasil

- SRS final dalam format yang diminta dosen.
- Matriks keterlacakan dari fitur ke kebutuhan, kelas domain, endpoint, dan pengujian.

### Kriteria selesai

- Setiap fitur aplikasi mempunyai kebutuhan di SRS.
- Setiap kebutuhan Must dapat ditunjukkan di aplikasi dan pengujian.
- Tidak ada klaim “semua selesai” untuk bagian yang belum diverifikasi.

---

## Bagian 3 — Rapikan model fitur dan konfigurasi produk

### Tujuan

Membuktikan inti SPL: produk dibentuk dari konfigurasi fitur yang valid.

### Pekerjaan

- [ ] Pastikan fitur inti selalu aktif di semua produk.
- [ ] Pastikan Kebijakan Pinjam adalah XOR: tepat satu dari Reguler dan Panjang.
- [ ] Pastikan jenis Sanksi adalah OR: minimal satu jenis sanksi jika Sanksi dipilih.
- [ ] Validasi batasan C1: Reservasi membutuhkan Portal Anggota.
- [ ] Validasi batasan C2: Penagihan membutuhkan Denda Keterlambatan.
- [ ] Validasi batasan C3: Bebas Pinjam membutuhkan Sanksi.
- [ ] Tolak konfigurasi tanpa identitas produk yang jelas.
- [ ] Tolak fitur atau parameter yang tidak dikenal.
- [ ] Pastikan menu fitur yang tidak dipilih tidak tampil.
- [ ] Pastikan endpoint fitur yang tidak dipilih menolak permintaan.
- [ ] Uji konfigurasi Dasar, Kampus, dan Umum.
- [ ] Uji minimal satu konfigurasi tidak valid untuk setiap batasan penting.

### Hasil

- Tiga file konfigurasi produk yang valid.
- Validator konfigurasi.
- Pengujian konfigurasi valid dan tidak valid.

### Kriteria selesai

- Tiga produk dapat dijalankan dari basis kode yang sama.
- Perbedaan fitur terlihat di antarmuka dan API.
- Konfigurasi yang melanggar model fitur ditolak dengan pesan yang dapat dipahami.

---

## Bagian 4 — Audit backend dan aturan bisnis

### Tujuan

Memastikan aturan sirkulasi perpustakaan benar, bukan hanya tampilannya terlihat bekerja.

### Pekerjaan

- [ ] Uji pencarian dan penambahan koleksi.
- [ ] Uji pendaftaran anggota dan nomor kartu unik.
- [ ] Uji batas jumlah judul untuk kebijakan Reguler dan Panjang.
- [ ] Uji masa pinjam setiap kebijakan.
- [ ] Uji stok eksemplar dan pinjaman bersamaan.
- [ ] Uji penolakan koleksi selain buku.
- [ ] Uji penolakan anggota yang tidak terdaftar.
- [ ] Uji pengembalian tepat waktu dan terlambat.
- [ ] Uji perpanjangan maksimal dua kali.
- [ ] Uji penolakan perpanjangan untuk pinjaman terlambat atau direservasi.
- [ ] Uji denda keterlambatan dan pembayaran manual.
- [ ] Uji skors.
- [ ] Uji buku hilang atau rusak.
- [ ] Uji reservasi dan antrean.
- [ ] Uji penagihan.
- [ ] Uji bebas pinjam.
- [ ] Uji statistik.
- [ ] Jika pinjam mandiri dipertahankan, uji pengajuan, penahanan eksemplar, pembatalan, kedaluwarsa, dan penyerahan buku oleh petugas.
- [ ] Pastikan transaksi yang gagal tidak menyimpan data sebagian.

### Hasil

- Backend yang konsisten dengan SRS.
- Pengujian otomatis untuk aturan bisnis utama.
- Laporan bug yang ditemukan dan diperbaiki.

### Kriteria selesai

- Seluruh pengujian otomatis lulus.
- Setiap kebutuhan fungsional Must mempunyai minimal satu pengujian.
- Tidak ada aturan penting yang hanya diuji secara manual tanpa catatan.

---

## Bagian 5 — Audit frontend per peran dan produk

### Tujuan

Memastikan pengguna hanya melihat layar dan tombol yang sesuai dengan peran serta fitur produknya.

### Pekerjaan

- [ ] Uji tampilan pengunjung.
- [ ] Uji tampilan petugas.
- [ ] Uji tampilan anggota.
- [ ] Uji produk Dasar.
- [ ] Uji produk Kampus.
- [ ] Uji produk Umum.
- [ ] Periksa katalog, pencarian, filter, dan ketersediaan buku.
- [ ] Periksa layar sirkulasi.
- [ ] Periksa layar anggota.
- [ ] Periksa layar denda, penagihan, dan statistik.
- [ ] Periksa Pinjaman Saya, perpanjangan, reservasi, dan pinjam mandiri jika dipertahankan.
- [ ] Periksa pesan kesalahan agar dapat dipahami pengguna.
- [ ] Periksa tampilan pada lebar ponsel dan laptop.
- [ ] Pastikan tidak ada tombol yang mengarah ke fitur yang tidak aktif.

### Hasil

- Antarmuka yang konsisten dengan konfigurasi produk dan peran pengguna.
- Screenshot tiga produk untuk dokumentasi dan demo.

### Kriteria selesai

- Tidak ada menu atau tombol fitur yang tidak dipilih.
- Anggota tidak dapat mengakses fungsi petugas.
- Alur utama dapat diselesaikan tanpa membuka konsol browser atau mengubah URL secara manual.

---

## Bagian 6 — Keamanan dan kebutuhan non-fungsional

### Tujuan

Membuktikan kebutuhan non-fungsional yang diklaim dalam SRS.

### Pekerjaan

- [ ] Pastikan kata sandi disimpan sebagai hash dengan salt.
- [ ] Pastikan sesi mempunyai masa berlaku dan logout benar-benar mengakhiri sesi.
- [ ] Pastikan endpoint dibatasi berdasarkan peran.
- [ ] Pastikan masukan pengguna ditampilkan sebagai teks, bukan HTML berbahaya.
- [ ] Batasi ukuran badan permintaan.
- [ ] Pastikan uang disimpan sebagai bilangan bulat rupiah.
- [ ] Pastikan kata sandi demo tidak menjadi kata sandi produksi.
- [ ] Simpan secret deploy di pengaturan hosting, bukan di repository.
- [ ] Jangan commit file database, kata sandi asli, token, atau secret ke GitHub.
- [ ] Uji tampilan responsif.
- [ ] Jalankan benchmark katalog secara lokal.
- [ ] Jalankan benchmark ulang setelah deploy jika NFR mengklaim kinerja cloud.
- [ ] Catat hasil benchmark apa adanya, termasuk lingkungan pengujiannya.

### Hasil

- Pengujian keamanan dasar.
- Bukti responsif.
- Hasil benchmark lokal dan, jika diperlukan, benchmark cloud.
- Status verifikasi setiap NFR.

### Kriteria selesai

- Tidak ada secret di repository.
- Klaim kinerja mempunyai hasil pengukuran.
- NFR yang belum terverifikasi ditulis sebagai belum terverifikasi, bukan dianggap selesai.

---

## Bagian 7 — Repository GitHub dan kerja kelompok

### Tujuan

Menunjukkan proses pengembangan kelompok yang dapat diperiksa.

### Pekerjaan

- [ ] Buat atau tentukan satu repository kelompok.
- [ ] Tentukan branch utama dan aturan commit.
- [ ] Tambahkan `.gitignore` untuk database lokal, secret, file sementara, dan hasil build yang tidak perlu.
- [ ] Isi nama, NIM, akun GitHub, dan tanggung jawab setiap anggota.
- [ ] Setiap anggota membaca bagian yang menjadi tanggung jawabnya.
- [ ] Setiap anggota menguji atau memperbaiki bagian tersebut.
- [ ] Setiap anggota commit dari akunnya sendiri.
- [ ] Pesan commit menyebut ID kebutuhan atau bagian yang dikerjakan.
- [ ] Gunakan checklist review kelompok sebelum deploy.
- [ ] Catat keputusan penting dan perubahan ruang lingkup.

### Hasil

- Repository kelompok yang rapi.
- Riwayat commit dari anggota kelompok.
- Checklist review yang terisi.

### Kriteria selesai

- Repository hanya berisi versi final dan file pendukungnya.
- Tidak ada database lokal atau secret yang ter-commit.
- Setiap anggota dapat menjelaskan bagian yang menjadi tanggung jawabnya.

---

## Bagian 8 — Deploy tiga produk

### Tujuan

Menyediakan tiga link publik yang dapat dibuka dosen.

### Pekerjaan

- [ ] Siapkan konfigurasi deploy untuk Dasar.
- [ ] Siapkan konfigurasi deploy untuk Kampus.
- [ ] Siapkan konfigurasi deploy untuk Umum.
- [ ] Gunakan database terpisah untuk setiap produk.
- [ ] Atur secret melalui dashboard hosting.
- [ ] Deploy ketiga produk.
- [ ] Uji ketiga link melalui HTTPS.
- [ ] Uji login petugas dan anggota.
- [ ] Uji fitur pembeda setiap produk.
- [ ] Uji apakah data tetap ada setelah layanan dimulai ulang.
- [ ] Catat keterbatasan penyimpanan hosting jika data tidak permanen.
- [ ] Jalankan benchmark cloud jika diperlukan.
- [ ] Simpan link final di README dan dokumen pengumpulan.

### Hasil

- Tiga link publik HTTPS.
- Catatan hasil pengujian deploy.
- Penjelasan keterbatasan hosting jika ada.

### Kriteria selesai

- Ketiga link dapat dibuka tanpa menjalankan server lokal.
- Fitur setiap produk sesuai konfigurasinya.
- Tidak ada kata sandi produksi yang tertulis di repository atau dokumen publik.

---

## Bagian 9 — Dokumentasi akhir

### Tujuan

Menyiapkan dokumen yang konsisten dengan aplikasi dan hasil deploy.

### Pekerjaan

- [ ] Finalkan SRS.
- [ ] Finalkan README.
- [ ] Finalkan dokumentasi API.
- [ ] Finalkan arsitektur dan model domain.
- [ ] Finalkan model fitur dan matriks tiga produk.
- [ ] Finalkan checklist verifikasi.
- [ ] Tulis catatan penggunaan AI secara jujur.
- [ ] Tulis refleksi berdasarkan pengalaman kelompok.
- [ ] Isi pembagian tugas anggota.
- [ ] Masukkan link deploy final.
- [ ] Periksa nama file, versi dokumen, tanggal, nama anggota, dan NIM.
- [ ] Generate ulang PDF dari dokumen final jika format pengumpulan memerlukannya.

### Hasil

- Paket dokumentasi final.
- SRS dan README yang sesuai dengan aplikasi hasil deploy.

### Kriteria selesai

- Tidak ada placeholder nama, NIM, link, atau status pengujian.
- Dokumen tidak mengklaim fitur atau verifikasi yang tidak ada.
- Refleksi ditulis dari pengalaman kelompok, bukan dikarang.

---

## Bagian 10 — Skrip dan simulasi demo

### Tujuan

Menyiapkan presentasi yang membuktikan konsep SPL secara jelas.

### Alur demo yang disarankan

1. Jelaskan domain sirkulasi perpustakaan.
2. Tunjukkan model fitur.
3. Tunjukkan konfigurasi Dasar, Kampus, dan Umum.
4. Buka produk Dasar dan tunjukkan fitur sederhananya.
5. Buka produk Kampus dan tunjukkan perpanjangan, denda, penagihan, bebas pinjam, dan statistik.
6. Buka produk Umum dan tunjukkan portal anggota serta reservasi.
7. Lakukan peminjaman dan pengembalian.
8. Tunjukkan aturan yang menolak transaksi tidak sah.
9. Tunjukkan konfigurasi tidak valid yang ditolak validator.
10. Jelaskan bahwa ketiga produk berasal dari satu basis kode.
11. Tunjukkan hasil pengujian dan link deploy.
12. Tutup dengan keterbatasan dan refleksi kelompok.

### Pekerjaan

- [ ] Tulis skrip demo.
- [ ] Siapkan akun dan data demo.
- [ ] Tentukan anggota yang menjelaskan setiap bagian.
- [ ] Lakukan simulasi penuh.
- [ ] Siapkan jawaban untuk pertanyaan tentang SPL, model fitur, variabilitas, pengujian, keamanan, dan penggunaan AI.
- [ ] Siapkan cadangan jika internet atau hosting bermasalah.

### Hasil

- Skrip demo.
- Data dan akun demo yang siap.
- Pembagian presenter.

### Kriteria selesai

- Demo dapat dilakukan tanpa mengubah kode atau database secara manual.
- Setiap anggota memahami bagian yang dijelaskannya.
- Perbedaan tiga produk dapat ditunjukkan dalam waktu presentasi yang tersedia.

---

## Pemeriksaan akhir sebelum pengumpulan

- [ ] Versi final sudah ditentukan.
- [ ] SRS final sudah sesuai aplikasi.
- [ ] Nama dan NIM anggota sudah lengkap.
- [ ] Seluruh pengujian otomatis lulus.
- [ ] Tiga link deploy dapat dibuka.
- [ ] Repository GitHub rapi dan tidak berisi secret.
- [ ] README berisi cara menjalankan dan link produk.
- [ ] Refleksi dan catatan penggunaan AI selesai.
- [ ] Skrip demo dan simulasi selesai.
- [ ] File pengumpulan sudah diperiksa satu per satu.
- [ ] Kelompok menyimpan salinan cadangan paket pengumpulan.

## Aturan perubahan setelah rencana ini disetujui

1. Fitur baru tidak ditambahkan setelah Bagian 1 selesai.
2. Perubahan ruang lingkup harus dicatat sebagai keputusan kelompok.
3. Setiap perubahan fitur harus diikuti perubahan SRS, pengujian, dan dokumentasi terkait.
4. Bug yang memengaruhi demo, keamanan, atau aturan bisnis diprioritaskan daripada perbaikan tampilan.
5. Jika waktu tidak cukup, kurangi klaim dan ruang lingkup secara jujur, bukan menyembunyikan bagian yang belum selesai.
