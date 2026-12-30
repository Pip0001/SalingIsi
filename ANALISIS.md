# SalingIsi — Analisis produk dan rancangan pengalaman

## Masalah mahasiswa

Di grup kelas, ajakan riset cepat tertutup pesan lain. Calon responden perlu membuka beberapa tautan untuk mengetahui durasi, topik, dan kecocokan. Saat dua mahasiswa sepakat saling membantu, orang yang menyelesaikan tugas lebih dulu sulit memastikan pasangannya akan membalas.

SalingIsi mengumpulkan riset dalam satu katalog kampus. Setiap ajakan menghubungkan dua riset tertentu. Masing-masing pihak dapat membandingkan beban kerja sebelum menerima, melihat giliran pengisian, dan memperoleh hasil ketika komitmen keduanya terpenuhi.

## Tinjauan layanan sejenis

Perbandingan ini menggunakan halaman produk, bantuan, dan katalog publik yang bisa ditinjau. Cakupannya delapan layanan dengan fungsi yang saling melengkapi. Observasi terbatas pada informasi publik, tanpa pengujian akun berbayar. Kolom terakhir merupakan keputusan desain SalingIsi.

| Layanan dan sumber | Proses bisnis yang terlihat | Pola antarmuka dan penerapan |
| --- | --- | --- |
| [SurveySwap](https://surveyswap.io/free-survey-exchange) dan [katalog](https://surveyswap.io/exchange) | Peserta mengisi survei untuk mendapatkan Karma, lalu memakai Karma agar risetnya memperoleh responden. | Katalog menyediakan pencarian dan penyaring durasi. SalingIsi mengadopsi keduanya. Dua pemilik riset saling memilih dalam satu ajakan langsung. |
| [PollPool](https://www.poll-pool.com/) | Mahasiswa membagikan tautan, mengisi survei peserta lain, lalu memperoleh responden. Lama survei diperhitungkan saat membandingkan upaya. | Penjelasan bertahap memudahkan pengguna baru. SalingIsi memperlihatkan estimasi menit dari kedua riset sebelum sepakat. |
| [Prolific](https://www.prolific.com/participants) | Partisipan memilih studi yang sesuai dengan profil. Waktu dan imbalan terlihat sebelum mulai. | Durasi terlihat di kartu. Kelayakan prodi diperiksa di kedua arah. Imbalan di sini adalah satu respons untuk riset sendiri. |
| [Jakpat](https://business.jakpat.net/) | Layanan riset Indonesia menawarkan panel responden, penentuan sasaran, dan jalur riset akademik. | Pembedaan kebutuhan peneliti dan responden menginspirasi navigasi Jelajahi dan Riset Saya. Filter prodi memberi konteks untuk satu kampus. |
| [Maze](https://maze.co/features/prototype-testing/) | Pengujian prototipe mengumpulkan informasi tentang kemudahan penggunaan sebelum produk dirilis. | Tugas uji dijelaskan sebelum tautan dibuka. Peserta melaporkan keberhasilan, menilai kemudahan, dan menulis saran. |
| [SurveyHero](https://www.surveyhero.com/) | Peneliti membuat pertanyaan, menyebar survei, meninjau respons dan mengunduh hasil. | Pembuat formulir dipisah menjadi detail, pertanyaan, dan tinjauan. Hasil tersedia sebagai ringkasan, respons individual, dan CSV. |
| [Survicate](https://survicate.com/) | Pengumpulan umpan balik dan analisis hasil dipusatkan dalam satu produk. | Hasil terstruktur dan komentar bebas berada di halaman riset yang sama. Grafik hanya digunakan untuk pilihan dan skala. |
| [SurveyFriends](https://www.surveyfriends.co.uk/) | Profil membantu peserta mendapatkan survei yang relevan dan memperoleh poin yang dapat ditukar dengan hadiah. | Identitas prodi membuat kriteria lebih mudah dinilai. Status ajakan dan progres target menunjukkan manfaat konkret dari partisipasi. |

## Keputusan model pertukaran

Pertukaran langsung membuat komitmen kedua pihak mudah dipahami. Setiap respons membutuhkan satu jawaban balasan. Karena durasi dua riset bisa berbeda, calon pasangan melihat estimasi waktu sebelum memutuskan. Mereka bebas menolak. Model ini paling cocok untuk riset yang aktif bersamaan dan memiliki kriteria responden yang saling cocok.

Kelemahannya adalah waktu tunggu dan kemungkinan sampel bias ke mahasiswa yang juga punya riset. Sampel sukarela seperti ini tidak otomatis mewakili populasi kampus. Jika pasangan berhenti merespons, peserta dapat membatalkan agar kuota kembali tersedia. Upaya pengisian yang sudah dikeluarkan tidak bisa dikembalikan.

## Alur dan aturan server

| Tahap | Tindakan | Dampak yang bisa diamati |
| --- | --- | --- |
| Terbit | Mahasiswa menentukan tujuan, syarat, pertanyaan, target, dan jika perlu tugas uji. | Riset tampil untuk mahasiswa lain yang memenuhi syarat. |
| Ajakan | Pengirim memilih satu riset sendiri dan satu riset pasangan. | Penerima mendapat notifikasi. Pada tahap ini kuota belum dicadangkan. |
| Konfirmasi | Penerima menerima atau menolak. Pengirim dapat menarik ajakan. | Penerimaan menahan satu slot pada tiap riset dalam satu transaksi SQLite. Ajakan lain yang tidak lagi memenuhi syarat dibatalkan. |
| Pengisian | Masing-masing membaca instruksi, mengisi semua pertanyaan, dan menyetujui partisipasi. | Server memeriksa kewenangan dan isian. Setelah satu orang mengirim, pasangan hanya melihat status pengisian. |
| Selesai | Orang kedua mengirim jawaban yang valid. | Satu respons ditambahkan ke masing-masing riset. Pemilik hanya menerima isi jawaban untuk riset miliknya. |
| Batal | Salah satu peserta membatalkan sebelum selesai. | Kedua kuota dilepas. Isi jawaban yang masih terkunci dihapus dari catatan pertukaran. |
| Jeda | Pemilik menjeda riset. | Ajakan tertunda ditutup. Pertukaran aktif dapat dilanjutkan, dan data yang sudah selesai tetap ada. |

Server menolak pertukaran dengan diri sendiri dan pengisian ulang survei yang sama oleh orang yang sama, termasuk melalui ajakan berkebalikan. Pengguna tidak bisa mengirim dua jawaban untuk satu pertukaran. Status selesai bersifat final.

## Pilihan UI dan UX yang bisa diperiksa

- **Visibilitas status.** Angka pada Pertukaran menunjukkan ajakan masuk dan isian yang menunggu tindakan pengguna. Label status, penanda jumlah respons, dan pesan setelah pengiriman membedakan langkah yang sudah selesai dan yang masih perlu dilakukan.
- **Pengenalan dan konsistensi.** Ikon, warna, dan teks membedakan kuesioner dan uji aplikasi. Kartu memperlihatkan peneliti, prodi, estimasi waktu, dan progres tanpa membuka tautan.
- **Pengungkapan bertahap.** Detail riset muncul saat dipilih. Pembuat riset membagi pekerjaan menjadi tiga langkah. Tombol Cara Kerja dan petunjuk saat kursor diarahkan atau fokus keyboard berpindah memberi bantuan sesuai kebutuhan.
- **Pencegahan kesalahan.** Target dibatasi berdasarkan prodi. Tinjauan tersedia sebelum terbit. Konfirmasi diperlukan sebelum membatalkan pertukaran, meninggalkan isian, atau menjeda riset.
- **Aksesibilitas.** Dialog bawaan peramban, fokus keyboard yang terlihat, tombol berlabel, kontras teks, dan opsi pengurangan animasi membantu navigasi. Pada ponsel, navigasi pindah ke bawah dan kartu menjadi satu kolom.

## Pilihan teknis

React menyatukan komponen yang berulang, terutama kartu, formulir dinamis, dialog, dan status pertukaran. Vite menghasilkan berkas statis yang disertakan dalam ZIP. Node.js melayani API dan antarmuka pada satu alamat. SQLite mendukung transaksi pertukaran serta penyimpanan lokal tanpa proses database terpisah. Gambar WebP, ikon, dan font ikut dikemas agar tampilan konsisten saat luring.

## Sebelum uji lapangan

1. Ganti pemilih akun dengan autentikasi kampus dan verifikasi NIM serta prodi. Batasi akses ke data pribadi dan sediakan mekanisme penghapusan data.
2. Tetapkan dasar persetujuan, durasi penyimpanan, akses peneliti, prosedur penarikan partisipasi, dan aturan tinjauan etik kampus. Pisahkan identitas dari respons jika riset perlu anonim.
3. Siapkan mekanisme pelaporan tautan berbahaya, respons asal-asalan, pihak yang tidak merespons, serta alur penanganannya. Aktivitas pada tautan luar masih dilaporkan sendiri oleh peserta.
4. Ukur waktu sampai ajakan diterima, rasio pertukaran selesai terhadap yang diterima, pembatalan setelah satu jawaban, dan perbedaan waktu isi kedua riset. Tinjau juga sebaran prodi dan kualitas jawaban sebelum memperluas penggunaan.
