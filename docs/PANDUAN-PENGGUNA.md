# Panduan Pengguna SIKAP

SIKAP (Sistem Informasi Kerja Praktik) membantu tiga peran mengurus Kerja Praktik dari pendaftaran sampai nilai akhir:

| Peran | Yang dikerjakan di SIKAP |
|---|---|
| **Mahasiswa** | Mendaftar ke 1 sampai 3 mitra, memantau status, mengisi logbook mingguan |
| **Koordinator KP** | Memeriksa pendaftaran, menerima di mitra, menetapkan dosen pembimbing, mengelola data mitra, memantau dashboard |
| **Dosen pembimbing** | Memeriksa logbook mahasiswa bimbingan, memberi nilai akhir |

## Alur singkat

```mermaid
flowchart LR
    A["Mahasiswa<br/>mendaftar"] --> B["Koordinator<br/>verifikasi berkas"]
    B --> C["Koordinator<br/>terima di satu mitra"]
    C --> D["Koordinator<br/>mulai KP + dosen"]
    D --> E["Mahasiswa<br/>isi logbook tiap minggu"]
    E --> F["Dosen<br/>setujui / minta revisi"]
    F --> E
    F --> G["Dosen<br/>beri nilai, KP selesai"]
```

Analoginya seperti melamar kerja lewat bagian kepegawaian kampus: mahasiswa mengirim lamaran ke beberapa perusahaan sekaligus, koordinator memeriksa berkas lalu memilih satu perusahaan yang menerima, setelah itu dosen menjadi "atasan" yang memeriksa laporan mingguan.

### Arti status pendaftaran

| Status | Artinya | Langkah berikutnya |
|---|---|---|
| Diajukan | Baru dikirim mahasiswa | Koordinator memeriksa berkas. Mahasiswa masih boleh mengubah atau membatalkan |
| Diverifikasi | Berkas lolos | Koordinator menerima di salah satu mitra |
| Diterima | Sudah dapat tempat KP | Koordinator menetapkan dosen dan tanggal mulai |
| Berjalan | KP sedang berlangsung | Mahasiswa mengisi logbook, dosen memeriksa |
| Selesai | Nilai akhir sudah diberikan | Tidak ada |
| Ditolak | Berkas ditolak atau semua mitra menolak | Mahasiswa boleh mendaftar lagi |
| Dibatalkan | Dibatalkan mahasiswa atau koordinator | Mahasiswa boleh mendaftar lagi |

## Masuk ke SIKAP

