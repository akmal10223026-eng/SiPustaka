# Pembagian File per Anggota untuk Push ke GitHub

Satu repository untuk seluruh proyek. Setiap anggota commit dan push file
bagiannya dari akun GitHub masing-masing, supaya kontribusi tiap anggota
terlihat. Jangan membuat repository terpisah per anggota dan jangan
mengunggah file lewat web GitHub satu per satu; gunakan git dari folder
proyek yang sama.

## Yang TIDAK boleh di-push siapa pun

- `data/kampus.db` dan `data/umum.db` — database adalah data hasil menjalankan
  aplikasi, bukan kode. Isinya berbeda di tiap laptop, berisi akun dan hash
  kata sandi, dan akan saling menimpa bila di-push bergantian. Database dibuat
  otomatis saat server pertama kali jalan dari `backend/src/schema.sql` dan
  `backend/src/seed.js`; itulah file yang di-push sebagai bukti bagian
  database.
- `.env` — berisi kata sandi/secret. Yang di-push hanya `.env.example`.
- `backups/` dan `node_modules/`.

Ketiganya sudah dikecualikan di `.gitignore`, jadi `git add .` tidak akan
memasukkannya. Tetap periksa `git status` sebelum commit.

## Pembagian file

### Asrori Muhtarom (10223025) — SRS, model fitur, konfigurasi

- `docs/SRS.md`
- `docs/kebutuhan.md`
- `docs/keputusan.md`
- `backend/config/products/kampus.json`
- `backend/config/products/umum.json`
- `backend/src/features.js`

### Akmal Fauzi (10223006) — backend, database, aturan sirkulasi

- `backend/src/server.js`
- `backend/src/library.js`
- `backend/src/db.js`
- `backend/src/schema.sql`
- `backend/src/seed.js`
- `backend/src/email.js`
- `backend/src/backup.js`
- `docs/database.md`
- `docs/api.md`

### Elsa Hendrayani (10223118) — frontend, katalog, tampilan

- `frontend/index.html`
- `frontend/style.css`
- `frontend/app.js`
- `frontend/README.md`

### Rahma Laila Rasyid (10223014) — deploy Railway, dokumentasi, demo

- `Dockerfile`
- `docker-compose.yml`
- `railway.toml`
- `docs/deploy-railway.md`
- `docs/docker.md`
- `docs/checklist-review-kelompok.md`
- `docs/checklist-verifikasi.md`
- `README.md`

### File bersama (commit pertama oleh siapa pun, atau dibagi)

- `package.json`, `.gitignore`, `.dockerignore`, `.env.example`
- `scripts/` (start, seed dummy, backup, benchmark)
- `test/scaffolding.test.js`
- `.github/workflows/test.yml`
- `docs/langkah-pembuatan.md`, `docs/planning.md`, `docs/arsitektur.md`,
  `docs/login-email-kampus.md`, laporan audit

## Cara push per anggota

Dari folder proyek di laptop masing-masing (setelah clone repository):

```powershell
git pull
git add <file bagianmu>
git status
git commit -m "feat: <bagian yang dikerjakan>"
git push
```

Aturan mainnya:

1. `git pull` dulu sebelum mulai dan sebelum push, supaya tidak menimpa
   pekerjaan anggota lain.
2. Commit hanya file bagianmu. Bila mengubah file anggota lain, beri tahu
   pemiliknya dan tulis alasannya di pesan commit.
3. Jangan commit file `.db`, `.env`, atau `backups/`; bila muncul di
   `git status`, berarti `.gitignore` belum terbaca — berhenti dan periksa.
4. Setelah push, anggota lain menjalankan `git pull` lalu `npm test`.
