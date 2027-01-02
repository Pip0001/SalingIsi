# Uji kegunaan SalingIsi v1.5.0

**Status** — Protokol dan alat siap diuji. Belum ada sesi mahasiswa atau data lapangan. Tes otomatis memakai skenario buatan.

## Persiapan moderator

1. Rekrut 5–8 mahasiswa secara sukarela untuk putaran formatif pertama. Usahakan ada mahasiswa TI dan non-TI, pengguna baru, pemilik riset serta mahasiswa yang hanya ingin membantu. Jumlah ini untuk menemukan masalah awal. Jangan menggeneralisasikan rerata SUS ke seluruh PCR.
2. Siapkan 15–20 menit per orang, satu moderator dan satu peserta. Uji coba prosedurnya sekali dengan rekan sebelum memulai. Pisahkan file latihan dari sesi mahasiswa. Minta izin yang disyaratkan kampus sebelum rekrutmen. Jangan mengaitkan keikutsertaan dengan nilai atau hak memakai aplikasi.
3. Moderator membuka [alat lokal](http://127.0.0.1:3000/evaluasi.html) sesudah build dan start, atau membuka SalingIsi-Evaluasi.html hasil perintah `node scripts/ux-offline.js`. Versi mandiri berjalan tanpa server dan tanpa koneksi untuk pencatatan. Peserta membuka [demo](https://pip0001.github.io/SalingIsi/) di perangkat berbeda. Akses demo daring memerlukan internet. Catat versi demo dan tanggal uji secara terpisah, gunakan versi yang sama dalam satu putaran. Siapkan file contoh impor di perangkat peserta tanpa memperlihatkan langkah melakukan tugas.
4. Gunakan satu tab demo baru sebagai Raka untuk setiap peserta. Jangan muat ulang selama sesi. Pakai data fiktif, tanpa akun kampus dan tanpa otorisasi Google. Alat moderator tidak terhubung ke demo. Pengamatan dan penentuan keberhasilan dilakukan oleh moderator.
5. Tetapkan kode unik P01, P02 dan seterusnya. Berikan kode serta kontak moderator kepada peserta untuk permintaan penghapusan. Bacakan lembar persetujuan di alat. Tidak perlu merekam suara atau layar. Jika peserta menolak atau menarik diri, hentikan sesi dan hapus datanya termasuk salinan yang diunduh. Jangan tulis identitas dalam catatan.

## Pelaksanaan

Bacakan hanya kalimat tugas, tanpa judul, kriteria keberhasilan atau petunjuk menu. Mulai waktu setelah instruksi selesai. Hentikan begitu bukti berhasil muncul, peserta menyerah, atau setelah 180 detik. Gunakan waktu pada perangkat moderator yang tetap aktif. Jangan meminta peserta menjelaskan sambil bekerja jika durasi ingin dibandingkan. Jika peserta buntu, tanyakan “Apa yang kamu harapkan terjadi?” sebelum memberi petunjuk. Catat petunjuk apa pun.

| Tugas | Bukti yang harus diamati |
| --- | --- |
| Cari mitra | Ajakan pertukaran riset LMS kepada Nadia untuk riset AI terkirim. |
| Isi sukarela | Konfirmasi sukses riset e-wallet tanpa mengirim ajakan. |
| Buat riset | Riset individu terbit dengan opsi Ya, Tidak dan Lainnya yang bisa diisi. |
| Undang anggota | Riset LMS sudah menjadi kelompok Lab UX dan undangan Nara tertunda. |
| Impor | Pertanyaan “Di mana kamu belajar?” terlihat di editor setelah impor JSON. Jangan terbitkan. |

**Mandiri** berarti tujuan tercapai tanpa arahan. **Dibantu** berarti tujuan tercapai dengan arahan. **Gagal** berarti tujuan tidak tercapai. **Tidak diuji** hanya untuk tugas yang tidak dijalankan, misalnya perangkat bermasalah. Pisahkan kendala teknis dari masalah antarmuka. Kembalikan demo ke halaman Jelajahi sebelum tugas berikutnya dan tutup dialog terbuka. Jangan memuat ulang kecuali saat memulai peserta baru.

Setelah tugas terakhir serahkan perangkat moderator kepada peserta untuk mengisi SUS tanpa arahan. Peserta boleh melewati seluruh SUS. Tanyakan setelahnya “Bagian mana yang paling membuatmu ragu?”, “Apa yang kamu kira akan terjadi saat memilih tukar?” dan “Kalau satu hal bisa diperbaiki, apa itu?”. Simpan catatan tambahan berkode secara terpisah dengan persetujuan peserta.

## Pengolahan

Unduh satu JSON setiap sesi. Simpan di folder privat di luar repositori, batasi akses pada tim evaluasi dan hapus dalam 30 hari sesuai persetujuan. Tidak ada penghapusan otomatis pada file unduhan. Muat ulang alat sebelum peserta berikut. Pilih semua JSON dalam **Rekap sesi**. Kode ganda ditolak. CSV berisi data per sesi dan catatan, jadi jangan publikasikan CSV atau JSON. Laporkan hasil agregat tanpa kutipan yang dapat mengidentifikasi peserta.

- Keberhasilan mandiri = mandiri dibagi semua percobaan, termasuk gagal dan dibantu. Laporkan hitungan mentah dan jumlah tidak diuji. Median durasi hanya untuk tugas mandiri. Jangan membandingkan waktu tanpa memeriksa kegagalan.
- SUS menggunakan adaptasi bahasa Indonesia untuk uji formatif dari John Brooke (1996), *SUS: A Quick and Dirty Usability Scale*. Redaksi lokal ini belum divalidasi sebagai instrumen penelitian PCR. Untuk penelitian formal, tetapkan versi bahasa yang tervalidasi sebelum pengumpulan.
- Setiap pernyataan diberi nilai 1–5. Butir ganjil menyumbang nilai dikurangi satu, butir genap menyumbang lima dikurangi nilai. Jumlah dikali 2,5 menghasilkan skor 0–100. Laporkan rerata, jumlah SUS lengkap dan jumlah yang dilewati. Skor tidak mewakili persentase pengguna puas. Hindari keputusan produksi hanya dari satu angka.
- Gunakan tabel berikut per putaran. Prioritaskan masalah yang menyebabkan kehilangan data atau risiko privasi, kemudian penghambat tugas inti, baru masalah kosmetik. Uji ulang perubahan dengan peserta baru.

| Alur | Kendala teramati | Jumlah terdampak / mencoba | Dampak | Perbaikan | Hasil uji ulang |
| --- | --- | --- | --- | --- | --- |
| Belum ada data | — | — | — | — | — |

## Uji lapangan terpisah

Gunakan aplikasi dengan server bersama yang diizinkan kampus. Demo Pages terisolasi per tab. Kecepatan mengirim ajakan di demo tidak mengukur waktu memperoleh responden.

Setelah mendapat persetujuan, pilih beberapa pasang riset setara menurut panjang, topik, kriteria prodi dan jam publikasi. Bila memungkinkan acak satu riset per pasangan ke SalingIsi dan satunya ke tautan grup. Gunakan satu kanal per riset selama 24 jam. Samakan kebijakan pengingat dan definisikan respons valid sebelum mulai. Jangan bagikan jawaban mahasiswa ke alat evaluasi.

Catat waktu distribusi awal dan waktu respons valid pertama yang terlihat peneliti, termasuk waktu tunggu pembukaan hasil tukar. Hitung selisih menit. Di menu **Uji lapangan**, masukkan durasi tiap riset, gunakan X jika tidak menerima respons dalam 24 jam. Jangan memakai nol untuk data yang belum masuk. Catat juga riset yang belum selesai observasi di luar analisis. Salin rekap sebelum meninggalkan halaman. Laporkan jumlah yang memperoleh respons, total riset dan median bersyarat per kanal, serta perbedaan sasaran atau jangkauan. Jangan menyimpulkan sebab akibat dari perbandingan deskriptif.

## Contoh undangan

> Halo! Aku sedang menguji kemudahan SalingIsi, aplikasi mahasiswa untuk mencari responden. Aku mencari relawan PCR untuk mencoba lima tugas dengan data fiktif dan memberi masukan sekitar 15–20 menit. Keikutsertaan sukarela, boleh berhenti kapan pun, dan tidak memengaruhi nilai. Kalau tertarik, hubungi aku secara pribadi untuk memilih jadwal.
