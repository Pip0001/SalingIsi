# SalingIsi

SalingIsi membantu mahasiswa satu kampus mencari responden untuk kuesioner dan uji aplikasi. Kamu bisa langsung membantu secara sukarela, bahkan saat belum punya riset sendiri.

## Dua cara berpartisipasi

| Pilihan di Jelajahi atau tautan riset | Kapan digunakan | Kapan peneliti melihat jawaban |
| --- | --- | --- |
| **Isi Sukarela** | Kamu ingin membantu tanpa meminta isian balik. | Segera setelah kamu mengirim jawaban. |
| **Ajak Tukar** | Kamu punya riset sendiri dan ingin saling mengisi dengan pasangan. | Setelah keduanya mengirim jawaban. |

Keduanya mengikuti syarat prodi dan memakai kuota responden yang sama. Setiap akun hanya bisa mengisi satu kali per riset. Jika sudah ada ajakan yang tertunda atau pertukaran aktif, buka **Pertukaran** untuk menanganinya terlebih dahulu. Slot yang dicadangkan untuk pertukaran aktif tetap tersedia bagi pasangan itu.

## Fitur

- **Editor formulir** dengan 11 tipe jawaban. Tambahkan petunjuk, tandai pertanyaan wajib, duplikasikan pertanyaan, atau ubah urutannya.
- **[Impor dari Google Forms](#impor-dari-google-forms)** untuk memakai kembali pertanyaan dari formulir yang kamu kelola.
- **Pratinjau interaktif** untuk mencoba formulir sebelum terbit. Jawaban uji hanya muncul di pratinjau.
- **Uji aplikasi** melalui tautan, instruksi tugas, dan formulir umpan balik.
- **Katalog riset** dengan pencarian, filter durasi dan program studi, serta fitur simpan riset.
- **Pengelolaan pertukaran** dengan notifikasi, status ajakan, dan riwayat.
- **Hasil riset** dalam bentuk ringkasan, jawaban per respons, dan ekspor CSV.
- **Akun mahasiswa** dengan NIM dan email unik, sesi login, logout, dan pemulihan kata sandi.
- **Demo lokal opsional** dengan 17 identitas fiktif untuk simulasi.

## Tipe jawaban

| Kebutuhan | Tipe jawaban |
| --- | --- |
| Teks dan kontak | Jawaban singkat, paragraf, email |
| Memilih satu opsi | Pilihan tunggal, dropdown |
| Memilih beberapa opsi | Kotak centang |
| Memberi penilaian | Skala linear, rating bintang |
| Memasukkan nilai atau waktu | Angka, tanggal, waktu |

Setiap formulir bisa memuat hingga **60 pertanyaan** dengan maksimal **50 opsi** per pertanyaan pilihan. Untuk skala linear, kamu bisa mengatur nilai awal (0 atau 1), nilai akhir (2–10), dan label kedua ujung skala.

## Bagikan tautan riset

Setiap riset lama dan baru memiliki tautan unik `?isi=...`. Buka **Riset Saya → Salin tautan** dan kirim ke grup. Penerima melihat detail riset dan dua pilihan tanpa perlu membuka Jelajahi.

- **Isi Sukarela** membuka formulir tanpa perlu masuk atau punya riset. Jawaban langsung dihitung dalam kuota.
- **Ajak Tukar** menggunakan akun aktif. Jika belum masuk, masuk dengan email atau NIM, atau buat akun baru. Kamu otomatis kembali ke riset yang sama. Pilih riset aktif milikmu, lalu tekan **Kirim Ajakan**. Masuk saja belum mengirim ajakan.

Daftar pilihan mengikuti kuota, prodi kedua pihak dan riwayat pengisian. Jika belum ada riset yang cocok, kamu tetap bisa memilih **Isi Sukarela**. Setelah peneliti menerima ajakan, lanjutkan pengisian di menu **Pertukaran** masing-masing.

Tautan tetap berlaku selama alamat server dan basis data tetap sama serta riset masih menerima respons.

### Uji coba lewat Wi-Fi

1. Hubungkan laptop dan perangkat responden ke jaringan tepercaya yang sama. Alamat localhost hanya berlaku di perangkat sendiri.
2. Hentikan server lama, jalankan `npm run build`, lalu `npm start -- --share-lan` di laptop.
3. Buka http://127.0.0.1:3000 di laptop dan salin tautan dari Riset Saya. Biarkan server menyala selama pengisian. Perangkat di jaringan yang sama dapat membuka aplikasi dan masuk ke akun masing-masing. Gunakan data uji karena HTTP lokal tidak mengenkripsi lalu lintas.
4. Jika VPN atau adaptor lain aktif, pastikan alamat IP pada tautan sesuai dengan IPv4 Wi-Fi laptop. Di Windows, cek dengan `ipconfig` dan sesuaikan alamat pada tautan bila perlu.

Penerima tautan bisa masuk dan menyelesaikan pertukaran di perangkat sendiri. Untuk **Isi Sukarela**, tamu mengonfirmasi asal kampus dan memilih program studi jika diperlukan. Identitas tamu berdasarkan pernyataan sendiri. Cookie membantu mencegah isian berulang di browser yang sama, tetapi tidak dapat menjamin satu respons per orang di perangkat berbeda.

Untuk akses dari jaringan berbeda, gunakan server dengan HTTPS, set `COOKIE_SECURE=1`, dan siapkan verifikasi kepemilikan email kampus sebelum membuka pendaftaran publik.

## Cara mengisi secara sukarela

1. Buka **Jelajahi** dan klik **Isi Sukarela** pada riset yang ingin kamu bantu.
2. Baca tujuan riset. Untuk uji aplikasi, klik **Buka Aplikasi**, coba tugas lalu kembali ke formulir.
3. Isi pertanyaan wajib, centang persetujuan, lalu pilih **Kirim Jawaban**.
4. Pemilik riset mendapat notifikasi dan bisa membuka **Riset Saya → Lihat Hasil**. Tab **Per respons** dan kolom **Cara pengisian** di CSV membedakan jawaban **Sukarela** dan **Tukar**.

## Alur tukar riset

1. Buat kuesioner atau tugas uji aplikasi. Tentukan estimasi durasi, target responden, dan program studi sasaran.
2. Cari riset di **Jelajahi**, pilih **Ajak Tukar**, lalu pilih risetmu yang akan diisi oleh pasangan.
3. Pasangan menerima ajakan. Sistem mencadangkan satu slot responden untuk tiap riset.
4. Masing-masing mengisi riset pasangannya melalui menu **Pertukaran**. Jawaban pertama tetap terkunci sampai jawaban kedua dikirim.
5. Setelah pertukaran selesai, kedua pemilik dapat melihat hasil riset masing-masing di **Riset Saya** dan mengunduh CSV.

Jika risetmu bertanda **terkendala** saat memilih pasangan, pilih judulnya untuk melihat alasan. Misalnya, jika prodi pasangan berbeda dari target risetmu, gunakan tombol **Cari mahasiswa** untuk menemukan mahasiswa dari prodi yang sesuai.

## Impor dari Google Forms

Gunakan formulir yang bisa kamu edit. SalingIsi menyalin judul, deskripsi, pertanyaan, petunjuk, pilihan jawaban, dan pengaturan wajib isi ke draf kuesioner. Respons lama tetap di Google Forms. Perubahan berikutnya di kedua aplikasi berjalan terpisah.

### 1. Salin skrip dari SalingIsi

Buka **Buat Riset → Kuesioner → Impor dari Google Forms**, lalu klik **Salin skrip**. Jika penyalinan otomatis gagal, pilih **Lihat skrip** dan salin seluruh kode secara manual. Kode yang sama tersedia di [GoogleForms.gs](src/GoogleForms.gs).

### 2. Ekspor pertanyaan di Google Forms

1. Buka Google Forms dalam mode edit. Klik menu **⋮** di kanan atas, lalu pilih **Editor skrip** atau **Apps Script**.
2. Di editor Apps Script yang terbuka, klik **+ → Skrip** untuk membuat file baru. Tempel kode tadi dan simpan.
3. Pilih fungsi `eksporSalingIsi` di bilah alat, lalu klik **Jalankan**. Jika Google meminta izin, pilih akun yang mengelola formulir dan tinjau permintaan akses.
4. Kembali ke tab **Google Forms**. Di jendela **Ekspor ke SalingIsi**, klik **Unduh JSON** untuk menyimpan `form-salingisi.json`.

### 3. Tinjau dan terbitkan di SalingIsi

1. Kembali ke panel **Impor dari Google Forms**. Pilih `form-salingisi.json` pada kolom **File JSON dari Google Forms**. Ukuran maksimal file adalah 2 MB.
2. Periksa judul, jumlah pertanyaan, dan peringatan konversi. Klik **Gunakan formulir** jika sudah sesuai. **Tindakan ini mengganti judul, deskripsi, dan pertanyaan dalam draf yang sedang dibuka.**
3. Lengkapi durasi, target responden, dan prodi sasaran. Klik **Lanjut** untuk memeriksa dan mengedit pertanyaan.
4. Klik **Lanjut** lagi untuk mencoba pratinjau di langkah **Tinjau**. Setelah selesai, klik **Terbitkan Riset**.

### Apa yang perlu diperiksa setelah impor?

- Setiap baris kisi menjadi satu pertanyaan. Jumlah setelah konversi harus berada dalam batas 60 pertanyaan.
- Opsi **Lainnya** menjadi pilihan tetap. Tambahkan pertanyaan teks opsional jika responden perlu menulis jawaban sendiri.
- Pertanyaan tanggal akan meminta tahun. Periksa juga judul atau deskripsi yang dipersingkat.
- Skrip melewati item yang belum didukung, seperti unggahan file dan media. Nilai kuis, validasi khusus, dan logika percabangan tetap di Google Forms. Untuk formulir bercabang, periksa kembali pertanyaan wajib karena semua peserta akan melihat urutan pertanyaan yang sama.

Jika jendela unduhan belum muncul, pastikan kamu membuka Apps Script dari menu formulir yang ingin diekspor dan menjalankan fungsi `eksporSalingIsi`. Periksa **Log eksekusi** di Apps Script jika proses gagal.

## Stack teknologi

| Bagian | Teknologi |
| --- | --- |
| Antarmuka | React, CSS responsif, Lucide React |
| Build dan pengembangan | Vite |
| Server dan API | Node.js |
| Database lokal | SQLite melalui `node:sqlite` |

## Menjalankan di lokal

Gunakan **Node.js 24 LTS**. Setelah clone, buka terminal di folder proyek yang berisi `package.json`, lalu jalankan perintah berikut.

```bash
npm ci
npm run build
npm start
```

Buka [http://127.0.0.1:3000](http://127.0.0.1:3000). Database SQLite dibuat otomatis saat server pertama kali berjalan. Biarkan terminal tetap menyala selama menggunakan aplikasi.

Untuk pengembangan, jalankan `npm run dev`. Untuk menguji aturan pertukaran, validasi jawaban, dan simulasi impor Google Forms, jalankan `npm test`.

Jika menggunakan ZIP demo yang sudah menyertakan folder `dist/`, cukup jalankan `node server/index.js` dari folder proyek.

## Akun mahasiswa

1. Buka [Daftar](http://127.0.0.1:3000/register). Isi nama lengkap, NIM, email kampus, jurusan, program studi dan kata sandi 10–128 karakter. Ketik ulang kata sandi untuk konfirmasi. NIM dan email harus unik.
2. Simpan kode pemulihan yang muncul sekali setelah pendaftaran. Setelah itu lanjutkan ke aplikasi. Jika kamu datang dari **Ajak Tukar**, kamu akan kembali ke riset yang sama.
3. Buka [Masuk](http://127.0.0.1:3000/login) dengan NIM atau email. Sesi biasa berlaku hingga 12 jam dengan cookie sesi. **Ingat saya** menyimpan sesi selama 30 hari. Gunakan **Profil → Keluar** untuk mencabut sesi perangkat ini.
4. Jika lupa kata sandi, buka [Pemulihan akun](http://127.0.0.1:3000/forgot-password). Masukkan email atau NIM, kode pemulihan dan kata sandi baru. Semua sesi akun tersebut dicabut. Simpan kode pengganti lalu masuk kembali. Tidak ada pengiriman email atau pemulihan otomatis jika kode hilang.

### Konfigurasi kampus

Kampus, jurusan dan prodi bawaan adalah contoh. Untuk uji lokal, gunakan email seperti `ayu@pdn.ac.id` dan NIM yang belum dipakai. Server memeriksa domain, tetapi kepemilikan alamat email dan status mahasiswa belum diverifikasi. Untuk mengganti domain, jalankan di PowerShell sebelum menyalakan server.

```powershell
$env:CAMPUS_EMAIL_DOMAIN = "mahasiswa.kampus.ac.id"
npm start
```

Sesuaikan data kampus dan daftar prodi di `server/seed.js` serta pemetaan jurusan di `server/auth.js`. Kata sandi diolah dengan scrypt dan salt acak. Database menyimpan hash token sesi dan kode pemulihan. Jaga kerahasiaan folder `data/` dan cadangan database. Gunakan data fiktif selama pengujian.

## Mencoba demo lokal

Secara default aplikasi meminta login. Untuk mencoba akun fiktif, hentikan server lalu jalankan `npm start -- --demo` di laptop. Buka **Masuk → Coba akun demo lokal** dan pilih Raka Pratama untuk mencoba Pertukaran, atau Nara Wijaya untuk mencoba akun tanpa riset. Keluar dahulu untuk memilih akun lain. Mode demo hanya tersedia pada server lokal 127.0.0.1 dan tidak aktif dalam mode berbagi Wi-Fi.

Untuk mencoba pertukaran antar pengguna terdaftar, buat dua akun di browser atau profil browser berbeda. Buat riset pada setiap akun, lalu gunakan tautan dari **Riset Saya** untuk menguji ajakan. Akun contoh yang ditandai **(demo)** memerlukan operator demo untuk membalas ajakan.
