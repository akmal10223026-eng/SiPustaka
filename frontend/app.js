'use strict';
/*
 * Frontend SiPustaka
 * - Membaca konfigurasi produk dari backend (FR-CFG-03).
 * - Menu dan tombol mengikuti fitur aktif serta peran pengguna.
 * - Aturan bisnis final tetap diputuskan backend.
 */
const $ = (id) => document.getElementById(id);
const CATEGORIES = ['Semua', 'Pengembangan Diri', 'Bisnis & Ekonomi', 'Komik', 'Sastra', 'Teknologi', 'Referensi', 'Lainnya'];
const FEATURE_LABELS = {
  katalog: 'Katalog', keanggotaan: 'Keanggotaan', peminjaman: 'Peminjaman', pengembalian: 'Pengembalian',
  kebijakanReguler: 'Reguler 7 hari', kebijakanPanjang: 'Panjang 14 hari', perpanjangan: 'Perpanjangan',
  pinjamMandiri: 'Pinjam Mandiri', portalAnggota: 'Portal Anggota', reservasi: 'Reservasi', sanksi: 'Sanksi',
  dendaKeterlambatan: 'Denda', suspensi: 'Skors', gantiBuku: 'Ganti Buku',
  penagihan: 'Penagihan', bebasPinjam: 'Bebas Pinjam', statistik: 'Statistik',
};
const COVERS = {
  Sastra: ['#7c2d12', '#ea580c'], Teknologi: ['#0f3d5c', '#0284c7'],
  'Pengembangan Diri': ['#14532d', '#22c55e'], 'Bisnis & Ekonomi': ['#713f12', '#eab308'],
  Komik: ['#701a75', '#d946ef'], Referensi: ['#334155', '#64748b'], Lainnya: ['#365314', '#84cc16'],
};

let product = null;
let token = sessionStorage.getItem('sipustaka-token');
let role = sessionStorage.getItem('sipustaka-role');
let currentView = 'Beranda';
let catalogState = { q: '', category: 'Semua', sort: 'populer', availableOnly: false, page: 1, pageSize: 12 };
let staffRole = sessionStorage.getItem('sipustaka-staff-role');
let userName = sessionStorage.getItem('sipustaka-user-name');
let selectedBookId = null;

const has = (feature) => product?.features.includes(feature);
const isStaff = () => role === 'petugas';
const isAdmin = () => isStaff() && staffRole === 'admin';
const isMember = () => role === 'anggota';
const rupiah = (value) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(value || 0);
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
const isOverdue = (loan) => loan.dueAt < today();

function el(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key === 'className') node.className = value;
    else if (key === 'text') node.textContent = value;
    else if (key.startsWith('on') && typeof value === 'function') node.addEventListener(key.slice(2).toLowerCase(), value);
    else if (value !== false && value != null) node.setAttribute(key, value === true ? '' : value);
  }
  for (const child of [].concat(children).flat().filter(Boolean)) {
    node.append(child.nodeType ? child : document.createTextNode(child));
  }
  return node;
}

function toast(message, type = 'ok') {
  const node = el('div', { className: `toast ${type === 'error' ? 'error' : ''}`, text: message });
  $('toast-stack').append(node);
  setTimeout(() => node.remove(), 5200);
}

async function api(path, body) {
  const response = await fetch(`/api/${path}`, {
    method: body ? 'POST' : 'GET',
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401 && token) clearSession(false);
    throw new Error(data.error || `Permintaan gagal (${response.status})`);
  }
  return data;
}

function clearSession(notify = true) {
  token = null; role = null;
  sessionStorage.removeItem('sipustaka-token');
  sessionStorage.removeItem('sipustaka-role');
  sessionStorage.removeItem('sipustaka-staff-role');
  sessionStorage.removeItem('sipustaka-user-name');
  staffRole = null; userName = null;
  if (notify) toast('Kamu sudah keluar.');
}

async function act(path, body, successMessage) {
  try {
    const result = await api(path, body);
    toast(typeof successMessage === 'function' ? successMessage(result) : successMessage);
    await render();
    await refreshHeroStats();
    return result;
  } catch (error) {
    toast(error.message, 'error');
    return null;
  }
}

function button(label, className, onClick, disabled = false) {
  return el('button', { type: 'button', className: `btn ${className}`, onclick: onClick, disabled }, label);
}

function badge(text, kind = 'info') {
  return el('span', { className: `badge badge-${kind}`, text });
}

const CONDITION_LABELS = {
  hilang: 'Hilang',
  'rusak-ringan': 'Rusak ringan',
  'rusak-sedang': 'Rusak sedang',
  'rusak-berat': 'Rusak berat',
};

function fineCalculation(fine) {
  if (fine.condition === 'rusak-ringan') return `Biaya perbaikan (maks. ${rupiah(fine.basePrice)})`;
  if (fine.basePrice != null && fine.multiplier != null) return `${rupiah(fine.basePrice)} × ${fine.multiplier}`;
  return '-';
}

function openConditionDialog(loan) {
  document.querySelector('.condition-dialog')?.remove();
  const price = loan.bookPrice || 0;
  const conditionSelect = select('condition', [
    ['hilang', `Hilang — ${product.lostMultiplier}× harga buku`],
    ['rusak-ringan', `Rusak ringan — biaya perbaikan, maks. ${product.damagedLightMaxMultiplier}× harga buku`],
    ['rusak-sedang', `Rusak sedang — ${product.damagedMediumMultiplier}× harga buku`],
    ['rusak-berat', `Rusak berat/tidak bisa dipakai — ${product.damagedHeavyMultiplier}× harga buku`],
  ], 'hilang');
  const repairInput = input('repairCost', `Contoh 25000 (maks. ${price * product.damagedLightMaxMultiplier})`, 'number', false);
  repairInput.min = '1';
  repairInput.max = String(price * product.damagedLightMaxMultiplier);
  repairInput.step = '1';
  const repairField = field('Biaya perbaikan (Rp)', repairInput);
  const noteInput = el('textarea', {
    name: 'note', required: true, rows: '3', maxlength: '500',
    placeholder: 'Contoh: sampul robek dan halaman 20-25 hilang',
    'aria-label': 'Keterangan kondisi buku',
  });
  const preview = el('div', { className: 'condition-preview', 'aria-live': 'polite' });

  const updatePreview = () => {
    const condition = conditionSelect.value;
    repairField.hidden = condition !== 'rusak-ringan';
    repairInput.required = condition === 'rusak-ringan';
    let calculation;
    let stockNote;
    if (condition === 'hilang') {
      calculation = `${rupiah(price)} × ${product.lostMultiplier} = ${rupiah(price * product.lostMultiplier)}`;
      stockNote = 'Stok eksemplar berkurang satu.';
    } else if (condition === 'rusak-berat') {
      calculation = `${rupiah(price)} × ${product.damagedHeavyMultiplier} = ${rupiah(price * product.damagedHeavyMultiplier)}`;
      stockNote = 'Buku dianggap tidak bisa dipakai, stok eksemplar berkurang satu.';
    } else if (condition === 'rusak-sedang') {
      calculation = `${rupiah(price)} × ${product.damagedMediumMultiplier} = ${rupiah(price * product.damagedMediumMultiplier)}`;
      stockNote = 'Buku dikembalikan dan stok tidak berkurang.';
    } else {
      const repairCost = Number(repairInput.value || 0);
      calculation = repairCost > 0 ? `Biaya perbaikan = ${rupiah(repairCost)}` : 'Isi biaya perbaikan untuk melihat total denda.';
      stockNote = `Maksimal ${rupiah(price * product.damagedLightMaxMultiplier)}. Buku dikembalikan dan stok tidak berkurang.`;
    }
    preview.replaceChildren(
      el('strong', { text: `Perkiraan denda: ${calculation}` }),
      el('span', { text: `${stockNote} Denda keterlambatan, bila ada, dihitung terpisah.` }),
    );
  };
  conditionSelect.addEventListener('change', updatePreview);
  repairInput.addEventListener('input', updatePreview);

  const dialog = el('dialog', { className: 'condition-dialog', 'aria-labelledby': 'condition-title' });
  const formNode = el('form', { className: 'condition-form' }, [
    el('div', { className: 'condition-head' }, [
      el('div', {}, [
        el('h2', { id: 'condition-title', text: 'Catat kondisi buku' }),
        el('p', { text: `${loan.title} · ${loan.memberName} · harga buku ${rupiah(price)}` }),
      ]),
      button('Tutup', 'btn-soft btn-small', () => dialog.close()),
    ]),
    field('Kondisi buku', conditionSelect),
    repairField,
    field('Keterangan wajib', noteInput),
    preview,
    el('div', { className: 'condition-actions' }, [
      button('Batal', 'btn-soft', () => dialog.close()),
      el('button', { type: 'submit', className: 'btn btn-danger-solid' }, 'Simpan kondisi dan denda'),
    ]),
  ]);
  formNode.addEventListener('submit', async (event) => {
    event.preventDefault();
    const condition = conditionSelect.value;
    const result = await act(`loans/${loan.id}/lost`, {
      condition,
      note: noteInput.value.trim(),
      repairCost: condition === 'rusak-ringan' ? Number(repairInput.value) : undefined,
    }, (data) => `${CONDITION_LABELS[condition]} berhasil dicatat. Denda ${rupiah(data.amount)}.`);
    if (result) dialog.close();
  });
  dialog.append(formNode);
  dialog.addEventListener('close', () => dialog.remove());
  document.body.append(dialog);
  updatePreview();
  dialog.showModal();
  conditionSelect.focus();
}

