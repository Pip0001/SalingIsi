# SalingIsi

SalingIsi adalah aplikasi web untuk bertukar kuesioner dan uji aplikasi antarmahasiswa satu kampus. Dua mahasiswa menyepakati pertukaran, lalu masing-masing mengisi riset pasangannya. Hasil baru tersedia setelah keduanya mengirim jawaban.

## Fitur

- **Kuesioner internal** dengan pertanyaan teks, pilihan tunggal, dan skala 1–5.
- **Uji aplikasi** melalui tautan, instruksi tugas, dan formulir umpan balik.
- **Katalog riset** dengan pencarian, filter durasi dan program studi, serta fitur simpan riset.
- **Pengelolaan pertukaran** dengan notifikasi, status ajakan, dan riwayat.
- **Hasil riset** dalam bentuk ringkasan, jawaban per respons, dan ekspor CSV.
- **Demo 16 akun mahasiswa** dengan NIM dan program studi fiktif untuk mencoba kedua peran.

## Alur tukar riset

1. Buat kuesioner atau tugas uji aplikasi. Tentukan estimasi durasi, target responden, dan program studi sasaran.
2. Cari riset di **Jelajahi**, pilih **Ajak Tukar**, lalu pilih risetmu yang akan diisi oleh pasangan.
3. Pasangan menerima ajakan. Sistem mencadangkan satu slot responden untuk tiap riset.
4. Masing-masing mengisi riset pasangannya melalui menu **Pertukaran**. Jawaban pertama tetap terkunci sampai jawaban kedua dikirim.
5. Setelah pertukaran selesai, kedua pemilik dapat melihat hasil riset masing-masing di **Riset Saya** dan mengunduh CSV.

## Stack teknologi

| Bagian | Teknologi |
| --- | --- |
| Antarmuka | React, CSS responsif, Lucide React |
| Build dan pengembangan | Vite |
| Server dan API | Node.js |
| Database lokal | SQLite melalui `node:sqlite` |

## Menjalankan di lokal

Gunakan **Node.js 24 LTS**. Setelah clone, buka terminal di folder proyek yang berisi `package.json`, lalu jalankan:

```bash
npm ci
npm run build
npm start
```

Buka [http://127.0.0.1:3000](http://127.0.0.1:3000). Database SQLite dibuat otomatis saat server pertama kali berjalan. Biarkan terminal tetap menyala selama menggunakan aplikasi.

Untuk pengembangan, jalankan `npm run dev`. Untuk memeriksa aturan pertukaran, jalankan `npm test`.

Jika menggunakan ZIP demo yang sudah menyertakan folder `dist/`, cukup jalankan `node server/index.js` dari folder proyek.

## Mencoba demo

Demo dimulai sebagai **Raka Pratama**. Buka **Pertukaran**, pilih **Bagas Maulana**, lalu klik **Mulai Mengisi**. Bagas sudah mengirim jawaban, jadi hasil akan terbuka setelah kamu mengirim jawabanmu. Untuk mencoba peran lain, gunakan **Ganti akun demo** dari menu profil.

Akun, kampus, dan jawaban awal merupakan data fiktif. Pergantian akun belum memakai autentikasi kampus, jadi gunakan demo ini dengan data simulasi.
