# Deploy SiPustaka ke Railway

Railway bisa dipakai untuk SiPustaka. Karena SiPustaka menghasilkan dua produk
dari satu basis kode, buat **dua service** dari repository yang sama:

| Service | PRODUCT_CONFIG | DB_FILE | Volume mount |
|---|---|---|---|
| `sipustaka-kampus` | `backend/config/products/kampus.json` | `/app/data/kampus.db` | `/app/data` |
| `sipustaka-umum` | `backend/config/products/umum.json` | `/app/data/umum.db` | `/app/data` |

Masing-masing service mempunyai volume sendiri, jadi database Kampus dan Umum
tetap terpisah dan persisten setelah restart/redeploy.

## Langkah

1. Push proyek ini ke GitHub. Jangan commit `.env`, file `.db`, atau `backups/`.
2. Di Railway, buat project baru dari repository GitHub tersebut. Railway akan
   memakai `Dockerfile` dan `railway.toml` di root proyek.
3. Beri nama service pertama `sipustaka-kampus`.
4. Tambahkan service kedua dari repository yang sama, beri nama
   `sipustaka-umum`.
5. Pada tiap service, tambahkan volume dengan mount path `/app/data`.
6. Atur variabel di bawah pada tiap service, lalu generate domain publik
   (Settings > Networking > Generate Domain).
7. Setelah domain terbentuk, isi `APP_BASE_URL` dengan domain service itu
   sendiri, misalnya `https://sipustaka-kampus-production.up.railway.app`.

## Variabel wajib tiap service

```env
NODE_ENV=production
PRODUCT_CONFIG=backend/config/products/kampus.json
DB_FILE=/app/data/kampus.db
BACKUP_DIR=/app/data/backups
RAILWAY_RUN_UID=0
PETUGAS_PASSWORD=<kata sandi kuat pilihan kelompok>
ANGGOTA_PASSWORD=<kata sandi demo anggota pilihan kelompok>
APP_BASE_URL=https://<domain-service-ini>
```

Untuk service Umum, ganti `PRODUCT_CONFIG` menjadi
`backend/config/products/umum.json` dan `DB_FILE` menjadi
`/app/data/umum.db`.

Catatan:

- Jangan mengatur `PORT`; Railway menyediakannya dan aplikasi membacanya.
- `RAILWAY_RUN_UID=0` diperlukan karena volume Railway dimount sebagai root,
  sedangkan image menjalankan aplikasi sebagai user non-root `node`.
- `BACKUP_DIR` diarahkan ke dalam volume agar backup otomatis ikut persisten.
  Satu service hanya boleh mempunyai satu volume, jadi database dan backup
  berbagi volume yang sama.
- Pada `NODE_ENV=production`, aplikasi menolak jalan bila `PETUGAS_PASSWORD`
  atau `ANGGOTA_PASSWORD` belum diatur, dan kredensial demo tidak ditampilkan
  di halaman login.
- Email verifikasi/reset nyata memerlukan `RESEND_API_KEY` dan `EMAIL_FROM`.
  Tanpa itu, tautan verifikasi tidak dikirim pada mode production; petugas
  dapat menandai email anggota terverifikasi secara manual dari menu Anggota
  (tombol **Tandai terverifikasi**) setelah memastikan identitas anggota,
  supaya pinjam mandiri/reservasi tidak terkunci. Lupa kata sandi lewat email
  tetap memerlukan Resend; tanpa itu petugas mengatur ulang kata sandi anggota.

## Uji setelah deploy

1. Buka domain Kampus dan Umum; pastikan nama produk dan kebijakan pinjamnya
   benar (Kampus 7 hari/3 judul, Umum 14 hari/10 judul).
2. Login petugas dengan kata sandi production, lalu ganti/atur akun petugas
   pribadi dari menu Akun Petugas.
3. Daftarkan anggota uji: Kampus wajib email `@student.sttcipasung.ac.id`,
   Umum menerima email pribadi.
4. Uji pinjam mandiri, penyerahan buku, pengembalian, dan reservasi di Umum.
5. Redeploy/restart service, lalu pastikan data anggota uji masih ada. Ini
   membuktikan volume persisten bekerja.
6. Catat kedua link publik ke SRS dan dokumen kelompok.

## Biaya

Paket Free Railway US$0/bulan dengan jatah pemakaian US$5/bulan tanpa kartu
kredit; service dapat tidur saat idle dan berhenti bila jatah habis, tetapi
volume tetap persisten. Paket Hobby sekitar US$5/bulan termasuk kredit
pemakaian US$5 untuk service yang selalu bangun. Dua service kecil dan dua
volume SQLite seharusnya berada dalam jatah Free, tetapi angka pastinya
tergantung pemakaian. Periksa halaman harga Railway sebelum berlangganan.
