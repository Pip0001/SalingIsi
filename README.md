# SalingIsi

SalingIsi mempertemukan dua mahasiswa dari satu kampus untuk saling mengisi riset. Mahasiswa bisa menerbitkan kuesioner atau meminta teman menguji aplikasi. Setelah pasangan sepakat, masing-masing mengirim satu respons. Kedua hasil baru terlihat saat keduanya selesai.

## Mulai dari ZIP

1. Gunakan **Node.js 24 LTS**. Periksa versi dengan `node -v`. Server menggunakan SQLite bawaan Node.js.
2. Ekstrak seluruh ZIP. Buka terminal di folder `salingisi` yang berisi `package.json`.
3. Jalankan perintah berikut.

```sh
node server/index.js
```

Buka **http://127.0.0.1:3000** di peramban modern. Biarkan terminal menyala selama pengujian. Gunakan Ctrl+C untuk menghentikan server.

ZIP sudah berisi `dist/`, gambar, font, tiga prototipe lokal dan server. Tidak perlu menjalankan npm install, menyiapkan akun, memasang database, atau menyambung ke internet untuk mencoba data bawaan. Tautan aplikasi eksternal buatan pengguna memerlukan akses ke situs yang dituju.

Jika porta 3000 terpakai, atur variabel lingkungan `PORT` ke 3100. Di macOS atau Linux, jalankan `PORT=3100 node server/index.js`. Di PowerShell, jalankan `$env:PORT=3100`, lalu `node server/index.js` di baris berikutnya. Buka http://127.0.0.1:3100.

## Demo satu menit

Pada database baru, akun aktif adalah **Raka Pratama**, mahasiswa Teknik Informatika di **Politeknik Digital Nusantara**. Seluruh data awal merupakan simulasi.

1. Buka **Pertukaran** dan pilih **Bagas Maulana**. Bagas sudah mengirim jawaban.
2. Tekan **Mulai Mengisi**. Jawab setiap pertanyaan, setujui partisipasi, lalu tekan **Kirim Jawaban**.
3. Pilih **Lihat Hasil**. Jumlah respons pada riset LMS Raka berubah dari 3 menjadi 4. Tinjau ringkasan, pilih **Per respons**, atau tekan **Unduh CSV**.

## Demo lengkap dari dua sisi

Gunakan data awal untuk mengikuti contoh. Jalur ini terpisah dari contoh Bagas.

| Peran | Tindakan | Yang bisa diperiksa |
| --- | --- | --- |
| Raka | Cari Dimas di **Jelajahi**, pilih **Ajak Tukar** pada riset kantin digital. Pilih riset LMS sebagai balasan dan **Kirim Ajakan**. | Dua jenis riset dan estimasi waktunya jelas. |
| Dimas | Tekan **Coba sebagai Dimas**. Pilih ajakan Raka di **Pertukaran** dan tekan **Terima Ajakan**. | Satu slot pada tiap riset dicadangkan. |
| Dimas | Isi riset LMS dan kirim. | Jawaban masih terkunci. |
| Raka | Pilih **Coba sebagai Raka**, buka pertukaran Dimas, lalu **Mulai Mengisi** dan **Buka Aplikasi**. | Prototipe kantin terbuka di tab lain. Pesan Nasi Ayam dan konfirmasi. |
| Raka | Kembali ke tab SalingIsi, isi umpan balik, kirim. | Hasil baru tersedia di **Riset Saya**. Dimas juga dapat melihat umpan balik untuk risetnya. |

Gunakan **foto profil → Ganti akun demo** untuk berpindah di antara 16 akun. Tab biasa dalam satu profil peramban berbagi sesi. Untuk dua akun bersamaan, gunakan dua profil peramban atau satu jendela privat dan satu jendela biasa. Halaman aktif memperbarui data setiap 12 detik dan saat tab dibuka kembali.

## Membuat riset

1. Pilih **Buat Riset**, lalu **Kuesioner** atau **Uji Aplikasi**.
2. Tulis judul, tujuan, durasi, target responden, dan prodi sasaran. Uji aplikasi memerlukan URL HTTP atau HTTPS dan tugas yang spesifik. Untuk mencoba prototipe lokal, gunakan `http://127.0.0.1:3000/uji.html?modul=kantin` jika server berjalan di alamat bawaan. Modul lain adalah `pustaka` dan `ruang`.
3. Tambahkan pertanyaan teks, pilihan tunggal, atau skala persetujuan. Tinjau pertanyaan sebelum terbit. Setelah terbit pertanyaan tidak berubah agar semua responden menjawab versi yang sama.
4. Buka **Riset Saya** untuk memantau, menjeda, atau mengaktifkan riset. Gunakan akun yang memenuhi syarat untuk menemukan riset yang baru terbit.

## Batas demo dan data

- Nama kampus, prodi, NIM, potret, dan jawaban awal merupakan data contoh. Jumlah responden dibatasi jumlah akun lain yang memenuhi syarat, maksimal 15. Hanya gunakan data uji. Jangan gunakan sampel demo sebagai data penelitian.
- Pergantian akun terbuka untuk simulasi. **Jangan membuka server demo ke publik atau memasukkan data sensitif.** Belum ada autentikasi kampus. Status terkunci diterapkan pada API dan antarmuka. Database lokal menyimpan jawaban dalam bentuk terbaca.
- Ringkasan dan CSV tidak menyertakan nama atau NIM responden. Jawaban bebas dan waktu pertukaran dapat mengungkap identitas. Aplikasi tidak menjanjikan anonimitas.
- Prototipe lokal tidak membuat transaksi sungguhan. Untuk tautan eksternal, aplikasi mencatat pembukaan tautan pada formulir dan meminta laporan hasil dari peserta. Keberhasilan tugas tidak diverifikasi secara otomatis.
- Data tersimpan di `data/demo.sqlite`. Untuk mengulang simulasi dari awal, hentikan server, pindahkan berkas ini ke folder cadangan, lalu jalankan ulang server. Anda juga bisa menunjuk file SQLite lain melalui `DB_PATH`. Database dibuat dan diisi saat pertama kali dipakai.

## Pengembangan

Kode antarmuka ada di `src/`. Aturan pertukaran dan validasi ada di `server/store.js`. Untuk menyesuaikan nama kampus, prodi, identitas, riset, atau jawaban awal, ubah `server/seed.js` dan gunakan database baru. Prototipe lokal ada di `public/uji.html` dan `public/uji.js`.

Gunakan Node.js 24 dan npm. Jika bekerja dari repositori sumber, instal dependensi dengan `npm ci`. Perintah berikut dijalankan dari folder proyek.

| Perintah | Fungsi |
| --- | --- |
| `npm run dev` | Server pengembangan dengan pembaruan Vite pada porta 3000 |
| `npm test` | Delapan pengujian aturan bisnis dengan database terpisah |
| `npm run build` | Bangun ulang antarmuka ke folder dist |
| `npm start` | Sajikan berkas hasil build dan API lokal |

Hentikan server lama sebelum menjalankan server lain pada porta yang sama. Server menggunakan React, Vite, dan Lucide untuk antarmuka serta modul HTTP dan SQLite bawaan Node.js untuk API dan penyimpanan. Lihat [analisis produk dan alur](ANALISIS.md), [lisensi komponen](THIRD-PARTY-NOTICES.txt), dan [lisensi font](public/FONT-LICENSE.txt).