function sectionHead(title, description, action) {
  return el('div', { className: 'section-head' }, [
    el('div', {}, [el('h2', { text: title }), description && el('p', { text: description })]),
    action,
  ]);
}

function field(label, input) {
  return el('label', { className: 'field' }, [el('span', { text: label }), input]);
}

function input(name, placeholder, type = 'text', required = true) {
  return el('input', { name, placeholder, type, required, 'aria-label': placeholder });
}

function select(name, options, value) {
  const node = el('select', { name, 'aria-label': name });
  for (const [optionValue, label, disabled] of options) {
    node.append(el('option', { value: optionValue, disabled: Boolean(disabled), selected: optionValue === value }, label));
  }
  return node;
}

function form(fields, submitLabel, onSubmit) {
  const node = el('form', { className: 'form-grid' }, [
    ...fields.filter(Boolean),
    el('button', { type: 'submit', className: 'btn btn-primary' }, submitLabel),
  ]);
  node.addEventListener('submit', async (event) => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(node));
    await onSubmit(values);
  });
  return node;
}

function table(headers, rows) {
  if (!rows.length) return el('div', { className: 'empty', text: 'Belum ada data pada bagian ini.' });
  return el('div', { className: 'table-wrap' }, [
    el('table', {}, [
      el('thead', {}, el('tr', {}, headers.map((header) => el('th', { text: header })))),
      el('tbody', {}, rows.map((row) => el('tr', {}, row.map((cell) => el('td', {}, cell))))),
    ]),
  ]);
}

function initials(title) {
  return title.split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0]).join('').toUpperCase();
}

function bookCard(book) {
  const [a, b] = COVERS[book.category] || COVERS.Lainnya;
  const borrowable = book.type === 'buku' && book.available > 0;
  const cover = el('div', { className: 'cover' }, [
    el('span', { className: 'cover-spine', 'aria-hidden': 'true' }),
    el('span', { className: 'category', text: book.category }),
    el('span', { className: 'cover-title', text: book.title }),
    el('span', { className: 'cover-author', text: book.author }),
    el('span', { className: 'initials', 'aria-hidden': 'true', text: initials(book.title) }),
  ]);
  cover.style.setProperty('--cover-a', a);
  cover.style.setProperty('--cover-b', b);
  const coverSrc = book.coverUrl || (book.isbn ? `https://covers.openlibrary.org/b/isbn/${book.isbn}-L.jpg` : null);
  if (coverSrc) {
    const img = el('img', { className: 'cover-img', src: coverSrc, alt: `Sampul ${book.title}`, loading: 'lazy' });
    img.addEventListener('error', () => img.remove());
    img.addEventListener('load', () => { if (img.naturalWidth <= 1) img.remove(); else cover.classList.add('has-img'); });
    cover.append(img);
  } else {
    // Sampul asli dari Open Library berdasarkan judul+pengarang; gagal = sampul CSS tetap tampil.
    const cacheKey = `cover:${book.title}|${book.author}`;
    const cached = sessionStorage.getItem(cacheKey);
    const applyCover = (url) => {
      if (!url) return;
      const img = el('img', { className: 'cover-img', src: url, alt: `Sampul ${book.title}`, loading: 'lazy' });
      img.addEventListener('error', () => img.remove());
      img.addEventListener('load', () => { if (img.naturalWidth <= 1) img.remove(); else cover.classList.add('has-img'); });
      cover.append(img);
    };
    if (cached) applyCover(cached);
    else if (cached === null) {
      fetch(`https://openlibrary.org/search.json?title=${encodeURIComponent(book.title)}&author=${encodeURIComponent(book.author)}&limit=1&fields=cover_i`)
        .then((r) => r.json())
        .then((data) => {
          const coverId = data.docs?.[0]?.cover_i;
          const url = coverId ? `https://covers.openlibrary.org/b/id/${coverId}-L.jpg` : '';
          sessionStorage.setItem(cacheKey, url);
          applyCover(url);
        }).catch(() => sessionStorage.setItem(cacheKey, ''));
    }
  }

  const availability = book.type !== 'buku'
    ? badge(`Baca di tempat · ${book.type}`, 'info')
    : borrowable ? badge('Bisa dipinjam', 'ok') : badge('Sedang habis', 'warn');
  const stockPercent = book.copies > 0 ? Math.max(0, Math.min(100, (book.available / book.copies) * 100)) : 0;
  const stockBar = el('div', { className: 'stock-bar', 'aria-hidden': 'true' }, el('span'));
  stockBar.firstChild.style.width = `${stockPercent}%`;

  let action = null;
  if (book.type !== 'buku') {
    action = button('Baca di tempat', 'btn-soft btn-small', () => toast('Koleksi ini hanya dapat dibaca di perpustakaan.'), true);
  } else if (isMember() && has('reservasi') && book.available <= (book.reserved || 0)) {
    action = button('Reservasi', 'btn-amber btn-small', () => act('reservations', { bookId: book.id }, 'Reservasi berhasil dibuat.'));
  } else if (!borrowable) {
    action = isMember() && has('reservasi')
      ? button('Reservasi', 'btn-amber btn-small', () => act('reservations', { bookId: book.id }, 'Reservasi berhasil dibuat.'))
      : button('Sedang habis', 'btn-soft btn-small', () => {}, true);
  } else if (isStaff()) {
    action = button('Catat peminjaman', 'btn-primary btn-small', () => {
      selectedBookId = book.id;
      go('Sirkulasi');
    });
  } else if (isMember()) {
    action = button('Pinjam Buku', 'btn-primary btn-small', async () => {
      const result = await act('borrow-requests', { bookId: book.id },
        (request) => `Pengajuan “${book.title}” berhasil. Ambil buku di perpustakaan sebelum ${request.expiresAt} dan sebutkan nama serta emailmu.`);
      if (result) go('Pinjaman Saya');
    });
  } else {
    action = button('Login anggota untuk meminjam', 'btn-primary btn-small', () => {
      selectedBookId = book.id;
      toast(`Login sebagai anggota, lalu klik Pinjam Buku pada “${book.title}”.`);
      go('Login');
    });
  }

  return el('article', { className: `book-card ${borrowable ? 'is-borrowable' : 'is-unavailable'}` }, [
    cover,
    el('div', { className: 'book-body' }, [
      el('div', { className: 'book-meta' }, [
        badge(book.category, 'info'),
        badge(book.type === 'buku' ? 'Buku' : book.type, book.type === 'buku' ? 'ok' : 'warn'),
      ]),
      el('h3', { text: book.title }),
      el('p', { className: 'book-author', text: book.author }),
      el('div', { className: 'stock-row' }, [
        el('strong', { text: book.type === 'buku' ? `${book.available} dari ${book.copies} eksemplar tersedia` : `${book.copies} eksemplar di perpustakaan` }),
        availability,
      ]),
      stockBar,
      el('p', { className: 'book-detail', text: book.type === 'buku'
        ? `Masa pinjam ${product.loanDays} hari · ${book.loanCount || 0} kali dipinjam${book.reserved ? ` · ${book.reserved} antrean reservasi` : ''}`
        : 'Tidak dapat dibawa pulang. Silakan baca di ruang perpustakaan.' }),
      el('div', { className: 'meta-row' }, [action]),
    ]),
  ]);
}
async function loadCatalogBooks(featuredOnly = false) {
  const params = new URLSearchParams({ page: featuredOnly ? 1 : catalogState.page,
    pageSize: featuredOnly ? 100 : catalogState.pageSize,
    sort: featuredOnly ? 'populer' : catalogState.sort });
  if (!featuredOnly && catalogState.q) params.set('q', catalogState.q);
  if (!featuredOnly && catalogState.category !== 'Semua') params.set('category', catalogState.category);
  if (!featuredOnly && catalogState.availableOnly) params.set('availableOnly', '1');
  return api(`books?${params}`);
}

