# KasBulanan

Aplikasi web *local-first* untuk mencatat, memantau, dan mengevaluasi pengeluaran bulanan secara cepat tanpa registrasi atau backend.

## Fitur Utama

- **Ringkasan Bulanan & Budget Tracker:** Total pengeluaran, batas anggaran bulanan (*inline edit*), sisa anggaran, dan *progress bar* status (Aman <75%, Waspada 75-99%, Melebihi Batas >=100%).
- **Input Transaksi Cepat:** Nominal berformat otomatis Rupiah (`id-ID`), chip nominal akumulatif (`+10rb` sampai `+500rb`), chip kategori langsung, kalender kustom, dan catatan opsional.
- **Analitik Visual:** Grafik perbandingan pengeluaran 6 bulan terakhir (interaktif) dan diagram Donut porsi per kategori (klik untuk langsung memfilter riwayat).
- **Riwayat, Filter & Undo:** Pengelompokan per tanggal, pencarian kata kunci, filter kategori, urutan **Terbaru** / **Terbesar**, edit & hapus dengan konfirmasi serta tombol **Urungkan (Undo)**.
- **Portabilitas Data:** Ekspor **CSV** (UTF-8 BOM untuk Excel/Sheets) serta **Backup & Pulihkan JSON** dengan validasi skema `localStorage` versi 1 (`expense_tracker_v1`).
- **Mode Terang & Mode Gelap:** Palet Indigo-Putih (Terang) dan Crimson Red & Black (Gelap), responsif untuk desktop dan ponsel.

## Menjalankan Lokal

```bash
npm install
npm run dev -- --host
```

## Build Produksi

```bash
npm run typecheck
npm run build
npm run preview -- --host
```
