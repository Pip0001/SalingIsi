# Roadmap SalingIsi

Catatan ini mengikuti perkembangan proyek. Setiap perubahan fitur atau rilis perlu memperbarui status, bukti pengujian, dan langkah berikutnya di sini. Nomor versi berikutnya masih berupa rencana.

| Versi | Fokus | Status |
| --- | --- | --- |
| 1.0.0 | Portofolio, dokumentasi visual, diagram, CI dan GitHub Release | [Terbit](https://github.com/Pip0001/SalingIsi/releases/tag/v1.0.0) |
| 1.1.0 | Audit aksesibilitas, dokumentasi API dan perluasan tes UI | [Terbit](https://github.com/Pip0001/SalingIsi/releases/tag/v1.1.0) |
| 1.2.0 | Deployment dan demo publik dengan data fiktif terisolasi | [Terbit](https://github.com/Pip0001/SalingIsi/releases/tag/v1.2.0) |
| 1.3.0 | Verifikasi email kampus dan peninjauan keamanan | [Terbit](https://github.com/Pip0001/SalingIsi/releases/tag/v1.3.0) |
| 1.3.1 | Gmail API dan otorisasi pengirim | [Terbit](https://github.com/Pip0001/SalingIsi/releases/tag/v1.3.1) |
| 1.4.0 | Tim Riset, undangan anggota, hak akses dan kontribusi per anggota | [Terbit](https://github.com/Pip0001/SalingIsi/releases/tag/v1.4.0) |
| 1.4.1 | Smart Google Forms Import dengan OAuth baca saja | [Terbit](https://github.com/Pip0001/SalingIsi/releases/tag/v1.4.1) |
| 1.4.2 | Advanced Form Builder, kisi, bagian, isian bebas dan percabangan | [Terbit](https://github.com/Pip0001/SalingIsi/releases/tag/v1.4.2) |
| 1.5.0 | Uji kegunaan bersama mahasiswa, SUS dan evaluasi waktu mencari responden | [Terbit](https://github.com/Pip0001/SalingIsi/releases/tag/v1.5.0) |
| 1.6.0 | Kebijakan privasi, syarat layanan dan kesiapan produksi | Direncanakan |
| 1.7.0 | Deployment produksi dan persiapan verifikasi OAuth | Direncanakan |
| 2.0.0 | Prioritas fitur berdasarkan hasil evaluasi pengguna | Menunggu evaluasi |

## Catatan progres

### v1.0.0 — Portfolio Release

- [x] Tetapkan cakupan rilis dan pisahkan rencana demo publik.
- [x] Dokumentasi, banner, tangkapan layar, ERD dan arsitektur.
- [x] Verifikasi build, PostgreSQL dan GitHub Actions.
- [x] Terbitkan rilis dan periksa tag.

Build lokal berhasil dan 38 tes lulus dengan PostgreSQL. Lima tangkapan layar menggunakan akun demo. [CI di main](https://github.com/Pip0001/SalingIsi/actions/runs/53076949992) lulus, termasuk pemeriksaan aset, build dan simulasi pendaftaran dengan PostgreSQL 16. Tag [v1.0.0](https://github.com/Pip0001/SalingIsi/releases/tag/v1.0.0) terverifikasi pada commit `b7cec3f`.

### Setelah rilis

- Perbarui Checkout dan Setup Node ke v6 pada cabang utama untuk mengatasi peringatan runtime Node.js 20 dari GitHub Actions.
- [Riwayat pemeriksaan CI](https://github.com/Pip0001/SalingIsi/actions/workflows/check-salingisi.yml) mencakup cabang utama dan tag rilis.

### v1.1.0 — Aksesibilitas dan pengujian

- [x] [Audit keyboard, kontras dan label](docs/accessibility.md) serta perbaikan navigasi, dialog dan formulir.
- [x] [Dokumentasi API](docs/api.md) dengan contoh JSON yang diuji pada skema sementara.
- [x] Playwright dan axe-core di CI. Sesi desktop dan ponsel menguji satu pertukaran hingga kedua pemilik menerima hasil.
- [x] Build, pemeriksaan referensi, 39 tes aplikasi dan satu skenario UI lulus lokal.
- [x] [CI utama](https://github.com/Pip0001/SalingIsi/actions/runs/53078927307) lulus. Tag dan rilis v1.1.0 terverifikasi pada commit `6d82491`.
- CI awal gagal memasang Chromium pada Ubuntu 26.04. Runner dipatok ke Ubuntu 24.04 dengan Chrome bawaan.

Pengujian dengan pembaca layar dan browser lain masih terbuka. Berikutnya untuk v1.2.0, siapkan deployment dan pisahkan data demo publik dari data mahasiswa.

### v1.2.0 — Deployment dan live demo

- [x] [Demo publik](https://pip0001.github.io/SalingIsi/) di GitHub Pages dengan PGlite di memori per tab. Aplikasi lokal tetap memakai PostgreSQL terpisah.
- [x] Ganti peran, pertukaran dua arah, reset dan isolasi tab lulus tes browser pada build statis tanpa akses API.
- [x] Build aplikasi utama, 39 tes aplikasi dan skenario antarmuka dua sesi lulus lokal. HTML dan aset PostgreSQL di hosting cocok dengan hasil build.
- [x] [Dokumentasi deployment](docs/deployment.md), pengujian otomatis demo di CI dan pemeriksaan publik manual via Actions.
- [x] [CI aplikasi](https://github.com/Pip0001/SalingIsi/actions/runs/53080869497) dan [tes Chrome pada URL publik](https://github.com/Pip0001/SalingIsi/actions/runs/53080875098) lulus setelah tes mengizinkan pemeriksaan Cloudflare dari domain demo. Tag dan GitHub Release v1.2.0 terverifikasi pada commit `a760b5a`.

### Migrasi demo ke GitHub Pages

- [x] Konfigurasi Pages memakai GitHub Actions. Jalur aset, ilustrasi dan prototipe mengikuti `/SalingIsi/`.
- [x] Workflow menerbitkan build demo setelah tes di main dan memeriksa URL publik dengan Chrome.
- [x] [Deployment dan tes Chrome](https://github.com/Pip0001/SalingIsi/actions/runs/53082897997) lulus pada commit `452bd31`. Ilustrasi dimuat, kedua peran menyelesaikan pertukaran, tab terisolasi dan muat ulang mengembalikan data awal.

Demo hanya menyimpan data sementara per tab. Berikutnya untuk v1.3.0, verifikasi kepemilikan email kampus dan tinjau keamanan aplikasi lengkap.

### v1.3.0 — Verifikasi email kampus dan keamanan

- [x] Registrasi dan login pertama akun lama memerlukan kode email. Sesi lama tidak memberikan akses sebelum verifikasi. Data riset tetap tersimpan.
- [x] SMTP dengan TLS, simulasi terminal khusus loopback, batas percobaan dan pengiriman ulang, serta perlindungan terhadap penggunaan ulang kode.
- [x] Perbarui Sharp untuk pengolahan poster, batasi ukuran permintaan autentikasi dan cegah penyematan halaman ke dalam frame.
- [x] 43 tes PostgreSQL dan logika aplikasi lulus. Playwright menguji registrasi ponsel, akses sebelum dan sesudah verifikasi, serta aksesibilitas. Audit npm tidak melaporkan kerentanan yang diketahui.
- [x] Pengiriman melalui SMTP dengan TLS diuji menggunakan server lokal yang menangkap email tanpa meneruskannya.
- [x] [CI, deployment dan demo publik](https://github.com/Pip0001/SalingIsi/actions/runs/53084252655) lulus. Tag dan GitHub Release v1.3.0 terverifikasi pada commit `20ba47a`.

Pengiriman ke kotak masuk PCR belum diuji. Sebelum penggunaan kampus, atur SMTP, HTTPS, kuota kirim dan uji penerimaan dengan akun berizin. Kepemilikan NIM dan status aktif belum terhubung ke sistem akademik. Berikutnya untuk v1.4.0, uji kegunaan bersama mahasiswa dan ukur SUS.

### v1.3.1 — Integrasi Gmail API

- [x] Ganti SMTP dengan Gmail API dan OAuth 2.0 khusus pengirim. Skrip lokal menggunakan PKCE dan state. Server memperbarui token akses dan mengirim email teks serta HTML.
- [x] Perbarui README Indonesia dan Inggris, arsitektur, panduan migrasi dan perlindungan file kredensial.
- [x] 46 tes aplikasi, dua skenario UI dan demo statis lulus lokal. Simulasi OAuth menguji callback, state, PKCE dan penyimpanan token. Simulasi Gmail menguji MIME, izin, penggunaan ulang token dan kegagalan kuota.
- [x] [CI dan demo publik](https://github.com/Pip0001/SalingIsi/actions/runs/53175278811) lulus. Tag dan GitHub Release v1.3.1 terverifikasi pada commit `508d661`.

Sebelum uji kampus, pengelola perlu mengotorisasi pengirim, memeriksa kebijakan Workspace dan memastikan kode diterima kotak masuk PCR. Berikutnya v1.4.0 untuk Tim Riset. Evaluasi bersama mahasiswa bergeser ke v1.5.0 agar mencakup kolaborasi.

### Setelah v1.3.1 — OTP email

- [x] OTP enam digit, input numerik, tempel kode dan perlindungan HMAC. Kode pemulihan tetap terpisah.
- [x] Build, 46 tes aplikasi dan 2 tes browser lulus lokal, termasuk tempel OTP dengan spasi.
- [ ] Uji pengiriman Gmail ke kotak masuk PCR berizin sebelum penerapan kampus.

### Sebelum v1.4.0 — Lupa kata sandi melalui OTP email

- [x] Hentikan penerbitan dan penggunaan kode pemulihan. Pendaftaran langsung membuka sesi setelah OTP benar.
- [x] Terima email kampus atau NIM dan kirim OTP reset ke alamat tersimpan. Pisahkan kode reset dari verifikasi akun. Cabut seluruh sesi setelah kata sandi diganti.
- [x] Build, 47 tes aplikasi dan dua tes browser lulus lokal. Skenario ponsel mencakup daftar, reset, pencabutan sesi dan login ulang.
- [x] Pengguna mengonfirmasi OTP reset berhasil diterima melalui email PCR.

### v1.4.0 — Tim Riset dan Kolaborasi

- [x] Buat riset kelompok atau bentuk tim dari riset individu. Pembaruan skema PostgreSQL saat server dijalankan mempertahankan riset lama sebagai riset individu.
- [x] Ketua mengundang lewat NIM atau email kampus, mengelola anggota, memindahkan kepemimpinan, mengarsipkan dan menghapus riset. Anggota aktif dapat menyunting formulir, melihat hasil dan mengekspor CSV.
- [x] Pertukaran menjadi tanggung jawab pribadi. Sistem mencegah pengisian riset sendiri dan pertukaran sesama anggota tim. Riwayat dan kontribusi dapat dilihat di tim.
- [x] Build aplikasi dan demo, 52 tes lokal, dua tes UI dan satu tes browser demo lulus dengan data uji.
- [x] [CI dan demo publik](https://github.com/Pip0001/SalingIsi/actions/runs/53223968981) lulus. Tag dan GitHub Release v1.4.0 terverifikasi pada commit d79e06c.

Undangan tampil di aplikasi. Demo Pages menyimulasikan anggota dengan pergantian peran dalam satu tab. Berikutnya v1.5.0 untuk menguji alur bersama mahasiswa, mengukur SUS dan waktu mencari responden.

### v1.4.1 — Smart Google Forms Import

- [x] Hubungkan akun editor lewat Google Identity Services dan baca satu formulir dari Google Forms API. Klien Web terpisah dari pengirim OTP.
- [x] Pratinjau, peringatan konversi, gabung atau ganti draf, batas 60 pertanyaan dan jalur cadangan Apps Script JSON di aplikasi lengkap maupun demo (khusus JSON di Pages).
- [x] Build aplikasi dan demo, 55 tes aplikasi, tiga tes UI termasuk simulasi OAuth di ponsel dan satu tes demo lulus lokal. Simulasi mencakup penolakan akses, pembatalan, batas gabungan serta penggantian draf.
- [x] [CI dan demo publik](https://github.com/Pip0001/SalingIsi/actions/runs/53227632667) lulus. Tag dan GitHub Release v1.4.1 terverifikasi pada commit 1456431.
- [x] Pengguna mengonfirmasi impor OAuth berhasil sesudah akun PCR didaftarkan sebagai Test user.

Berikutnya v1.5.0 untuk mengevaluasi pengalaman pengguna bersama mahasiswa, termasuk kemudahan impor.

### v1.4.2 — Advanced Form Builder

- [x] Kisi tunggal dan jamak, pemisah bagian, Lainnya dengan teks bebas dan rute berdasarkan pilihan tunggal atau dropdown. Pratinjau, isian dan server memakai aturan jalur yang sama.
- [x] Impor API mempertahankan struktur yang didukung. Ekspor CSV memisahkan setiap baris kisi. Tampilan per versi tetap tersedia.
- [x] Build aplikasi dan demo, 59 tes aplikasi, empat tes UI dan satu tes demo lokal lulus. Uji Chrome mencakup editor ponsel, pergantian jalur, pengiriman sukarela akun kedua, hasil dan isi CSV.
- [x] [CI dan demo publik](https://github.com/Pip0001/SalingIsi/actions/runs/53236973527) lulus. Tag dan GitHub Release v1.4.2 terverifikasi pada commit f9b7df0.
- [ ] Coba impor formulir bercabang milik akun PCR. Konversi v1.4.2 diuji dengan data simulasi. JSON memerlukan pengaturan ulang rute.

Batas saat ini satu pertanyaan bercabang per bagian, tanpa rute mundur. Lanjutkan v1.5.0 dengan pengujian mahasiswa, SUS dan pengukuran waktu mencari responden.

### v1.5.0 — Open Usability Testing

- [x] [Uji terbuka](docs/open-testing.md) di Pages tanpa login. Lima tugas dengan panduan, pencatatan durasi dan bantuan, SEQ, SUS, masukan serta penghapusan mandiri.
- [x] Supabase Singapura, RLS, validasi, batas global, rekap pengelola, filter kelompok, CSV dan pembersihan setiap jam setelah 30 hari.
- [x] Pengiriman sintetis via REST Supabase, percobaan ulang, hapus dengan kode dan penolakan akses laporan anonim berhasil. Data uji telah dihapus. Tes Chrome untuk alur lima tugas dan dashboard menggunakan respons simulasi.
- [x] [CI dan demo publik](https://github.com/Pip0001/SalingIsi/actions/runs/53274892937) lulus. Tag dan GitHub Release v1.5.0 terverifikasi pada commit 5105c6d. Konfigurasi Pages cocok dengan Supabase.
- [x] Pengelola mengonfirmasi login. Dashboard menampilkan detail sesi anonim dan mengizinkan admin menghapus satu sesi berdasarkan ID dan waktu. Tes PGlite dan Chrome dengan data simulasi lulus, termasuk pembatalan serta penolakan akses. Migrasi Supabase terpasang dan hak akses diperiksa tanpa menghapus sesi publik.
- [x] Tambah pilihan hingga 100 sesi dengan konfirmasi daftar dan penghapusan dalam satu transaksi. Build demo, tes PGlite dan Chrome seluler dengan data simulasi lulus. Migrasi dan izin Supabase diperiksa tanpa menghapus data peserta. Uji penghapusan langsung di dashboard publik belum dilakukan.
- [x] Rapikan pilihan dan persetujuan di halaman awal pengujian. Build demo dan tes Chrome lokal lulus pada lebar 320, 390 dan 1440 piksel. Periksa kembali pada perangkat peserta saat pilot.
- [x] Rapikan kotak centang editor dan pindahkan panduan ke bawah header. Lima tugas, SEQ, SUS dan layar selesai lulus di Chromium pada lebar 320, 390, 1366 dan 1440 piksel dengan data simulasi. Uji keluar, lewati, menyerah dan kirim ulang lulus pada 390 dan 1366 piksel. Tes otomatis mencakup alur peserta di HP dan laptop. Perangkat fisik dan browser dalam aplikasi media sosial belum diuji.
- [ ] Lakukan pilot dan periksa rekap. Belum ada data mahasiswa saat persiapan. Analisis terpisah per kelompok peserta. Siapkan kebijakan privasi dan kesiapan produksi pada v1.6.0.

#### Pengujian dengan moderator

- [x] [Protokol moderator dan undangan](docs/usability.md), lima tugas, persetujuan, durasi, catatan, SUS dan rekap lokal JSON/CSV.
- [x] Pisahkan waktu mengirim ajakan dari waktu memperoleh respons pertama pada uji lapangan 24 jam. Catat riset tanpa respons.
- [x] Build aplikasi dan demo, 61 tes aplikasi, 5 tes UI dan satu tes demo lokal lulus. Skenario sintetis mencakup persetujuan, SUS, perhitungan median, kode ganda dan ekspor. Tabel rekap bisa difokuskan dengan keyboard setelah temuan axe.
- [ ] Lakukan uji coba prosedur, lalu rekrut 5–8 mahasiswa sukarela. Belum ada data peserta. Uji JSON tidak mencakup otorisasi Google.
- [ ] Ringkas masalah per alur, uji ulang perbaikan dan jalankan pembandingan kanal dengan izin kampus. Evaluasi kesiapan produksi setelah hasil tersedia.
