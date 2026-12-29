# Login Email Kampus + Kata Sandi SiPustaka

Anggota SiPustaka Kampus masuk memakai email kampus dan kata sandi khusus SiPustaka. Anggota SiPustaka Umum memakai email pribadi yang valid, misalnya Gmail atau Yahoo. Kata sandi yang dipakai adalah kata sandi SiPustaka, bukan kata sandi email.

## Aturan

- Email anggota Kampus wajib berdomain `student.sttcipasung.ac.id`.
- SiPustaka tidak memakai nomor kartu anggota. Identitas anggota adalah nama dan email terdaftar pada produk tersebut (Kampus: email kampus; Umum: email pribadi); ID internal database tidak perlu dihafal anggota.
- Petugas lokal tetap memakai nama pengguna `petugas`.
- Kata sandi awal minimal 8 karakter.
- Jika petugas mengosongkan kata sandi awal, sistem membuat kata sandi acak dan menampilkannya dalam dialog yang dapat disalin.
- Lima percobaan login gagal dalam 15 menit akan diblokir sementara.
- Kata sandi disimpan sebagai hash scrypt, bukan teks asli.

## Anggota lama

Petugas membuka menu **Anggota**, menekan **Atur email** untuk mengisi email kampus anggota, lalu **Atur kata sandi** bila anggota belum mengetahui kata sandinya. Petugas dapat mengetik kata sandi buatan sendiri yang mudah diingat; kosongkan hanya bila ingin kata sandi acak. Anggota yang sudah login juga dapat mengganti kata sandinya sendiri di menu Pinjaman Saya.

## Akun demo lokal

- Anggota: `andi@student.sttcipasung.ac.id` / `anggota123`
- Petugas: `petugas` / `petugas123`

Akun demo hanya untuk pengembangan lokal dan tidak boleh dipakai pada deploy publik.

## Konfigurasi domain

Domain bawaan dapat diganti melalui `.env`:

```env
```
