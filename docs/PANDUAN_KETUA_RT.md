# Panduan Penggunaan — Ketua RT

Dokumen ini menjelaskan seluruh menu dan fitur yang dapat diakses oleh **Ketua RT** pada **Portal RT Digital**. Ketua RT memiliki hak akses penuh baik di Portal Warga maupun di **Admin Panel (`/admin`)**.

---

## 1. Portal RT Digital (`/`)
- Melihat statistik lingkungan (*Warga Terverifikasi* dan *Saldo Kas RT*).
- Mengakses semua layanan cepat (Surat Menyurat, Kas & Iuran, Daftar Warga, Chat Warga, Peminjaman Aset, Pengaduan & Saran).
- Tombol **Admin Panel** di pojok kanan atas untuk masuk ke dashboard pengurus.

---

## 2. Admin Panel (`/admin`)

### A. Dashboard Pengurus (`/admin`)
- Ringkasan **Pemasukan Kas**, **Kas Keluar**, **Sisa Saldo Kas**, dan **Warga Terdaftar**.
- Status **Permohonan Surat**, **Peminjaman Aset**, dan **Pengaduan & Saran**.
- Grafik **Rentang Usia Anggota Keluarga**, **Proporsi Jenis Kelamin**, serta **Status Verifikasi Akun**.

### B. Profil & Daftar Warga (`/admin/warga`)
- Melihat seluruh daftar warga (baik yang sudah terverifikasi maupun yang masih menunggu verifikasi).
- **Verifikasi / Cabut Verifikasi** akun warga baru.
- Klik **Detail** untuk melihat:
  - Data diri, daftar anggota keluarga, serta dokumen sensitif (**No. KK, No. KTP/NIK, Foto KTP, Foto KK**) dengan tombol ikon mata (*lihat/sembunyikan*).
  - **Ubah Jabatan / Role** warga (`Warga`, `Ketua RT`, `Sekretaris`, `Bendahara`) — dilengkapi dialog konfirmasi.
  - **Ubah Status Hunian** (`Warga Tetap` / `Kontrak / Kos`) — dilengkapi dialog konfirmasi.

### C. Arus Kas (`/admin/kas`)
- Melihat saldo kas, total pemasukan, dan total pengeluaran.
- Mencatat transaksi pemasukan atau pengeluaran baru beserta upload foto bukti/nota.
- Menghapus transaksi jika ada kesalahan input.
- **Ekspor CSV** dan **Cetak PDF** laporan keuangan.

### D. Ceklis Iuran (`/admin/iuran`)
- Mengatur nominal iuran bulanan dan memilih tahun.
- Mencentang status pembayaran iuran warga per bulan (otomatis tercatat ke **Arus Kas**).
- **Ceklis Massal (Checklist All per Bulan)**: klik kotak di bawah nama bulan (`Jan`, `Feb`, dst.) untuk mencentang atau membatalkan seluruh warga sekaligus.

### E. Surat Menyurat (`/admin/surat`)
- Melihat seluruh pengajuan surat warga.
- Menyetujui atau menolak pengajuan surat (otomatis menerbitkan nomor surat).
- **Cetak / PDF** surat resmi berformat A4 Portrait.

### F. Aset & Inventaris (`/admin/aset`)
- Menambah dan menghapus daftar barang inventaris RT.
- Menyetujui peminjaman aset warga dan menandai **Selesai (Kembali)** saat barang dikembalikan.

### G. Pengaduan (`/admin/pengaduan`)
- Melihat seluruh laporan pengaduan & saran warga (termasuk yang dikirim secara anonim).
- Mengubah status tindak lanjut (**Proses** / **Selesai**).

### H. Agenda & Absensi (`/admin/agenda`)
- Membuat jadwal rapat atau kegiatan RT.
- Mencetak **Daftar Hadir / Absensi Kegiatan RT** dalam format siap tanda tangan.

### I. Pengumuman (`/admin/pengumuman`)
- Menerbitkan pengumuman resmi RT, menyematkan pengumuman penting (*Pinned*) di bagian paling atas, serta menghapus pengumuman lama.

### J. Chat Warga (`/admin/chat`)
- Berinteraksi langsung dengan warga di ruang obrolan real-time (*Obrolan Umum*, *Jual Beli*, *Keamanan & Ronda*).