async function catalogView(featuredOnly = false) {
  const result = await loadCatalogBooks(featuredOnly);
  const allBooks = result.items;
  const books = allBooks;
  const visible = featuredOnly
    ? allBooks.filter((book) => book.type === 'buku' && book.available > 0).slice(0, 6)
    : books;
  const search = input('q', 'Cari judul atau pengarang…', 'search', false);
  search.value = catalogState.q;
  let timer;
  search.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(async () => {
      catalogState.q = search.value; catalogState.page = 1;
      const cursor = search.selectionStart;
      await render(false);
      const nextSearch = document.querySelector('input[name="q"]');
      if (nextSearch) {
        nextSearch.focus();
        nextSearch.setSelectionRange(cursor, cursor);
      }
    }, 260);
  });
  const sort = select('sort', [
    ['populer', 'Paling populer'], ['judul', 'Judul A–Z'], ['tersedia', 'Paling tersedia'],
  ], catalogState.sort);
  sort.addEventListener('change', async () => { catalogState.sort = sort.value; catalogState.page = 1; await render(false); });

  const parts = [
    sectionHead(
      featuredOnly ? 'Buku yang bisa dipinjam' : 'Katalog perpustakaan',
      featuredOnly ? 'Pilihan buku populer yang stoknya tersedia. Login sebagai anggota untuk mengajukan peminjaman.' : 'Cari judul, saring kategori, dan tampilkan hanya buku yang stoknya bisa dipinjam.',
      featuredOnly ? button('Lihat semua katalog', 'btn-soft', () => go('Katalog')) : null,
    ),
  ];
  if (!featuredOnly) {
    parts.push(el('div', { className: 'toolbar' }, [
      field('Pencarian', search),
      field('Urutan', sort),
      field('Hasil', el('input', { value: `${result.total} judul · halaman ${result.page}/${result.totalPages}`, readonly: true, 'aria-label': 'Jumlah hasil' })),
    ]));
    parts.push(el('div', { className: 'category-row' }, CATEGORIES.map((category) => {
      const node = button(category, category === catalogState.category ? 'btn-primary btn-small' : 'btn-soft btn-small', async () => {
        catalogState.category = category;
        catalogState.page = 1;
        await render(false);
      });
      if (category === catalogState.category) node.classList.add('active');
      return node;
    })));
  }
  if (!featuredOnly) {
    parts.push(el('div', { className: 'borrow-guide' }, [
      el('strong', { text: 'Cara meminjam: ' }),
      el('span', { text: isStaff()
        ? 'klik Catat peminjaman pada buku, pilih anggota, lalu simpan. Pengajuan mandiri anggota diserahkan lewat tabel pengajuan di menu Sirkulasi.'
        : isMember()
          ? 'klik Pinjam Buku, lalu ambil buku di perpustakaan dan sebutkan nama dan emailmu kepada petugas.'
          : 'login sebagai anggota, klik Pinjam Buku, lalu ambil buku di perpustakaan sebelum pengajuan kedaluwarsa.' }),
    ]));
    const availableTitles = result.summary.availableTitles;
    const availableCopies = result.summary.availableCopies;
    const unavailableTitles = result.summary.titles - availableTitles;
    parts.push(el('div', { className: 'availability-row' }, [
      button(catalogState.availableOnly ? '✓ Hanya yang bisa dipinjam' : 'Hanya yang bisa dipinjam',
        catalogState.availableOnly ? 'btn-primary btn-small' : 'btn-soft btn-small', async () => {
          catalogState.availableOnly = !catalogState.availableOnly;
          catalogState.page = 1;
          await render(false);
        }),
      el('span', { text: `${availableTitles} judul bisa dipinjam · ${availableCopies} eksemplar tersedia · ${unavailableTitles} judul habis/baca di tempat` }),
    ]));
  }
  parts.push(visible.length
    ? el('div', { className: 'grid book-grid' }, visible.map(bookCard))
    : el('div', { className: 'empty', text: 'Tidak ada koleksi yang cocok. Coba kata kunci atau kategori lain.' }));
  if (!featuredOnly && result.totalPages > 1) {
    const pageButtons = [];
    pageButtons.push(button('‹ Sebelumnya', 'btn-soft btn-small', async () => {
      catalogState.page = Math.max(1, result.page - 1); await render(false);
    }, result.page <= 1));
    for (let page = 1; page <= result.totalPages; page += 1) {
      pageButtons.push(button(String(page), page === result.page ? 'btn-primary btn-small' : 'btn-soft btn-small', async () => {
        catalogState.page = page; await render(false);
      }));
    }
    pageButtons.push(button('Berikutnya ›', 'btn-soft btn-small', async () => {
      catalogState.page = Math.min(result.totalPages, result.page + 1); await render(false);
    }, result.page >= result.totalPages));
    parts.push(el('nav', { className: 'pagination', 'aria-label': 'Halaman katalog' }, pageButtons));
  }

  if (!featuredOnly && isStaff()) {
    parts.push(el('div', { className: 'panel', style: 'margin-top:18px' }, [
      el('h3', { text: 'Tambah koleksi' }),
      form([
        field('Judul', input('title', 'Judul koleksi')),
        field('Pengarang', input('author', 'Nama pengarang')),
        field('Jenis', select('type', ['buku', 'referensi', 'skripsi', 'majalah', 'jurnal'].map((v) => [v, v]))),
        field('Kategori', select('category', CATEGORIES.slice(1).map((v) => [v, v]))),
        field('Eksemplar', input('copies', 'Jumlah eksemplar', 'number')),
        field('Harga (Rp)', input('price', 'Harga buku', 'number')),
        field('ISBN (opsional)', input('isbn', 'Contoh 9780735211292', 'text', false)),
        field('URL sampul (opsional)', input('coverUrl', 'https://…/sampul.jpg', 'url', false)),
      ], 'Tambah koleksi', (values) => act('books', {
        ...values, copies: Number(values.copies), price: Number(values.price),
      }, 'Koleksi berhasil ditambahkan.')),
    ]));
  }
  return parts;
}

function homeCard(icon, title, description, actionLabel, view) {
  return el('article', { className: 'home-card' }, [
    el('div', { className: 'home-icon', 'aria-hidden': 'true', text: icon }),
    el('h3', { text: title }),
    el('p', { text: description }),
    view ? button(actionLabel, 'btn-soft btn-small', () => go(view)) : null,
  ]);
}

function homeSectionHead(label, title, description, action) {
  return el('div', { className: 'home-section-head' }, [
    el('div', {}, [
      el('p', { className: 'section-label', text: label }),
      el('h2', { text: title }),
      el('p', { className: 'section-description', text: description }),
    ]),
    action,
  ]);
}

