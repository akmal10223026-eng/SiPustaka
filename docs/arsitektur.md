# Arsitektur SiPustaka

```text
backend/config/products/*.json
        |
        v
backend/src/features.js  -- validasi model fitur, XOR, OR, C1-C3
        |
        v
produk aktif
   |          |             |
   v          v             v
frontend/    backend/src/server.js  backend/src/library.js
UI         API + peran    aturan domain
                         |
                         v
                    backend/src/db.js + schema.sql
                    SQLite satu file per produk
```

Prinsip: antarmuka menyembunyikan fitur nonaktif, API menolak endpoint fitur nonaktif, dan domain memutuskan aturan bisnis.

Teknologi SRS: HTML/CSS/JavaScript tanpa build, Node.js 22.13+ modul bawaan, SQLite `node:sqlite`, pengujian `node:test`, hosting Render satu layanan per produk.
