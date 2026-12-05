# Mockup website KELAM

Mockup statis (HTML, CSS, JavaScript tanpa framework dan tanpa build step) untuk ditinjau client. Isinya 12 layar plus halaman panduan.

| Halaman | File |
| --- | --- |
| Panduan untuk client (halaman depan) | `index.html` |
| Toko desktop | `toko/beranda.html`, `toko/katalog.html`, `toko/produk.html`, `toko/checkout.html` |
| Toko mobile | `mobile/beranda.html`, `mobile/katalog-filter.html`, `mobile/produk.html`, `mobile/checkout.html` |
| Dashboard admin | `admin/ringkasan.html`, `admin/pesanan.html`, `admin/produk.html`, `admin/tambah-produk.html` |

## Melihat di komputer sendiri

Jalankan server lokal dari folder ini, karena beberapa browser membatasi halaman yang dibuka langsung sebagai file:

```bash
npx serve .
# atau
python3 -m http.server 8000
```

Lalu buka `http://localhost:3000` (serve) atau `http://localhost:8000` (Python).

## Deploy ke Vercel

### Cara A: lewat GitHub

1. Push folder ini ke repository GitHub. `vercel.json` harus ada di root repository.
2. Di dashboard Vercel, pilih **Add New → Project**, lalu import repository tersebut.
3. Framework Preset: **Other**. Build Command dan Output Directory dibiarkan kosong.
4. Klik **Deploy**. Setiap push berikutnya akan otomatis ter-deploy ulang.

### Cara B: lewat Vercel CLI

```bash
npm i -g vercel
vercel          # deploy pertama, ikuti pertanyaannya (pilih "Other" kalau ditanya framework)
vercel --prod   # jadikan production
```

### Link mana yang dikirim ke client

Kirim **domain production** (misalnya `nama-project.vercel.app`), jangan URL preview yang panjang. Jika Deployment Protection project memakai Standard Protection (pilihan yang disarankan Vercel), semua deployment kecuali domain production dilindungi, sehingga client yang membuka URL preview akan diminta login Vercel. Cek di Settings → Deployment Protection.

Jika mockup harus dikunci dengan kata sandi: Password Protection Vercel tidak tersedia di paket Hobby. Di paket Pro biayanya USD 20 per bulan per project (per Desember 2026, cek lagi di dokumentasi Deployment Protection Vercel).

`vercel.json` sudah mengaktifkan `cleanUrls`, sehingga `/toko/beranda.html` tampil sebagai `/toko/beranda`. File itu juga menambahkan header `noindex` supaya mockup tidak muncul di hasil Google. `robots.txt` juga menolak crawler.

## Cara kerja halaman

Setiap halaman layar berisi:

- `<template id="dc-template">`: markup layar. `{{ nama }}` diisi dari data, `<sc-for list as>` untuk perulangan, `<sc-if value>` untuk bagian yang tampil bersyarat.
- `class Component extends DCLogic`: data layar di `renderVals()` dan state interaksi (misalnya ukuran yang dipilih). `setState()` menggambar ulang layar.
- `assets/dc-runtime.js`: runtime kecil (sekitar 180 baris) yang mengisi template dan menangani `onClick`/`onChange`. Isian form tidak hilang saat layar digambar ulang.
- `assets/mockup.css` dan `assets/mockup-nav.js`: bar navigasi mockup di atas setiap layar dan bingkai HP untuk layar mobile. Keduanya bukan bagian dari desain toko.

Untuk mengubah teks, harga, atau produk contoh, edit `renderVals()` atau markup di dalam template halaman yang bersangkutan. Gambar pratinjau di halaman panduan ada di `assets/preview/`.

Link yang halamannya belum dibuat (`href="#"`) dan formulir akan memunculkan pesan kecil "belum termasuk dalam mockup", bukan memuat ulang halaman.