async function homeView() {
  const featured = await catalogView(true);
  const thirdService = has('reservasi')
    ? homeCard('◉', 'Pinjam Mandiri & Reservasi', 'Anggota dapat mengajukan peminjaman, melihat pinjaman, memperpanjang, dan mengantre buku yang sedang habis.', isMember() ? 'Pinjaman Saya' : isStaff() ? 'Buka sirkulasi' : 'Login anggota', isMember() ? 'Pinjaman Saya' : isStaff() ? 'Sirkulasi' : 'Login')
    : has('penagihan')
      ? homeCard('▤', 'Penagihan & Bebas Pinjam', 'Petugas dapat memantau denda, pembayaran, dan menerbitkan keterangan bebas pinjam.', isStaff() ? 'Buka penagihan' : isMember() ? 'Pinjaman Saya' : 'Login petugas', isStaff() ? 'Penagihan' : isMember() ? 'Pinjaman Saya' : 'Login')
      : homeCard('✓', 'Keanggotaan & Sanksi', 'Data anggota dan aturan skors membantu sirkulasi tetap tertib pada produk ini.', isStaff() ? 'Buka anggota' : isMember() ? 'Pinjaman Saya' : 'Login petugas', isStaff() ? 'Anggota' : isMember() ? 'Pinjaman Saya' : 'Login');
  const quickCards = [
    homeCard('⌕', 'Katalog Online', 'Cari judul dan pengarang, saring kategori, lalu cek ketersediaan.', 'Buka katalog', 'Katalog'),
    homeCard('⇄', 'Sirkulasi Koleksi', 'Peminjaman dan pengembalian dicatat petugas berdasarkan data anggota.', isStaff() ? 'Buka sirkulasi' : isMember() ? 'Lihat pinjaman saya' : 'Login petugas', isStaff() ? 'Sirkulasi' : isMember() ? 'Pinjaman Saya' : 'Login'),
    homeCard('◉', 'Pinjam Mandiri', 'Login anggota, klik Pinjam Buku, lalu ambil buku di perpustakaan dengan menyebutkan nama dan email.', isMember() ? 'Pinjaman Saya' : isStaff() ? 'Buka sirkulasi' : 'Login anggota', isMember() ? 'Pinjaman Saya' : isStaff() ? 'Sirkulasi' : 'Login'),
    has('bebasPinjam')
      ? homeCard('✓', 'Bebas Pinjam', 'Keterangan bebas pinjam diterbitkan setelah kewajiban anggota selesai.', isStaff() ? 'Buka anggota' : isMember() ? 'Pinjaman Saya' : 'Login petugas', isStaff() ? 'Anggota' : isMember() ? 'Pinjaman Saya' : 'Login')
      : homeCard('▤', 'Informasi Layanan', `Kebijakan aktif: ${product.loanDays} hari, maksimal ${product.maxTitles} judul.`, 'Lihat koleksi', 'Katalog'),
  ];
  return [
    el('section', { className: 'quick-access', 'aria-label': 'Akses cepat layanan' }, quickCards),
    el('section', { className: 'home-section' }, [
      homeSectionHead('Layanan Utama', 'Layanan perpustakaan yang modern, cepat, dan mudah diakses.', 'Fitur yang tampil mengikuti konfigurasi produk aktif, sehingga satu basis kode dapat menghasilkan layanan berbeda.', button('Lihat katalog', 'btn-amber', () => go('Katalog'))),
      el('div', { className: 'home-grid home-grid-3' }, [
        homeCard('⇄', 'Sirkulasi Koleksi', 'Layanan peminjaman, pengembalian, dan perpanjangan koleksi untuk kebutuhan belajar.', isStaff() ? 'Buka sirkulasi' : isMember() ? 'Pinjaman Saya' : 'Login', isStaff() ? 'Sirkulasi' : isMember() ? 'Pinjaman Saya' : 'Login'),
        homeCard('⌕', 'Katalog & Pencarian', 'Temukan referensi melalui pencarian judul/pengarang, filter kategori, dan status ketersediaan.', 'Cari koleksi', 'Katalog'),
        thirdService,
      ]),
    ]),
    el('section', { className: 'home-section about-section' }, [
      el('div', { className: 'about-visual' }, [
        el('div', { className: 'about-books', 'aria-hidden': 'true' }, Array.from({ length: 12 }, () => el('span'))),
        el('div', { className: 'about-overlay' }, [
          el('strong', { text: 'Ruang literasi untuk belajar dan kolaborasi.' }),
          el('span', { text: product.name }),
        ]),
      ]),
      el('div', { className: 'about-copy' }, [
        el('p', { className: 'section-label', text: 'Tentang Perpustakaan' }),
        el('h2', { text: `Mendukung ekosistem akademik melalui ${product.name}.` }),
        el('p', { text: 'SiPustaka adalah lini produk perangkat lunak sirkulasi perpustakaan. Katalog, keanggotaan, peminjaman, dan pengembalian menjadi fitur inti, sedangkan layanan lain aktif sesuai kebutuhan tiap produk.' }),
        el('ul', { className: 'check-list' }, [
          el('li', { text: 'Informasi koleksi dan kebijakan layanan mudah ditemukan.' }),
          el('li', { text: 'Petugas mencatat transaksi agar stok dan data anggota tetap akurat.' }),
          el('li', { text: 'Fitur variabel membedakan Kampus dan Umum tanpa menggandakan basis kode.' }),
        ]),
      ]),
    ]),
    el('section', { className: 'home-section collection-section' }, [
      homeSectionHead('Koleksi', 'Akses koleksi dan sumber informasi akademik.', 'Jelajahi koleksi unggulan atau buka katalog lengkap untuk mencari judul tertentu.', button('Katalog lengkap', 'btn-soft', () => go('Katalog'))),
      ...featured.slice(1),
    ]),
    el('section', { className: 'service-info' }, [
      el('div', {}, [
        el('p', { className: 'section-label light', text: 'Informasi Layanan' }),
        el('h2', { text: `Jam layanan ${product.name}` }),
        el('p', { text: 'Kunjungi layanan sirkulasi pada jam operasional. Peminjaman dicatat petugas berdasarkan nama dan email anggota.' }),
      ]),
      el('div', { className: 'service-schedule' }, [
        el('div', {}, [el('span', { text: 'Senin–Jumat' }), el('strong', { text: '08.00–16.00 WIB' })]),
        el('div', {}, [el('span', { text: 'Sabtu–Minggu & tanggal merah' }), el('strong', { text: 'Tutup' })]),
        el('div', {}, [el('span', { text: 'Kebijakan pinjam aktif' }), el('strong', { text: `${product.loanDays} hari · maks ${product.maxTitles} judul` })]),
      ]),
    ]),
    el('section', { className: 'home-section' }, [
      homeSectionHead('Pengumuman', 'Informasi dan panduan perpustakaan.', 'Panduan singkat agar anggota memahami cara memakai layanan pada produk aktif.', button('Lihat katalog', 'btn-amber', () => go('Katalog'))),
      el('div', { className: 'home-grid home-grid-3' }, [
        el('article', { className: 'news-card' }, [el('div', { className: 'news-visual news-a', text: 'SIRKULASI' }), el('p', { className: 'news-category', text: 'Panduan Anggota' }), el('h3', { text: 'Cara meminjam buku di perpustakaan' }), el('p', { text: 'Sebutkan nama dan emailmu kepada petugas. Petugas memilih anggota dan buku, lalu sistem memeriksa stok serta batas pinjaman.' })]),
        el('article', { className: 'news-card' }, [el('div', { className: 'news-visual news-b', text: 'PINJAM MANDIRI' }), el('p', { className: 'news-category', text: 'Akses Layanan' }), el('h3', { text: 'Anggota dapat mengajukan peminjaman sendiri' }), el('p', { text: 'Login memakai email sesuai produk, klik Pinjam Buku di katalog, lalu ambil buku di perpustakaan sebelum pengajuan kedaluwarsa.' })]),
        el('article', { className: 'news-card' }, [el('div', { className: 'news-visual news-c', text: 'SPL' }), el('p', { className: 'news-category', text: 'Tentang SiPustaka' }), el('h3', { text: 'Dua produk dari satu basis kode' }), el('p', { text: 'Kampus dan Umum dibedakan oleh konfigurasi fitur dan kebijakan pinjam, bukan aplikasi yang ditulis ulang.' })]),
      ]),
    ]),
    el('section', { className: 'home-cta' }, [
      el('h2', { text: 'Temukan referensi terbaik untuk kebutuhan akademik Anda.' }),
      el('p', { text: 'Akses katalog, layanan sirkulasi, dan informasi produk aktif melalui satu website perpustakaan.' }),
      el('div', { className: 'hero-actions center' }, [
        button('Katalog Online', 'btn-amber', () => go('Katalog')),
        button('Pinjam Mandiri', 'btn-ghost-light', () => go(role ? (isMember() ? 'Pinjaman Saya' : 'Sirkulasi') : 'Login')),
      ]),
    ]),
  ];
}


