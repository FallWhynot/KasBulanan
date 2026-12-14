<p align="center">
  <img src="./public/favicon.svg" alt="Ikon KasBulanan" width="84" height="84" />
</p>

<h1 align="center">KasBulanan</h1>

<p align="center">
  Aplikasi pencatat dan pemantau pengeluaran bulanan <strong>local-first</strong> yang cepat, ringan, dan berjalan <strong>100% offline</strong> di HP maupun desktop tanpa perlu akun atau backend.
</p>

<p align="center">
  <a href="https://fallwhynot.github.io/KasBulanan/">
    <img src="https://img.shields.io/badge/Buka_%26_Pasang_Aplikasi-KasBulanan_PWA-C8102E?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Buka dan Pasang KasBulanan" />
  </a>
</p>

<p align="center">
  <a href="https://github.com/FallWhynot/KasBulanan/actions/workflows/deploy.yml">
    <img src="https://github.com/FallWhynot/KasBulanan/actions/workflows/deploy.yml/badge.svg" alt="Status Deploy GitHub Pages" />
  </a>
  <img src="https://img.shields.io/badge/PWA-100%25_Offline-5B21B6" alt="PWA Offline" />
  <img src="https://img.shields.io/badge/React_18-TypeScript-0F172A?logo=react&logoColor=61DAFB" alt="React TypeScript" />
  <img src="https://img.shields.io/badge/Data-LocalStorage_v1-059669" alt="LocalStorage" />
</p>

---

## Unduh & Pasang di HP (Tanpa Play Store / App Store)

KasBulanan tersedia sebagai **Progressive Web App (PWA)** yang bisa langsung dipasang ke layar utama HP dan berjalan layar penuh tanpa koneksi internet.

**Tautan Aplikasi:** **[https://fallwhynot.github.io/KasBulanan/](https://fallwhynot.github.io/KasBulanan/)**

| Perangkat | Cara Pasang |
| :--- | :--- |
| **Android (Chrome / Edge)** | 1. Buka tautan di atas.<br>2. Ketuk ikon **Unduh** di pojok kanan atas aplikasi (atau menu `⋮` > **Instal aplikasi**).<br>3. Konfirmasi **Instal**. Ikon KasBulanan langsung muncul di layar utama. |
| **iPhone / iPad (Safari)** | 1. Buka tautan di atas lewat **Safari**.<br>2. Ketuk tombol **Bagikan (Share)** di bilah bawah.<br>3. Pilih **Tambahkan ke Layar Utama** lalu ketuk **Tambah**. |
| **Desktop (Chrome / Edge)** | 1. Buka tautan di atas.<br>2. Klik ikon **Install** di bilah alamat (atau ikon **Unduh** di pojok kanan atas aplikasi). |

> Seluruh data transaksi dan anggaran tersimpan langsung di perangkat Anda (`localStorage`). Gunakan fitur **Backup JSON** untuk memindahkan data antar perangkat.

---

## Fitur Utama

- **Ringkasan Bulanan & Budget Tracker:** Total pengeluaran, batas anggaran bulanan (*inline edit*), sisa anggaran, rata-rata harian, dan *progress bar* status (Aman `<75%`, Waspada `75-99%`, Melebihi Batas `>=100%`).
- **Input Transaksi Cepat (<5 Detik):** Format nominal Rupiah (`id-ID`) otomatis, chip nominal akumulatif (`+10rb` hingga `+500rb`), pilihan kategori cepat, kalender kustom, dan catatan opsional.
- **Analitik Visual:** Grafik batang perbandingan 6 bulan terakhir yang interaktif dan diagram Donut per kategori (ketuk kategori untuk memfilter riwayat).
- **Riwayat, Filter & Undo:** Dikelompokkan per tanggal, pencarian kata kunci, dropdown filter kategori *frosted-glass*, urutan **Terbaru** / **Terbesar**, serta edit & hapus dengan tombol **Urungkan (Undo)**.
- **Portabilitas Data:** Ekspor **CSV** (UTF-8 BOM siap buka di Excel/Google Sheets) serta **Backup & Pulihkan JSON** dengan validasi skema `expense_tracker_v1`.
- **Mode Terang & Mode Gelap:** Tema Indigo-Violet (Terang) dan Crimson Red & Black (Gelap), responsif untuk layar HP maupun desktop.
- **Dukungan Offline Penuh:** Service Worker mem-precache seluruh aset agar aplikasi tetap bisa dibuka dan digunakan tanpa sinyal internet.

---

## Teknologi

- **Frontend:** React 18, TypeScript (`strict: true`), Vite 6, Tailwind CSS v4
- **Visualisasi & Ikon:** Recharts, Lucide React
- **Offline & PWA:** `vite-plugin-pwa` (Workbox)
- **Persistensi:** Browser `localStorage` dengan validasi versi skema

---

## Menjalankan Lokal (Pengembangan)

```bash
git clone https://github.com/FallWhynot/KasBulanan.git
cd KasBulanan
npm install
npm run dev -- --host
```

## Build Produksi

```bash
npm run typecheck
npm run build
npm run preview -- --host
```
