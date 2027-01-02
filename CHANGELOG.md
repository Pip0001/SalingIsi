# Changelog

## Pembaruan dashboard setelah v1.5.0

- Admin dapat memilih hingga 100 sesi dan memeriksa daftar di pop-up sebelum menghapus. Jika satu sesi tidak cocok, seluruh penghapusan dibatalkan.

- Tambah pencarian ID sesi, detail hasil, waktu kirim WIB dan penghapusan permanen satu sesi dengan konfirmasi admin.

## v1.5.0 — Open Usability Testing

- Lima tugas mandiri di GitHub Pages, deteksi keberhasilan, bantuan, SEQ, SUS, masukan dan penghapusan mandiri.
- Penyimpanan Supabase, rekap khusus admin, filter kelompok dan CSV. Validasi, deduplikasi, batas pengiriman serta pembersihan data terjadwal.

- Alat moderator di `/evaluasi.html` dan versi HTML mandiri dengan timer, SUS, rekap lokal dan CSV.
- Panduan peserta, skenario demo dan perbandingan waktu respons pertama selama 24 jam.

## v1.4.2 — Advanced Form Builder

- Susun bagian, buat kisi pilihan tunggal atau kotak centang dan sediakan opsi Lainnya dengan isian bebas.
- Arahkan jawaban dari pilihan tunggal atau dropdown ke bagian berikutnya atau akhir formulir. Jawaban tersembunyi dikosongkan.
- Impor struktur dan rute maju yang didukung dari Google Forms API. Untuk JSON, atur percabangan di editor.
- Lihat ringkasan dan unduh CSV dengan kolom per baris kisi.