async function circulationView() {
  const [members, bookPage, loans, borrowRequests, reservations] = await Promise.all([api('members'), api('books?page=1&pageSize=100&sort=judul'), api('loans'), api('borrow-requests'), has('reservasi') ? api('reservations') : Promise.resolve([])]);
  const books = bookPage.items;
  const memberOptions = members.map((m) => [m.id, `${m.name} · ${m.email || '-'}${m.clearedAt ? ' (bebas pinjam)' : ''}`]);
  const bookOptions = books.map((b) => [
    b.id,
    `${b.title} (${b.type !== 'buku' ? `baca di tempat: ${b.type}` : `${b.available} tersedia`})`,
    b.type !== 'buku' || b.available < 1,
  ]);
  return [
    sectionHead('Sirkulasi', 'Catat peminjaman, pengembalian, perpanjangan, serta kondisi buku hilang atau rusak.'),
    el('div', { className: 'panel' }, [
      el('h3', { text: 'Peminjaman baru' }),
      form([
        field('Anggota', select('memberId', memberOptions)),
        field('Buku', select('bookId', bookOptions, selectedBookId)),
      ], 'Catat peminjaman', (values) => act('loans', values, (loan) => `Peminjaman berhasil. Jatuh tempo ${loan.dueAt}.`)),
    ]),
    el('div', { style: 'height:18px' }),
    sectionHead('Pengajuan pinjam mandiri', `${borrowRequests.length} pengajuan menunggu anggota mengambil buku.`),
    table(['Anggota', 'Judul', 'Diajukan', 'Ambil sebelum', 'Status', 'Aksi'], borrowRequests.map((request) => [
      request.memberName,
      request.title,
      request.requestedAt,
      request.expiresAt,
      badge('Menunggu diambil', 'warn'),
      el('div', { className: 'actions' }, [
        button('Serahkan buku', 'btn-primary btn-small', () => act(`borrow-requests/${request.id}/fulfill`, {},
          (result) => `Buku diserahkan. Jatuh tempo ${result.loan.dueAt}.`)),
        button('Batalkan', 'btn-danger btn-small', () => act(`borrow-requests/${request.id}/cancel`, {}, 'Pengajuan dibatalkan.')),
      ]),
    ])),
    el('div', { style: 'height:18px' }),
    has('reservasi') && el('div', { style: 'height:18px' }),
    has('reservasi') && sectionHead('Reservasi', `${reservations.filter((r) => r.status === 'active').length} antrean reservasi aktif.`),
    has('reservasi') && table(['Anggota', 'Judul', 'Tanggal reservasi', 'Berlaku sampai', 'Status', 'Aksi'], reservations.map((r) => [r.memberName, r.title, r.createdAt, r.expiresAt, r.status === 'active' ? badge('Aktif', 'warn') : r.status === 'cancelled' ? badge('Dibatalkan', 'info') : badge('Kedaluwarsa', 'bad'), r.status === 'active' ? button('Serahkan buku', 'btn-primary btn-small', () => act(`reservations/${r.id}/fulfill`, {}, (result) => `Buku diserahkan. Jatuh tempo ${result.loan.dueAt}.`)) : '-'])),
    el('div', { style: 'height:18px' }),
    el('div', { className: 'panel' }, [
      el('h3', { text: 'Ganti kata sandi petugas' }),
      el('p', { text: 'Buat kata sandi sendiri yang mudah kamu ingat, minimal 8 karakter.' }),
      form([
        field('Kata sandi saat ini', input('currentPassword', 'Kata sandi saat ini', 'password')),
        field('Kata sandi baru', input('newPassword', 'Minimal 8 karakter', 'text')),
        field('Ulangi kata sandi baru', input('confirmPassword', 'Ulangi kata sandi baru', 'text')),
      ], 'Simpan kata sandi baru', (values) => act('me/password', values, 'Kata sandi berhasil diganti.')),
    ]),
    el('div', { style: 'height:18px' }),
    sectionHead('Pinjaman aktif', `${loans.length} pinjaman sedang berjalan.`),
    table(['Anggota', 'Judul', 'Pinjam', 'Jatuh tempo', 'Status', 'Aksi'], loans.map((loan) => [
      `${loan.memberName}`,
      loan.title,
      loan.borrowedAt,
      loan.dueAt,
      isOverdue(loan) ? badge('Terlambat', 'bad') : badge('Aktif', 'ok'),
      el('div', { className: 'actions' }, [
        button('Kembalikan', 'btn-primary btn-small', () => act(`loans/${loan.id}/return`, {}, 'Pengembalian berhasil dicatat.')),
        has('perpanjangan') && button('Perpanjang', 'btn-soft btn-small', () => act(`loans/${loan.id}/renew`, {}, 'Pinjaman berhasil diperpanjang.')),
        has('gantiBuku') && button('Catat hilang/rusak', 'btn-danger btn-small', () => openConditionDialog(loan)),
      ]),
    ])),
  ];
}

function openCredentialDialog(member, account) {
  document.querySelector('.credential-dialog')?.remove();
  const password = account.initialPassword || '';
  const dialog = el('dialog', { className: 'condition-dialog credential-dialog', 'aria-labelledby': 'credential-title' });
  const copyText = [
    `Nama: ${member.name}`,
    `Email login: ${account.email || member.email || '-'}`,
    password ? `Kata sandi awal SiPustaka: ${password}` : 'Kata sandi: sesuai yang diisi petugas',
  ].join('\n');
  const content = el('div', { className: 'condition-form' }, [
    el('div', { className: 'condition-head' }, [
      el('div', {}, [
        el('h2', { id: 'credential-title', text: 'Akun anggota siap' }),
        el('p', { text: 'Berikan data ini kepada anggota. Kata sandi awal hanya ditampilkan pada dialog ini.' }),
      ]),
      button('Tutup', 'btn-soft btn-small', () => dialog.close()),
    ]),
    el('div', { className: 'credential-box' }, [
      el('div', {}, [el('span', { text: 'Nama' }), el('strong', { text: member.name })]),
      el('div', {}, [el('span', { text: 'Email login' }), el('strong', { text: account.email || member.email || '-' })]),
      el('div', {}, [el('span', { text: 'Kata sandi awal' }), el('strong', { text: password || 'Sesuai isian petugas' })]),
    ]),
    el('div', { className: 'condition-actions' }, [
      button('Salin data akun', 'btn-soft', async () => {
        try { await navigator.clipboard.writeText(copyText); toast('Data akun berhasil disalin.'); }
        catch { toast('Browser tidak mengizinkan penyalinan otomatis.', 'error'); }
      }),
      button('Selesai', 'btn-primary', () => dialog.close()),
    ]),
  ]);
  dialog.append(content);
  dialog.addEventListener('close', () => dialog.remove());
  document.body.append(dialog);
  dialog.showModal();
}

function openEmailDialog(member) {
  document.querySelector('.email-dialog')?.remove();
  const dialog = el('dialog', { className: 'condition-dialog email-dialog', 'aria-labelledby': 'email-title' });
  const emailInput = input('email', product.memberEmailDomain ? `nama@${product.memberEmailDomain}` : 'nama@gmail.com', 'email');
  emailInput.value = member.email || '';
  const formNode = el('form', { className: 'condition-form' }, [
    el('div', { className: 'condition-head' }, [
      el('div', {}, [
        el('h2', { id: 'email-title', text: 'Atur email login' }),
        el('p', { text: `${member.name} · ${member.email || '-'}` }),
      ]),
      button('Tutup', 'btn-soft btn-small', () => dialog.close()),
    ]),
    field(product.memberEmailDomain ? 'Email kampus' : 'Email', emailInput),
    el('div', { className: 'condition-actions' }, [
      button('Batal', 'btn-soft', () => dialog.close()),
      el('button', { type: 'submit', className: 'btn btn-primary' }, 'Simpan email'),
    ]),
  ]);
  formNode.addEventListener('submit', async (event) => {
    event.preventDefault();
    const result = await act(`members/${member.id}/email`, { email: emailInput.value.trim() }, 'Email login anggota berhasil disimpan.');
    if (result) dialog.close();
  });
  dialog.append(formNode);
  dialog.addEventListener('close', () => dialog.remove());
  document.body.append(dialog);
  dialog.showModal();
  emailInput.focus();
}

