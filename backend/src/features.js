'use strict';
// Model fitur lini produk (lihat docs/SRS.md, bagian Model Variabilitas).
const fs = require('node:fs');

const MANDATORY = ['katalog', 'keanggotaan', 'peminjaman', 'pengembalian', 'pinjamMandiri'];
const XOR_GROUP = ['kebijakanReguler', 'kebijakanPanjang'];
const OPTIONAL = ['perpanjangan', 'reservasi', 'portalAnggota', 'sanksi', 'penagihan', 'bebasPinjam', 'statistik'];
const OR_GROUP = ['dendaKeterlambatan', 'suspensi', 'gantiBuku']; // anak dari "sanksi"
const REQUIRES = [
  ['reservasi', 'portalAnggota'],
  ['penagihan', 'dendaKeterlambatan'],
  ['bebasPinjam', 'sanksi'],
];
const ALL = [...MANDATORY, ...XOR_GROUP, ...OPTIONAL, ...OR_GROUP];
const POLICIES = {
  kebijakanReguler: { loanDays: 7, maxTitles: 3 },
  kebijakanPanjang: { loanDays: 14, maxTitles: 10 },
};
// Hanya parameter ini yang boleh diubah lewat konfigurasi produk.
// Batas perpanjangan adalah aturan SRS (maksimal dua kali), bukan parameter bebas.
const ALLOWED_PARAMS = ['finePerDay', 'lostMultiplier', 'damagedHeavyMultiplier', 'damagedMediumMultiplier', 'damagedLightMaxMultiplier', 'memberEmailDomain'];
const ALLOWED_KEYS = ['id', 'name', 'features', 'params'];

/** Mengembalikan daftar pelanggaran fitur; kosong berarti pilihan fitur valid. */
function validate(features) {
  if (!Array.isArray(features) || features.some((f) => typeof f !== 'string')) {
    return ['Konfigurasi harus memiliki array "features" berisi string'];
  }
  const on = new Set(features);
  const errors = [];
  if (on.size !== features.length) errors.push('Ada fitur yang ditulis dua kali');
  for (const f of on) if (!ALL.includes(f)) errors.push(`Fitur tidak dikenal: ${f}`);
  for (const f of MANDATORY) if (!on.has(f)) errors.push(`Fitur wajib tidak dipilih: ${f}`);
  if (XOR_GROUP.filter((f) => on.has(f)).length !== 1) errors.push('Pilih tepat satu kebijakan pinjam (XOR)');
  const orCount = OR_GROUP.filter((f) => on.has(f)).length;
  if (on.has('sanksi') && orCount === 0) errors.push('Fitur sanksi butuh minimal satu jenis sanksi (OR)');
  if (!on.has('sanksi') && orCount > 0) errors.push('Jenis sanksi dipilih tanpa fitur sanksi');
  for (const [a, b] of REQUIRES) if (on.has(a) && !on.has(b)) errors.push(`${a} membutuhkan ${b}`);
  return errors;
}

function buildProduct(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('Konfigurasi produk harus berupa objek JSON');
  }
  const errors = validate(raw.features);
  for (const key of Object.keys(raw)) {
    if (!ALLOWED_KEYS.includes(key)) errors.push(`Kunci konfigurasi tidak dikenal: ${key}`);
  }
  if (typeof raw.id !== 'string' || !/^[a-z0-9][a-z0-9-]*$/.test(raw.id)) {
    errors.push('Konfigurasi harus memiliki "id" berupa huruf kecil, angka, atau tanda hubung');
  }
  if (typeof raw.name !== 'string' || !raw.name.trim()) {
    errors.push('Konfigurasi harus memiliki "name" yang tidak kosong');
  }
  if (raw.params !== undefined && (!raw.params || typeof raw.params !== 'object' || Array.isArray(raw.params))) {
    errors.push('Parameter konfigurasi harus berupa objek');
  }
  const params = { finePerDay: 1000, lostMultiplier: 5, damagedHeavyMultiplier: 5, damagedMediumMultiplier: 2, damagedLightMaxMultiplier: 1, memberEmailDomain: null };
  for (const [key, value] of Object.entries(raw.params || {})) {
    if (!ALLOWED_PARAMS.includes(key)) {
      errors.push(`Parameter tidak dikenal atau tidak boleh diubah: ${key}`);
    } else if (key === 'finePerDay' && !raw.features?.includes('dendaKeterlambatan')) {
      errors.push('Parameter finePerDay hanya untuk produk dengan dendaKeterlambatan');
    } else if (key === 'memberEmailDomain') {
      if (typeof value !== 'string' || !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(value)) {
        errors.push('Parameter memberEmailDomain harus berupa domain email yang valid');
      } else {
        params[key] = value.toLowerCase();
      }
    } else if (key !== 'finePerDay' && !raw.features?.includes('gantiBuku')) {
      errors.push(`Parameter ${key} hanya untuk produk dengan gantiBuku`);
    } else if (!Number.isInteger(value) || value <= 0) {
      errors.push(`Parameter ${key} harus bilangan bulat positif`);
    } else {
      params[key] = value;
    }
  }
  if (errors.length) throw new Error(`Konfigurasi tidak valid:\n- ${errors.join('\n- ')}`);
  const policy = POLICIES[XOR_GROUP.find((f) => raw.features.includes(f))];
  const set = new Set(raw.features);
  return {
    id: raw.id,
    name: raw.name.trim(),
    features: [...set],
    has: (f) => set.has(f),
    ...policy,
    ...params,
    maxRenewals: 2,
  };
}

const loadProduct = (file) => buildProduct(JSON.parse(fs.readFileSync(file, 'utf8')));

module.exports = { validate, buildProduct, loadProduct, MANDATORY, XOR_GROUP, OPTIONAL, OR_GROUP, REQUIRES, ALLOWED_PARAMS };