[Panduan](https://github.com/Pip0001/SalingIsi/blob/v1.4.2/README.id.md#advanced-form-builder) · [Demo](https://pip0001.github.io/SalingIsi/)

## v1.4.1 — Smart Google Forms Import

- Tempel tautan editor Google Forms, hubungkan akun dengan izin baca dan periksa pertanyaan sebelum mengimpor.
- Gabungkan pertanyaan atau ganti isi draf. Periksa catatan untuk kisi, bagian dan item yang dilewati.
- Impor JSON lewat Apps Script tetap tersedia, termasuk di GitHub Pages.

Aktifkan Google Forms API dan atur `GOOGLE_FORMS_CLIENT_ID` untuk OAuth Web. Pengujian otomatis memakai simulasi Google. Uji akun kampus diperlukan setelah konfigurasi.

[Panduan pengaturan](https://github.com/Pip0001/SalingIsi/blob/v1.4.1/README.id.md#impor-dari-google-forms)

## v1.4.0 — Tim Riset dan Kolaborasi

- Buat riset kelompok atau bentuk tim dari riset individu. Undang lewat NIM atau email kampus. Undangan masuk di aplikasi.
- Ketua dan anggota aktif berbagi formulir, riwayat revisi, hasil dan ekspor CSV. Ketua mengatur keanggotaan, arsip dan penghapusan.
- Pilih penerima ajakan. Setiap pertukaran menjadi tanggung jawab pribadi dan kontribusi tercatat setelah kedua pihak selesai.

[Coba demo](https://pip0001.github.io/SalingIsi/) · [Panduan dan pembaruan PostgreSQL](https://github.com/Pip0001/SalingIsi/blob/v1.4.0/README.id.md#tim-riset-dan-kolaborasi)

## v1.3.1 — Gmail API

- Server mengirim kode verifikasi dalam format teks dan HTML melalui Gmail API dengan izin `gmail.send`.
- Perintah `npm run gmail:setup` membantu pengelola memberi izin OAuth 2.0 satu kali. Mahasiswa tidak perlu menghubungkan akun Google.
- Konfigurasi Gmail API menggantikan SMTP. Akun yang sudah terverifikasi tetap aktif. Tidak ada migrasi database baru.

Ikuti [panduan pengirim](https://github.com/Pip0001/SalingIsi/blob/v1.3.1/README.id.md#verifikasi-email-kampus) sebelum memperbarui server. Pengujian otomatis memakai simulasi Google. Penerimaan email di PCR masih perlu diuji dengan akun berizin.

## v1.3.0 — Verifikasi email kampus

- Pendaftaran dan login pertama akun lama memerlukan kode sekali pakai. Masa berlaku 10 menit dengan maksimal 5 percobaan. Kirim ulang tersedia setelah 60 detik.
- Sesi lama dibatasi, kode disimpan sebagai hash dan verifikasi terminal terpisah dari verifikasi SMTP.
- Pembaruan keamanan pengolah poster dan pengujian registrasi di layar ponsel.

**Sebelum memperbarui**, cadangkan PostgreSQL, periksa alamat akun lama dan konfigurasikan SMTP. Gunakan `npm ci`, `npm run build` dan `npm start`. Untuk simulasi lokal tanpa SMTP, gunakan `npm start -- --local-mail` dengan database uji.

[Panduan verifikasi](https://github.com/Pip0001/SalingIsi/blob/v1.3.0/README.id.md#verifikasi-email-kampus) · [Demo tanpa email](https://pip0001.github.io/SalingIsi/)

## v1.2.0 — Live Demo

**[Buka SalingIsi](https://pip0001.github.io/SalingIsi/)** langsung dari browser tanpa instalasi atau pendaftaran.

- Gunakan **Ganti peran** untuk mencoba sisi pengirim dan penerima ajakan dalam satu tab.
- Data fiktif tersimpan sementara di PGlite dan kembali ke kondisi awal saat halaman dimuat ulang.
- GitHub Actions menguji isolasi tab, pergantian peran, pengiriman dua jawaban dan reset demo.
- Aplikasi Node.js dan PostgreSQL tetap tersedia untuk penggunaan lokal. Tidak ada migrasi database.

Gunakan data contoh saja. Demo tidak menyediakan akun sungguhan, unggahan poster atau tautan pengumpulan respons lintas perangkat.

[Panduan demo dan deployment](https://github.com/Pip0001/SalingIsi/blob/v1.2.0/docs/deployment.md)

## v1.1.0 — Aksesibilitas, API dan pengujian UI

- Lewati navigasi dengan Tab dan Enter. Escape mengembalikan fokus setelah dialog atau menu profil ditutup.
- Garis fokus lebih kontras, petunjuk pertanyaan terhubung dengan formulir, dan syarat kata sandi tetap terlihat.
- [Referensi API](https://github.com/Pip0001/SalingIsi/blob/v1.1.0/docs/api.md) mencakup sesi, riset, pertukaran, tautan, poster dan contoh JSON yang diuji.
- [Tes Playwright dan axe-core](https://github.com/Pip0001/SalingIsi/blob/v1.1.0/docs/accessibility.md) menjalankan alur pertukaran dua mahasiswa di Chromium dan memeriksa aksesibilitas.

Untuk memperbarui instalasi lokal, jalankan `npm ci`, `npm run build`, lalu `npm start` dengan PostgreSQL aktif. Tidak ada migrasi skema. Instalasi browser hanya diperlukan untuk tes UI.

## v1.0.0 — Portfolio Release

Versi portofolio pertama SalingIsi untuk pengumpulan respons kuesioner dan uji aplikasi mahasiswa.

- Isi riset secara sukarela atau ajak mahasiswa lain bertukar. Jawaban pertukaran terbuka setelah kedua pihak mengirim.
- Buat dan edit formulir, impor pertanyaan Google Forms, pilih beberapa prodi, lalu bagikan tautan riset.
- Pantau tenggat pertukaran, tinjau hasil menurut versi formulir dan unduh CSV.
- Jelajahi tampilan desktop dan ponsel, diagram arsitektur, ERD, serta panduan dalam dua bahasa.

### Mencoba versi ini

Unduh **Source code (zip)** dari rilis ini dan ekstrak. Siapkan Node.js 24 dan Docker Desktop, lalu jalankan dari folder proyek.

```sh
npm ci
npm run db:setup
npm run db:start
npm run build
npm start -- --demo
```

Buka http://127.0.0.1:3000/login dan pilih **Coba akun demo lokal**. Gunakan data fiktif. Versi ini ditujukan untuk evaluasi lokal. Verifikasi kepemilikan email kampus dan demo publik masih dalam rencana.

[Panduan lengkap](https://github.com/Pip0001/SalingIsi/blob/v1.0.0/README.id.md) · [Arsitektur](https://github.com/Pip0001/SalingIsi/blob/v1.0.0/docs/architecture.md) · [ERD](https://github.com/Pip0001/SalingIsi/blob/v1.0.0/docs/database.md)