function openResetPasswordDialog(member) {
  document.querySelector('.reset-password-dialog')?.remove();
  const dialog = el('dialog', { className: 'condition-dialog reset-password-dialog', 'aria-labelledby': 'reset-password-title' });
  const passwordInput = input('password', 'Contoh: buku2026', 'text', false);
  const formNode = el('form', { className: 'condition-form' }, [
    el('div', { className: 'condition-head' }, [
      el('div', {}, [
        el('h2', { id: 'reset-password-title', text: 'Atur kata sandi anggota' }),
        el('p', { text: `${member.name} · ${member.email || '-'}` }),
      ]),
      button('Tutup', 'btn-soft btn-small', () => dialog.close()),
    ]),
    field('Kata sandi baru buatan sendiri (minimal 8 karakter)', passwordInput),
    el('div', { className: 'notice notice-info', text: 'Isi kata sandi yang mudah diingat anggota. Kosongkan hanya bila ingin dibuatkan kata sandi acak oleh sistem.' }),
    el('div', { className: 'condition-actions' }, [
      button('Batal', 'btn-soft', () => dialog.close()),
      el('button', { type: 'submit', className: 'btn btn-primary' }, 'Simpan kata sandi'),
    ]),
  ]);
  formNode.addEventListener('submit', async (event) => {
    event.preventDefault();
    const password = passwordInput.value.trim();
    if (password && password.length < 8) { toast('Kata sandi minimal 8 karakter.', 'error'); return; }
    const result = await act(`members/${member.id}/account`, { password }, 'Kata sandi anggota berhasil diatur.');
    if (result) {
      dialog.close();
      openCredentialDialog(result.member, {
        ...result.account,
        initialPassword: result.account.initialPassword || password,
      });
    }
  });
  dialog.append(formNode);
  dialog.addEventListener('close', () => dialog.remove());
  document.body.append(dialog);
  dialog.showModal();
  passwordInput.focus();
}

async function membersView() {
  const members = await api('members');
  const status = (m) => m.clearedAt
    ? badge(`Bebas pinjam ${m.clearedAt}`, 'info')
    : m.suspendedUntil && m.suspendedUntil >= today() ? badge(`Skors s.d. ${m.suspendedUntil}`, 'warn') : badge('Aktif', 'ok');
  return [
    sectionHead('Anggota', 'Daftarkan anggota, atur akun login, terbitkan bebas pinjam, atau hapus anggota yang sudah tidak memiliki kewajiban aktif.'),
    table(['Nama', product.memberEmailDomain ? 'Email kampus' : 'Email', 'Status', 'Aksi'], members.map((m) => [
      m.name, el('span', {}, [m.email || '-', ' ', m.emailVerified ? badge('Email terverifikasi', 'ok') : badge('Belum verifikasi', 'warn')]), status(m),
      el('div', { className: 'actions' }, [
        button('Atur email', 'btn-soft btn-small', () => openEmailDialog(m)),
        !m.emailVerified && button('Tandai terverifikasi', 'btn-soft btn-small', () => {
          if (window.confirm(`Tandai email ${m.name} (${m.email || '-'}) sebagai terverifikasi? Gunakan bila tautan verifikasi tidak terkirim dan identitas anggota sudah dipastikan petugas.`)) {
            act(`members/${m.id}/verify-email`, {}, `Email ${m.name} ditandai terverifikasi.`);
          }
        }),
        button('Atur kata sandi', 'btn-soft btn-small', () => openResetPasswordDialog(m)),
        has('bebasPinjam') && !m.clearedAt && button('Bebas pinjam', 'btn-amber btn-small', () =>
          act(`members/${m.id}/clearance`, {}, `Bebas pinjam untuk ${m.name} diterbitkan.`)),
        button('Hapus anggota', 'btn-danger btn-small', () => {
          if (window.confirm(`Hapus anggota ${m.name} (${m.email || '-'})? Akun loginnya akan dihapus. Anggota dengan pinjaman aktif, pengajuan, reservasi, atau denda belum lunas tidak dapat dihapus.`)) {
            act(`members/${m.id}/delete`, {}, `Anggota ${m.name} berhasil dihapus.`);
          }
        }),
      ]),
    ])),
    el('div', { className: 'panel', style: 'margin-top:18px' }, [
      el('h3', { text: 'Daftarkan anggota baru' }),
      el('p', { text: product.memberEmailDomain ? `Anggota login memakai email kampus @${product.memberEmailDomain} dan kata sandi SiPustaka. Kosongkan kata sandi awal bila ingin dibuatkan otomatis.` : 'Anggota login memakai email pribadi, misalnya Gmail atau Yahoo, dan kata sandi SiPustaka. Kosongkan kata sandi awal bila ingin dibuatkan otomatis.' }),
      form([
        field('Nama', input('name', 'Nama anggota')),
        field(product.memberEmailDomain ? 'Email kampus' : 'Email', input('email', product.memberEmailDomain ? `nama@${product.memberEmailDomain}` : 'nama@gmail.com', 'email', true)),
        field('Kata sandi awal (opsional)', input('password', 'Buat sendiri, minimal 8 karakter', 'text', false)),
      ], 'Daftarkan anggota', async (values) => {
        const result = await act('members', values, 'Anggota dan akun login berhasil dibuat.');
        if (result?.emailVerification?.previewUrl) toast(`Mode lokal: tautan verifikasi ${result.emailVerification.previewUrl}`);
        if (result?.account) openCredentialDialog(result, result.account);
      }),
    ]),
  ];
}

async function finesView() {
  const fines = await api('fines');
  const total = fines.reduce((sum, fine) => sum + fine.amount, 0);
  return [
    sectionHead('Denda', 'Denda keterlambatan dan penggantian buku yang belum lunas.'),
    el('div', { className: 'stat-grid' }, [
      statCard(fines.length, 'Denda belum lunas'),
      statCard(rupiah(total), 'Total tagihan'),
    ]),
    table(['Anggota', 'Judul', 'Jenis', 'Kondisi', 'Keterangan', 'Perhitungan', 'Jumlah', 'Aksi'], fines.map((fine) => [
      fine.memberName, fine.title, fine.kind, CONDITION_LABELS[fine.condition] || '-', fine.note || '-', fineCalculation(fine), rupiah(fine.amount),
      button('Tandai lunas', 'btn-primary btn-small', () => act(`fines/${fine.id}/pay`, {}, 'Denda berhasil ditandai lunas.')),
    ])),
  ];
}

async function billingView() {
  const rows = await api('billing');
  return [
    sectionHead('Penagihan', 'Pinjaman terlambat beserta perkiraan denda.'),
    table(['Anggota', 'Judul', 'Jatuh tempo', 'Terlambat', 'Perkiraan denda'], rows.map((row) => [
      row.memberName, row.title, row.dueAt, `${row.lateDays} hari`, rupiah(row.estimatedFine),
    ])),
  ];
}

function statCard(value, label) {
  return el('div', { className: 'stat-card' }, [el('span', { text: value }), el('small', { text: label })]);
}

async function statsView() {
  const stats = await api('stats');
  return [
    sectionHead('Statistik', 'Ringkasan transaksi dan judul terpopuler pada produk aktif.'),
    el('div', { className: 'stat-grid' }, [
      statCard(stats.totalLoans, 'Total peminjaman'),
      statCard(stats.activeLoans, 'Pinjaman aktif'),
      statCard(stats.pendingBorrowRequests || 0, 'Pengajuan menunggu diambil'),
      statCard(stats.overdueLoans, 'Pinjaman terlambat'),
      statCard(stats.borrowers, 'Anggota pernah meminjam'),
    ]),
    el('div', { className: 'panel' }, [
      el('h3', { text: 'Judul terpopuler' }),
      table(['Judul', 'Jumlah pinjam'], stats.topBooks.map((book) => [book.title, book.loans])),
    ]),
  ];
}