1. Buka alamat SIKAP (saat demo lokal: <http://localhost:5173>).
2. Isi **Email** dan **Password**, lalu tekan **Masuk**.
3. Koordinator langsung dibawa ke **Dashboard**; mahasiswa dan dosen ke daftar pendaftaran.
4. Untuk keluar, tekan **Keluar** di pojok kanan atas.

![Halaman login](gambar/login.png)

Sesi berlaku 8 jam. Setelah itu SIKAP otomatis kembali ke halaman login.

---

## Mahasiswa

Menu: **Pendaftaran saya** dan **Daftar KP**.

### Mendaftar KP

1. Tekan **Daftar KP** di menu samping.
2. Pilih mitra pada **Pilihan 1**. Sisa kuota tiap mitra terlihat di daftar pilihan.
3. Isi **Posisi** bila ada (boleh kosong).
4. Untuk menambah pilihan, tekan **Tambah pilihan** (maksimal 3).
5. Urutan baris = urutan prioritas. Tekan **Naikkan** untuk memindah pilihan ke atas.
6. Tekan **Kirim pendaftaran**. Status menjadi **Diajukan**.

![Mahasiswa mengisi formulir](../frontend/docs/bukti-c/1-budi-isi-formulir.png)

Satu mahasiswa hanya boleh punya **satu pendaftaran aktif**. Bila masih ada yang belum selesai, formulir menampilkan pesan penolakan.

### Mengubah atau membatalkan

Hanya bisa selama status masih **Diajukan**.
1. Buka **Pendaftaran saya**, pilih pendaftaranmu.
2. Di bagian **Langkah berikutnya**, tekan **Ubah pilihan mitra** atau **Batalkan pendaftaran**.
3. Pembatalan meminta konfirmasi sekali lagi dan boleh diberi alasan.

### Memantau status

Halaman detail menunjukkan status, mitra yang menerima, dosen pembimbing, tanggal mulai, status tiap pilihan mitra, dan **Riwayat aktivitas** (siapa melakukan apa dan kapan).

![Detail pendaftaran mahasiswa](../frontend/docs/bukti-c/2-budi-detail-diajukan.png)

### Mengisi logbook

Muncul di halaman detail setelah status **Berjalan**.
1. Di bagian **Logbook mingguan**, isi **Minggu ke-** (otomatis terisi minggu berikutnya) dan **Kegiatan minggu ini**.
2. Tekan **Kirim logbook**. Statusnya **Menunggu** sampai diperiksa dosen.
3. Bila dosen meminta **Revisi**, catatan dosen tampil di bawah logbook itu. Kirim ulang dengan **minggu yang sama**; statusnya kembali **Menunggu**.

![Logbook mahasiswa](gambar/mahasiswa-logbook.png)

Angka **Disetujui N/8** di kanan atas menunjukkan berapa logbook yang sudah disetujui. KP baru bisa dinilai setelah minimal 8 logbook disetujui.

---

## Koordinator KP

Menu: **Dashboard**, **Pendaftaran**, **Mitra**.

### Dashboard

![Dashboard koordinator](gambar/koordinator-dashboard.png)

| Bagian | Isi |
|---|---|
| Angka per status | Total pendaftaran dan jumlah tiap status |
| Kuota per mitra | Kursi terisi dan sisa tiap mitra. "Penuh" berwarna merah |
| Logbook tertinggal | Mahasiswa yang lebih dari 7 hari tidak mengirim logbook. Klik nama untuk membuka detailnya |
| 10 aktivitas terakhir | Kegiatan terbaru di seluruh sistem |

Filter **Mitra** dan **Bidang** mengubah semua angka sekaligus. Halaman memperbarui diri setiap 10 detik (lihat "Diperbarui pukul ...").

### Memeriksa pendaftaran

1. Buka **Pendaftaran**. Gunakan kotak cari (nama atau NRP, tekan Enter), filter status dan mitra, atau klik judul kolom untuk mengurutkan.
2. Klik nama mahasiswa untuk membuka detail.
3. Status **Diajukan**: tekan **Verifikasi berkas**, atau **Tolak berkas** dengan alasan.

![Daftar pendaftaran koordinator](../frontend/docs/bukti-c/3-koordinator-daftar.png)

### Menerima di mitra

Status **Diverifikasi**. Di bagian **Pilihan mitra**:
1. Tekan **Terima di [nama mitra]** pada mitra yang menerima, lalu konfirmasi.
2. Sisa kuota mitra itu berkurang 1, pilihan lain otomatis **Gugur**.
3. Bila mitra menolak, tekan **Tolak** pada baris itu. Bila semua pilihan ditolak, pendaftaran otomatis **Ditolak**.

![Pilihan mitra dengan kuota penuh](gambar/koordinator-detail-pilihan.png)

Tombol terima untuk mitra yang kuotanya habis dikunci dan diberi penjelasan. Tolak pilihan itu atau tambah kuota mitra di halaman **Mitra**.

### Memulai KP

Status **Diterima**.
1. Di bagian **Mulai KP**, pilih **dosen pembimbing** dan isi **tanggal mulai**.
2. Tekan **Mulai KP**. Status menjadi **Berjalan** dan logbook terbuka untuk mahasiswa.

Bila penempatan batal (misalnya mitra mundur), tekan **Batalkan penempatan**. Kursi di mitra itu dikembalikan.

### Mengelola mitra

![Daftar mitra](gambar/koordinator-mitra.png)

1. Buka **Mitra**. Cari dengan nama, bidang, atau kota.
2. **Tambah mitra**: isi nama, bidang, kota, dan kuota, lalu **Simpan**.
3. **Ubah**: kuota tidak boleh lebih kecil dari jumlah mahasiswa yang sudah diterima.
4. **Hapus**: hanya untuk mitra yang belum pernah dipilih pendaftaran mana pun.

---

## Dosen pembimbing

Menu: **Mahasiswa bimbingan** (hanya mahasiswa yang dibimbing).

### Memeriksa logbook

1. Buka **Mahasiswa bimbingan**, pilih mahasiswa.
2. Di **Logbook mingguan**, logbook berstatus **Menunggu** punya tombol **Setujui** dan **Minta revisi**.
3. **Minta revisi** wajib diberi catatan, lalu tekan **Kirim revisi**.

### Memberi nilai akhir

1. Di bagian **Nilai akhir**, isi angka 0 sampai 100.
2. Tekan **Beri nilai & selesaikan**. Status menjadi **Selesai**.
3. Bila logbook yang disetujui kurang dari 8, SIKAP menolak dan menampilkan jumlah yang kurang.

![Logbook dan nilai di sisi dosen](gambar/dosen-logbook-nilai.png)

---

## Pertanyaan umum

| Pertanyaan | Jawaban |
|---|---|
| Kenapa tombol "Daftar KP" menolak saya? | Kamu masih punya pendaftaran yang belum Selesai, Ditolak, atau Dibatalkan |
| Bisa memilih mitra yang kuotanya penuh? | Bisa dipilih, tapi koordinator tidak bisa menerima di sana sampai kuota ditambah |
| Kenapa muncul "Status pendaftaran sudah berubah"? | Orang lain mengubah data yang sama lebih dulu. Muat ulang halaman |
| Logbook minggu ini salah ketik, bisa diubah? | Hanya bila dosen meminta revisi. Kirim ulang dengan minggu yang sama |
| Kenapa saya kembali ke halaman login? | Sesi 8 jam habis. Masuk lagi |
| Apakah data yang dihapus hilang? | Pembatalan tidak menghapus data. Riwayat aktivitas tidak bisa diubah atau dihapus |

## Akun demo

Semua akun memakai password `password` (data contoh dari `backend/prisma/seed.js`).

| Peran | Email | Kondisi data untuk dicoba |
|---|---|---|
| Koordinator | `koordinator@sikap.test` | Melihat semua pendaftaran |
| Dosen | `agus@sikap.test` | Membimbing Indah (5 logbook disetujui, nilai akan ditolak) |
| Dosen | `sari@sikap.test` | Membimbing Eka (ada logbook menunggu dan revisi) |
| Mahasiswa | `budi@sikap.test` | Diverifikasi, pilihan PT Nusantara Digital dan Lintas Awan |
| Mahasiswa | `citra@sikap.test` | Diverifikasi, pilihan pertama PT Data Samudra (kuota 0) |
| Mahasiswa | `eka@sikap.test` | KP berjalan, logbook minggu 2 diminta revisi |
| Mahasiswa | `fajar@sikap.test`, `gita@sikap.test` | Diajukan, bisa diubah atau dibatalkan |
| Mahasiswa | `hendra@sikap.test` | Diterima, menunggu Mulai KP |

Email mahasiswa lain: nama depan + `@sikap.test` (dimas, indah, joko, kartika).

Screenshot di panduan ini diambil dari mode data tiruan (mock), jadi nama dan angka bisa berbeda dengan data seed backend.
