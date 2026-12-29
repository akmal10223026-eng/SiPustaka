# API SiPustaka

Semua error berbentuk `{ "error": "pesan" }`. Endpoint nonpublik memakai `Authorization: Bearer <token>`.

| Endpoint | Peran | Fitur | Status |
|---|---|---|---|
| POST /api/login | Publik | Inti | Berjalan; anggota Kampus memakai email kampus, anggota Umum memakai email pribadi, keduanya dengan kata sandi SiPustaka |
| POST /api/logout | Login | Inti | Berjalan |
| GET /api/product | Publik | Inti | Berjalan |
| GET /api/books?q=&category= | Publik | Inti | Berjalan |
| POST /api/books | Petugas | Inti | Berjalan |
| GET/POST /api/members | Petugas | Inti | Berjalan; akun anggota dibuat pada semua produk |
| POST /api/members/:id/account | Petugas | Inti | Atur/reset kata sandi anggota |
| POST /api/members/:id/email | Petugas | Inti | Atur email anggota (Kampus wajib domain kampus; Umum email pribadi valid) |
| POST /api/members/:id/delete | Petugas | Keanggotaan | Hapus anggota; ditolak bila masih ada kewajiban aktif |
| GET/POST /api/loans | Petugas | Inti | Berjalan; body peminjaman memakai `memberId` dan `bookId` |
| GET /api/borrow-requests | Petugas | Pinjam Mandiri | Antrean pengajuan menunggu diambil |
| POST /api/borrow-requests | Anggota | Pinjam Mandiri | Ajukan peminjaman buku |
| POST /api/borrow-requests/:id/fulfill | Petugas | Pinjam Mandiri | Serahkan buku dan aktifkan pinjaman |
| POST /api/borrow-requests/:id/cancel | Petugas/anggota pemilik | Pinjam Mandiri | Batalkan pengajuan |
| POST /api/loans/:id/return | Petugas | Inti | Berjalan |
| POST /api/loans/:id/renew | Petugas/anggota pemilik | Perpanjangan | Berjalan |
| POST /api/loans/:id/lost | Petugas | Ganti Buku | Berjalan; body `condition`, `note`, dan `repairCost` khusus rusak ringan |
| GET /api/fines, POST /api/fines/:id/pay | Petugas | Denda/Ganti Buku | Berjalan |
| GET /api/billing | Petugas | Penagihan | Berjalan |
| POST /api/members/:id/clearance | Petugas | Bebas Pinjam | Berjalan |
| GET /api/stats | Petugas | Statistik | Berjalan |
| GET /api/me | Anggota | Pinjam Mandiri/Portal Anggota | Pengajuan, pinjaman, denda, dan reservasi anggota |
| POST /api/me/password | Anggota | Inti | Ganti kata sandi sendiri; sesi lain dibatalkan |
| POST /api/reservations | Anggota | Reservasi | Berjalan |
| POST /api/reservations/:id/cancel | Anggota pemilik | Reservasi | Batalkan reservasi |


## Tambahan 27 Desember 2026

- `GET /api/books?page=1&pageSize=12&sort=populer|judul|tersedia&availableOnly=1` mengembalikan `{items,total,page,pageSize,totalPages,summary}`. Tanpa `page/pageSize`, respons lama berupa array tetap dipertahankan.
- `POST /api/email/verify` `{token}`, `POST /api/email/resend` `{email}` atau sesi anggota.
- `POST /api/password/forgot` `{email}`, `POST /api/password/reset` `{token,newPassword,confirmPassword}`.
- `GET/POST /api/staff` dan `POST /api/staff/action` khusus admin.
- `GET /api/audit?page=1&pageSize=25` untuk petugas.
- `GET/POST /api/backups` khusus admin.
- Reservasi memiliki `expiresAt` (3 hari) dan `status` aktif/dibatalkan/kedaluwarsa.

- `POST /api/members/:id/verify-email` (petugas): menandai email anggota terverifikasi secara manual bila tautan verifikasi tidak terkirim; tercatat di audit log.