async function myLoansView() {
  const me = await api('me');
  return [
    sectionHead(`Halo, ${me.member.name}`, `${me.member.email || ''}. Di sini kamu dapat melihat pengajuan, pinjaman${has('dendaKeterlambatan') || has('gantiBuku') ? ', denda' : ''}${has('reservasi') ? ', dan reservasi' : ''}.`),
    me.member.clearedAt ? el('div', { className: 'notice notice-info', text: `Kamu sudah bebas pinjam sejak ${me.member.clearedAt}. Peminjaman baru tidak dapat dilakukan.` }) : null,
    me.member.suspendedUntil && me.member.suspendedUntil >= today()
      ? el('div', { className: 'notice notice-warn', text: `Akunmu diskors sampai ${me.member.suspendedUntil}.` }) : null,
    !me.member.emailVerified && el('div', { className: 'notice notice-warn' }, [
      el('span', { text: 'Emailmu belum terverifikasi. Kamu tetap bisa login, tetapi pinjam mandiri dan reservasi menunggu verifikasi. ' }),
      el('span', { text: 'Hubungi petugas perpustakaan di +62 822-9553-3585 untuk verifikasi email.' }),
    ]),
    el('h3', { text: 'Pengajuan pinjam mandiri' }),
    table(['Judul', 'Diajukan', 'Ambil sebelum', 'Status', 'Aksi'], (me.borrowRequests || []).map((request) => [
      request.title, request.requestedAt, request.expiresAt,
      badge('Menunggu diambil', 'warn'),
      button('Batalkan pengajuan', 'btn-danger btn-small', () => act(`borrow-requests/${request.id}/cancel`, {}, 'Pengajuan dibatalkan.')),
    ])),
    el('div', { className: 'notice notice-info', text: 'Sebutkan nama dan emailmu kepada petugas saat mengambil buku. Masa pinjam mulai berjalan setelah buku diserahkan.' }),
    el('h3', { text: 'Pinjaman aktif' }),
    table(['Judul', 'Pinjam', 'Jatuh tempo', 'Perpanjangan', 'Status', 'Aksi'], me.loans.map((loan) => [
      loan.title, loan.borrowedAt, loan.dueAt, `${loan.renewals}/2`,
      isOverdue(loan) ? badge('Terlambat', 'bad') : badge('Aktif', 'ok'),
      has('perpanjangan') && button('Perpanjang', 'btn-soft btn-small', () => act(`loans/${loan.id}/renew`, {}, 'Pinjaman berhasil diperpanjang.')),
    ])),
    (has('dendaKeterlambatan') || has('gantiBuku')) && el('h3', { text: 'Denda belum lunas' }),
    (has('dendaKeterlambatan') || has('gantiBuku')) && table(['Judul', 'Jenis', 'Kondisi', 'Keterangan', 'Perhitungan', 'Jumlah'], me.fines.map((fine) => [
      fine.title, fine.kind, CONDITION_LABELS[fine.condition] || '-', fine.note || '-', fineCalculation(fine), rupiah(fine.amount),
    ])),
    el('div', { className: 'panel' }, [
      el('h3', { text: 'Ganti kata sandi SiPustaka' }),
      el('p', { text: 'Buat kata sandi sendiri yang mudah kamu ingat, minimal 8 karakter.' }),
      form([
        field('Kata sandi saat ini', input('currentPassword', 'Kata sandi saat ini', 'password')),
        field('Kata sandi baru', input('newPassword', 'Minimal 8 karakter', 'text')),
        field('Ulangi kata sandi baru', input('confirmPassword', 'Ulangi kata sandi baru', 'text')),
      ], 'Simpan kata sandi baru', (values) => act('me/password', values, 'Kata sandi berhasil diganti.')),
    ]),
    has('reservasi') && el('h3', { text: 'Reservasi' }),
    has('reservasi') && table(['Judul', 'Tanggal reservasi', 'Berlaku sampai', 'Status', 'Aksi'], me.reservations.map((r) => [
      r.title, r.createdAt, r.expiresAt || '-',
      r.status === 'active' ? badge('Aktif', 'ok') : r.status === 'cancelled' ? badge('Dibatalkan', 'info') : badge('Kedaluwarsa', 'warn'),
      r.status === 'active'
        ? button('Batalkan reservasi', 'btn-danger btn-small', () => act(`reservations/${r.id}/cancel`, {}, 'Reservasi dibatalkan.'))
        : '-',
    ])),
  ].filter(Boolean);
}

function loginView() {
  const node = el('div', { className: 'login-wrap panel' }, [
    el('h2', { text: 'Login SiPustaka' }),
    el('p', { text: product.memberEmailDomain ? `Anggota masuk memakai email kampus @${product.memberEmailDomain} dan kata sandi SiPustaka. Petugas memakai nama pengguna petugas.` : 'Anggota masuk memakai email pribadi, misalnya Gmail atau Yahoo, dan kata sandi SiPustaka. Petugas memakai nama pengguna petugas.' }),
    form([
      field(product.memberEmailDomain ? 'Email kampus / nama pengguna petugas' : 'Email / nama pengguna petugas', input('email', product.memberEmailDomain ? `nama@${product.memberEmailDomain}` : 'nama@gmail.com', 'text')),
      field('Kata sandi SiPustaka', input('password', 'Kata sandi SiPustaka', 'password')),
    ], 'Login', async (values) => {
      try {
        const result = await api('login', values);
        staffRole = result.user?.staffRole || null;
        userName = result.user?.name || null;
        if (staffRole) sessionStorage.setItem('sipustaka-staff-role', staffRole);
        if (userName) sessionStorage.setItem('sipustaka-user-name', userName);
        token = result.token; role = result.role;
        sessionStorage.setItem('sipustaka-token', token);
        sessionStorage.setItem('sipustaka-role', role);
        toast(`Login berhasil sebagai ${role}.`);
        go(role === 'anggota' ? 'Pinjaman Saya' : 'Sirkulasi');
      } catch (error) { toast(error.message, 'error'); }
    }),
    el('div', { className: 'notice notice-info', style: 'margin-top:18px', text: 'Lupa kata sandi atau email belum terverifikasi? Hubungi petugas perpustakaan di +62 822-9553-3585 untuk reset kata sandi dan verifikasi email. Setelah login, kata sandi dapat diganti sendiri di Pinjaman Saya.' }),
    product.showDemoCredentials && el('div', { className: 'notice notice-info', style: 'margin-top:16px', text: 'Akun demo lokal: anggota andi@student.sttcipasung.ac.id / anggota123 dan petugas (admin) / petugas123. Kata sandi ini hanya untuk demo lokal.' }),
  ]);
  return [node];
}

async function staffView() {
  const staff = await api('staff');
  return [
    sectionHead('Akun Petugas', 'Hanya admin yang mengelola akun petugas pribadi. Petugas biasa tetap dapat menjalankan sirkulasi.'),
    table(['Nama', 'Email / username', 'Peran', 'Status', 'Aksi'], staff.map((person) => [
      person.name || '-', person.email || person.username,
      person.staffRole === 'admin' ? badge('Admin', 'info') : badge('Petugas', 'ok'),
      person.active ? badge('Aktif', 'ok') : badge('Nonaktif', 'bad'),
      el('div', { className: 'actions' }, [
        button(person.active ? 'Nonaktifkan' : 'Aktifkan', 'btn-soft btn-small', () =>
          act('staff/action', { username: person.username, action: 'toggle-active' }, 'Status petugas diperbarui.')),
        button(person.staffRole === 'admin' ? 'Jadikan petugas' : 'Jadikan admin', 'btn-soft btn-small', () =>
          act('staff/action', { username: person.username, action: 'set-role', staffRole: person.staffRole === 'admin' ? 'petugas' : 'admin' }, 'Peran petugas diperbarui.')),
        button('Reset kata sandi', 'btn-amber btn-small', async () => {
          const password = window.prompt(`Kata sandi baru untuk ${person.name || person.username} (minimal 8 karakter)`);
          if (password) await act('staff/action', { username: person.username, action: 'reset-password', password }, 'Kata sandi petugas direset.');
        }),
      ]),
    ])),
    el('div', { className: 'panel', style: 'margin-top:18px' }, [
      el('h3', { text: 'Tambah petugas' }),
      form([
        field('Nama', input('name', 'Nama petugas')),
        field('Email pribadi', input('email', 'nama@gmail.com', 'email')),
        field('Peran', select('staffRole', [['petugas', 'Petugas'], ['admin', 'Admin']])),
        field('Kata sandi awal', input('password', 'Minimal 8 karakter', 'text')),
      ], 'Tambah petugas', async (values) => {
        const result = await act('staff', values, 'Akun petugas berhasil dibuat.');
        if (result?.emailVerification?.previewUrl) toast(`Mode lokal: tautan verifikasi ${result.emailVerification.previewUrl}`);
      }),
    ]),
  ];
}

