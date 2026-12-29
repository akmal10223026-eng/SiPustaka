# Menjalankan SiPustaka dengan Docker

Docker adalah opsi tambahan. Cara biasa dengan `npm run start:all` tetap didukung.

## Syarat

- Docker Desktop (Windows/macOS) atau Docker Engine + Compose (Linux) terpasang dan berjalan.

## Menjalankan Kampus dan Umum

Dari folder proyek:

```powershell
docker compose up --build
```

Lalu buka:

- SiPustaka Kampus: http://localhost:3000
- SiPustaka Umum: http://localhost:3002

Kedua container memakai image yang sama (`sipustaka:latest`). Perbedaannya hanya konfigurasi produk, database, dan port. Ini menunjukkan konsep lini produk: satu basis kode menghasilkan Kampus dan Umum.

Untuk berjalan di latar belakang:

```powershell
docker compose up --build -d
docker compose ps
docker compose logs -f
```

Menghentikan container tanpa menghapus data:

```powershell
docker compose down
```

## Data dan backup

Folder berikut dihubungkan dari komputer ke container:

- `data/` berisi `kampus.db` dan `umum.db`.
- `backups/` berisi backup otomatis/manual.

Karena itu data tetap ada setelah `docker compose down`, container dibuat ulang, atau image dibangun ulang. Jangan menjalankan `docker compose down -v` bila tidak ingin menghapus volume Docker lain; data bind mount proyek tetap berada di folder proyek, tetapi perintah itu tidak diperlukan untuk pemakaian normal.

Jangan commit file `.db`, folder `backups/`, atau `.env` ke GitHub.

## Variabel lingkungan

Bila file `.env` ada, Docker Compose membacanya. Untuk demo lokal, kata sandi demo bawaan tetap bekerja. Untuk production, atur minimal:

```env
NODE_ENV=production
PETUGAS_PASSWORD=kata-sandi-kuat
ANGGOTA_PASSWORD=kata-sandi-kuat
RESEND_API_KEY=...
EMAIL_FROM=SiPustaka <noreply@domainkamu>
APP_BASE_URL_KAMPUS=https://kampus.domainkamu
APP_BASE_URL_UMUM=https://umum.domainkamu
```

Jangan menulis kata sandi asli di `docker-compose.yml`.

## Perintah berguna

```powershell
docker compose build
docker compose up -d
docker compose restart
docker compose logs -f kampus
docker compose logs -f umum
docker compose down
```

Menjalankan pengujian otomatis dari folder proyek:

```powershell
npm test
```

Catatan: jangan menjalankan server biasa (`npm run start:all`) dan Docker bersamaan karena keduanya memakai port 3000 dan 3002 serta file database yang sama.
