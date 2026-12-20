# Portal RT Digital

Aplikasi web sistem informasi dan layanan warga tingkat Rukun Tetangga (RT) berbasis **Next.js (App Router)**, **Tailwind CSS**, dan **Supabase**.

## Fitur Utama

- **Autentikasi Warga & Pengurus**: Login & daftar akun menggunakan Nomor HP (WhatsApp) + Password, dilengkapi toggle lihat/sembunyikan password dan verifikasi akun oleh Ketua RT.
- **Surat Menyurat**: Pengajuan surat pengantar (Nikah N1–N4, Domisili, SKTM, dll.) oleh warga, persetujuan oleh pengurus, serta cetak PDF berformat surat resmi A4 Portrait.
- **Kas & Keuangan RT**: Transparansi pemasukan/pengeluaran kas, ringkasan saldo real-time, upload bukti nota, ekspor CSV, dan cetak laporan PDF.
- **Ceklis Iuran Bulanan**: Pencatatan iuran warga per bulan (termasuk ceklis massal per bulan) yang otomatis masuk ke Arus Kas.
- **Daftar Warga & Data Keluarga**: Direktori warga beserta anggota keluarga. Data sensitif (**No. KK, No. KTP/NIK, Foto KTP, Foto KK**) dirahasiakan dan hanya dapat diakses oleh pengurus (`ketua_rt`, `sekretaris`, `bendahara`).
- **Aset & Inventaris**: Daftar barang inventaris RT serta pengajuan dan persetujuan peminjaman aset oleh warga.
- **Pengaduan & Saran**: Layanan penyampaian keluhan atau masukan warga (mendukung mode anonim) dengan pelacakan status.
- **Pengumuman & Agenda/Absensi**: Informasi resmi dari Ketua RT serta jadwal agenda dan daftar hadir rapat.
- **Chat Warga Real-time**: Ruang diskusi antar warga per channel (*Obrolan Umum*, *Jual Beli*, *Keamanan & Ronda*).

## Tech Stack

- **Framework**: Next.js 16 (App Router, Turbopack)
- **Styling**: Tailwind CSS
- **Database, Auth & Realtime**: Supabase (PostgreSQL + RLS + Storage)
- **Testing**: Vitest + React Testing Library
- **Deployment**: Vercel

## Menjalankan di Lokal

1. Install dependencies:
   ```bash
   npm install
   ```

2. Buat file `.env.local` dan isi kredensial Supabase:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   ```

3. Jalankan development server:
   ```bash
   npm run dev
   ```
   Buka [http://localhost:3000](http://localhost:3000) di browser.

## Unit Testing

Jalankan seluruh unit test menggunakan Vitest:
```bash
npm test
```