let auditPage = 1;
async function auditView() {
  const result = await api(`audit?page=${auditPage}&pageSize=25`);
  return [
    sectionHead('Audit Log', 'Catatan siapa melakukan apa. Kata sandi dan token tidak pernah dicatat.'),
    table(['Waktu', 'Aktor', 'Peran', 'Aksi', 'Entitas', 'Detail'], result.items.map((row) => [
      new Date(row.createdAt).toLocaleString('id-ID'), row.actor, row.role, row.action,
      `${row.entity || '-'} ${row.entityId || ''}`, row.detail || '-',
    ])),
    el('nav', { className: 'pagination', 'aria-label': 'Halaman audit log' }, [
      button('‹ Sebelumnya', 'btn-soft btn-small', async () => { auditPage = Math.max(1, auditPage - 1); await render(false); }, auditPage <= 1),
      el('span', { text: `Halaman ${result.page}/${result.totalPages} · ${result.total} catatan` }),
      button('Berikutnya ›', 'btn-soft btn-small', async () => { auditPage = Math.min(result.totalPages, auditPage + 1); await render(false); }, auditPage >= result.totalPages),
    ]),
  ];
}

async function backupView() {
  const backups = await api('backups');
  return [
    sectionHead('Backup Database', 'Backup otomatis dibuat saat server mulai bila backup terakhir lebih dari 24 jam, lalu berkala tiap 24 jam. Retensi 7 backup per produk.'),
    button('Buat backup sekarang', 'btn-primary', () => act('backups', {}, 'Backup database berhasil dibuat.')),
    el('div', { style: 'height:18px' }),
    table(['File', 'Ukuran', 'Dibuat'], backups.map((backup) => [
      backup.file, `${Math.ceil(backup.size / 1024)} KB`, new Date(backup.createdAt).toLocaleString('id-ID'),
    ])),
  ];
}

const views = {
  Beranda: homeView,
  Katalog: () => catalogView(false),
  Sirkulasi: circulationView,
  Anggota: membersView,
  Denda: finesView,
  Penagihan: billingView,
  Statistik: statsView,
  'Pinjaman Saya': myLoansView,
  Petugas: staffView,
  'Audit Log': auditView,
  Backup: backupView,
  Login: async () => loginView(),
};

function availableViews() {
  const list = ['Beranda', 'Katalog'];
  if (isStaff()) {
    list.push('Sirkulasi', 'Anggota');
    if (has('dendaKeterlambatan') || has('gantiBuku')) list.push('Denda');
    if (has('penagihan')) list.push('Penagihan');
    if (has('statistik')) list.push('Statistik');
    if (isAdmin()) list.push('Petugas', 'Backup');
    list.push('Audit Log');
  }
  if (isMember() && (has('pinjamMandiri') || has('portalAnggota'))) list.push('Pinjaman Saya');
  if (!role) list.push('Login');
  return list;
}

function renderNav() {
  $('nav').replaceChildren(...availableViews().map((name) => {
    const node = button(name, name === currentView ? 'active' : '', () => go(name));
    return node;
  }));
  $('session').replaceChildren(role
    ? button(`Keluar (${userName || role})`, 'btn-soft btn-small', async () => {
        try { await api('logout', {}); } catch { /* sesi lokal tetap dibersihkan */ }
        clearSession();
        go('Beranda');
      })
    : button('Login', 'btn-primary btn-small', () => go('Login')));
}

async function render(scroll = true) {
  if (!availableViews().includes(currentView)) currentView = 'Beranda';
  renderNav();
  $('hero').style.display = currentView === 'Beranda' ? '' : 'none';
  $('view').replaceChildren(el('div', { className: 'skeleton' }));
  try {
    const parts = await views[currentView]();
    $('view').replaceChildren(...[].concat(parts).flat().filter(Boolean));
  } catch (error) {
    $('view').replaceChildren(el('div', { className: 'empty', text: error.message }));
    toast(error.message, 'error');
  }
  if (scroll) window.scrollTo({ top: 0, behavior: 'smooth' });
}

function go(view) {
  currentView = view;
  render();
}

async function refreshHeroStats() {
  const result = await api('books?page=1&pageSize=1');
  $('stat-titles').textContent = result.summary.totalTitles;
  $('stat-available').textContent = result.summary.availableCopies;
  $('stat-categories').textContent = result.summary.categories;
}

async function init() {
  product = await api('product');
  document.title = product.name;
  $('brand-name').textContent = product.name;
  $('utility-product').textContent = `${product.name} · ${product.loanDays} hari · maks ${product.maxTitles} judul`;
  $('hero-eyebrow').textContent = product.name;
  $('hero-text').textContent = has('reservasi')
    ? 'Pusat layanan katalog, pinjam mandiri, sirkulasi, dan reservasi untuk mendukung pembelajaran serta budaya baca.'
    : 'Pusat layanan katalog dan sirkulasi perpustakaan. Anggota dapat mengajukan peminjaman sendiri lalu mengambil buku di perpustakaan.';
  $('hero-third-access').textContent = 'PINJAM MANDIRI';
  $('hero-third-access-label').textContent = 'Akun Anggota';
  $('footer-brand-name').textContent = product.name;
  $('footer-services').replaceChildren(...product.features.slice(0, 8).map((feature) => el('span', { text: FEATURE_LABELS[feature] || feature })));
  $('footer-product').textContent = `${product.name} · ${product.features.length} fitur aktif`;
  $('policy-chips').replaceChildren(...[
    el('span', { className: 'chip', text: `Pinjam ${product.loanDays} hari` }),
    el('span', { className: 'chip', text: `Maksimal ${product.maxTitles} judul` }),
    has('perpanjangan') && el('span', { className: 'chip', text: `Perpanjangan maks ${product.maxRenewals} kali` }),
    has('dendaKeterlambatan') && el('span', { className: 'chip', text: `Denda ${rupiah(product.finePerDay)}/hari` }),
  ].filter(Boolean));
  $('feature-cloud').replaceChildren(...product.features.map((feature) =>
    el('span', { text: FEATURE_LABELS[feature] || feature })));
  $('brand').addEventListener('click', () => go('Beranda'));
  $('hero-catalog').addEventListener('click', () => go('Katalog'));
  $('hero-search').addEventListener('submit', (event) => {
    event.preventDefault();
    catalogState.q = $('hero-search-input').value.trim();
    catalogState.category = 'Semua'; catalogState.page = 1;
    go('Katalog');
  });
  document.querySelectorAll('[data-footer-view]').forEach((node) => {
    node.addEventListener('click', () => go(node.dataset.footerView === 'Login' && role ? (isMember() ? 'Pinjaman Saya' : 'Sirkulasi') : node.dataset.footerView));
  });
  $('hero-login').addEventListener('click', () => go(role ? (isMember() ? 'Pinjaman Saya' : 'Sirkulasi') : 'Login'));
  await refreshHeroStats();
  const params = new URLSearchParams(location.search);
  if (params.get('verifyToken')) {
    try {
      await api('email/verify', { token: params.get('verifyToken') });
      toast('Email berhasil diverifikasi. Kamu sekarang dapat pinjam mandiri dan reservasi.');
    } catch (error) { toast(error.message, 'error'); }
    history.replaceState({}, '', location.pathname);
    currentView = 'Login';
  }
  if (params.get('resetToken')) {
    const resetToken = params.get('resetToken');
    history.replaceState({}, '', location.pathname);
    currentView = 'Login';
    await render(false);
    const dialog = el('dialog', { className: 'condition-dialog', 'aria-labelledby': 'reset-title' });
    const formNode = el('form', { className: 'condition-form' }, [
      el('h2', { id: 'reset-title', text: 'Atur kata sandi baru' }),
      field('Kata sandi baru', input('newPassword', 'Minimal 8 karakter', 'password')),
      field('Ulangi kata sandi baru', input('confirmPassword', 'Ulangi kata sandi baru', 'password')),
      el('button', { type: 'submit', className: 'btn btn-primary' }, 'Simpan kata sandi baru'),
    ]);
    formNode.addEventListener('submit', async (event) => {
      event.preventDefault();
      const values = Object.fromEntries(new FormData(formNode));
      const result = await act('password/reset', { token: resetToken, ...values }, 'Kata sandi berhasil diatur. Silakan login.');
      if (result) dialog.close();
    });
    dialog.append(formNode);
    document.body.append(dialog);
    dialog.showModal();
    return;
  }
  await render(false);
}

init().catch((error) => {
  $('view').replaceChildren(el('div', { className: 'empty', text: `Gagal memuat SiPustaka: ${error.message}` }));
});
