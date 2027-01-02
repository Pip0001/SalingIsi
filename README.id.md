# SalingIsi

**[Coba demo di GitHub Pages](https://pip0001.github.io/SalingIsi/)** · [Panduan demo dan deployment](docs/deployment.md)

Langsung coba sebagai Raka tanpa mendaftar. Kirim ajakan untuk riset AI milik Nadia, lalu pilih **Ganti peran → Nadia Putri** dan buka **Pertukaran**. Setelah Nadia mengisi, kembali ke Raka untuk menyelesaikan pertukaran.

Gunakan data fiktif saja. Data demo terpisah per tab dan hilang saat halaman dimuat ulang. Akun sebenarnya, unggahan poster dan tautan riset lintas perangkat tersedia di aplikasi lengkap.

[English overview](README.md) · [Arsitektur](docs/architecture.md) · [ERD](docs/database.md) · [Roadmap](ROADMAP.md)

SalingIsi membantu mahasiswa satu kampus mencari responden untuk kuesioner dan uji aplikasi. Kamu bisa langsung membantu secara sukarela, bahkan saat belum punya riset sendiri.

## Pengujian terbuka

[Ikuti pengujian](https://pip0001.github.io/SalingIsi/#pengujian) · [Rekap pengelola](https://pip0001.github.io/SalingIsi/#rekap-ux) · [Panduan, privasi dan contoh undangan](docs/open-testing.md)

Peserta mencoba lima tugas mandiri tanpa akun. Panel memeriksa hasil, waktu dan bantuan. Penilaian SEQ per tugas, SUS dan masukan opsional dikirim ke Supabase setelah peserta menekan Kirim. Respons riset demo tetap di tab. Simpan kode privat untuk penghapusan. Pengelola terverifikasi bisa memfilter kelompok dan mengekspor CSV untuk 30 hari terakhir.

Buka **Detail per sesi** untuk mencari ID, mencocokkan waktu WIB, meninjau tugas dan jawaban SUS, atau menghapus hingga 100 sesi terpilih sekaligus setelah memeriksa daftar dan mengonfirmasi penghapusan permanen. File CSV lama tetap tersimpan di perangkat.

## Evaluasi dengan moderator

Buka [alat moderator](http://127.0.0.1:3000/evaluasi.html) di aplikasi lengkap atau jalankan `node scripts/ux-offline.js` untuk membuat `SalingIsi-Evaluasi.html` mandiri. Ikuti [protokol dan contoh undangan](docs/usability.md). Catat lima tugas dan SUS, unduh JSON tiap sesi, lalu pilih file secara bersama di Rekap sesi. Simpan hasil di luar repositori. Uji lapangan 24 jam dilakukan terpisah. Belum ada data mahasiswa.

## Aksesibilitas dan pengujian v1.1.0

Tekan **Tab** lalu **Enter** untuk melewati navigasi. Gunakan **Escape** untuk menutup menu profil atau dialog tanpa perubahan dan kembali ke pemicu. Petunjuk pertanyaan terhubung ke kelompok jawaban dan syarat panjang kata sandi baru tetap terlihat.

Setelah menyiapkan PostgreSQL, menjalankan `npm ci` dan `npm run build`, instal Chromium untuk pengujian dengan `npx playwright install chromium --only-shell`. Jalankan `npm run test:ui` untuk menguji pertukaran dua akun dan pemeriksaan axe-core. Pengguna aplikasi tidak perlu menginstal browser pengujian.

[Referensi API dan contoh JSON](docs/api.md) · [Hasil audit dan batas pengujian](docs/accessibility.md)

## Tampilan Bento dan Claymorphism

Halaman **Masuk**, **Daftar**, dan **Lupa Kata Sandi** memakai ilustrasi 3D dari Jelajahi Riset. Panel masuk berwarna mint, panel pendaftaran berwarna lavender, dan panel pemulihan akun berwarna peach dengan ikon kunci dan perisai. Di desktop, ilustrasi berada di samping formulir. Di ponsel, ilustrasi tampil di atasnya dan kolom pendaftaran tersusun dalam satu lajur.

Di **Jelajahi**, gunakan **Buat Riset** untuk membuat formulir atau tombol **?** untuk membaca panduan. Dua kartu ringkasan terhubung ke data akunmu.

- **Pertukaran aktif** menampilkan jumlah pertukaran yang sedang berjalan dan berapa yang masih perlu kamu isi. Pilih kartu untuk membuka Pertukaran.
- **Progres riset** membandingkan total respons dengan total target semua riset di luar arsip, termasuk yang sudah selesai. Pilih kartu untuk membuka Riset Saya. Tanda **—** berarti belum ada target yang bisa dihitung.

Warna mint dan lavender, ikon timbul, serta tombol hijau digunakan dari halaman masuk hingga formulir dan hasil riset. Di ponsel, navigasi utama berada di bagian bawah layar.

## Dua cara berpartisipasi

| Pilihan di Jelajahi atau tautan riset | Kapan digunakan | Kapan peneliti melihat jawaban |
| --- | --- | --- |
| **Isi Sukarela** | Kamu ingin membantu tanpa meminta isian balik. | Segera setelah kamu mengirim jawaban. |
| **Ajak Tukar** | Kamu punya riset sendiri dan ingin saling mengisi dengan pasangan. | Setelah keduanya mengirim jawaban. |

Keduanya mengikuti syarat prodi dan memakai kuota responden yang sama. Setiap akun hanya bisa mengisi satu kali per riset. Jika sudah ada ajakan yang tertunda atau pertukaran aktif, buka **Pertukaran** untuk menanganinya terlebih dahulu. Slot yang dicadangkan untuk pertukaran aktif tetap tersedia bagi pasangan itu.

## Fitur

- **Editor formulir** dengan 13 tipe jawaban. Tambahkan petunjuk, tandai pertanyaan wajib, duplikasikan pertanyaan, atau ubah urutannya.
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

## Menjelajahi banyak riset

Di **Jelajahi** dan **Tersimpan**, pilih **Kartu** untuk melihat poster atau ikon sesuai topik. Pilih **Daftar** untuk membandingkan riset tanpa sampul. Klik judul untuk membuka detail lengkap.

Setiap halaman menampilkan hingga sembilan riset. Nomor halaman di bawah daftar mempertahankan filter dan urutan. Mengubah pencarian, filter atau urutan mengembalikan tampilan ke halaman pertama. Riset prioritas tetap muncul lebih dulu di Jelajahi.

## Mengelola Riset Saya

Pilih **Kartu** untuk melihat sampul atau **Daftar** untuk membandingkan progres. Cari judul atau kategori, pilih jenis riset lalu gunakan filter status. **Semua** mencakup arsip. Angka pada tiap status mengikuti pencarian dan jenis yang dipilih. **Kuota terisi** berarti sebagian slot masih dipakai oleh pertukaran aktif, sedangkan **Selesai** berarti target respons sudah tercapai.

Urutkan berdasarkan waktu terbit, jumlah respons, progres terendah atau jumlah pertukaran aktif. Setiap halaman berisi maksimal sembilan riset. Gunakan **Lihat Hasil**, **Edit**, atau ikon tautan untuk menyalin tautan riset. Menu **⋯** berisi opsi arsipkan, aktifkan kembali atau hapus sesuai status riset.

## Tim Riset dan kolaborasi

Satu tim mengelola satu riset. Riset yang sudah ada tetap individu sampai pemilik memilih **⋯ → Bentuk Tim**. Formulir, tautan dan respons lama tetap tersedia. Beri tahu responden siapa yang dapat melihat data dan pastikan izin mereka mencakup anggota baru sebelum membagikan hasil.

1. Di **Riset Saya → Buat Riset**, pilih **Kelompok**, isi nama tim dan, jika diinginkan, masukkan NIM atau email kampus anggota pertama. Gunakan akun yang sudah terdaftar. Setelah terbit, buka **Kelola Tim** untuk mengundang anggota lain satu per satu.
2. Undangan muncul di notifikasi dan **Riset Saya → Undangan**. Pilih **Terima undangan** atau **Tolak**. Selama menunggu, calon anggota belum dapat mengedit atau membuka hasil. Ketua dapat membatalkan undangan.
3. Gunakan filter **Individu**, **Kelompok** atau **Undangan**. Cari nama tim atau judul riset. Buka nama tim untuk memeriksa daftar anggota, tugas terbuka, kontribusi dan 30 aktivitas terbaru, termasuk siapa yang menyimpan revisi formulir.
4. Di **Jelajahi → Ajak Tukar**, pilih penerima ajakan dari tim tujuan dan riset yang ingin ditawarkan. Pada tautan bersama, pilih kombinasi riset dan nama penerima yang tersedia. Hanya mahasiswa yang dituju yang dapat menerima. Kriteria program studi berlaku bagi kedua orang yang bertukar.

| Tindakan | Ketua | Anggota aktif |
| --- | --- | --- |
| Edit formulir, lihat hasil semua versi, unduh CSV dan salin tautan | Ya | Ya |
| Mengirim dan menerima ajakan pribadi | Ya | Ya |
| Mengundang, mengeluarkan anggota dan mengalihkan jabatan | Ya | Tidak |
| Mengarsipkan, mengaktifkan kembali dan menghapus | Ya | Tidak |

**Kontribusi.** Satu pertukaran selesai menambah satu respons untuk riset tim dan satu kontribusi bagi anggota yang melakukannya. Respons sukarela menambah total tanpa dikreditkan ke anggota tertentu. Jawaban pertama tetap terkunci untuk seluruh tim sampai kedua pihak mengirim. Akun anggota tidak bisa mengisi riset tim sendiri atau bertukar dengan rekan satu tim. Respons tamu bergantung pada cookie browser sehingga identitas lintas perangkat tidak dapat dipastikan.

**Keluar dari tim.** Tutup ajakan tertunda dan selesaikan pertukaran aktif untuk riset tersebut terlebih dahulu. Ketua harus memilih **Jadikan ketua** pada anggota lain sebelum keluar. Mantan anggota kehilangan akses pengelolaan dan hasil, sedangkan kontribusi yang selesai tetap dihitung. Salinan CSV yang sudah diunduh tidak dapat ditarik kembali.

**Coba di [demo](https://pip0001.github.io/SalingIsi/).** Sebagai Raka buka **Riset Saya → ⋯ → Bentuk Tim**, beri nama dan pilih Nara Wijaya. Gunakan **Ganti peran** ke Nara pada tab yang sama, buka **Riset Saya → Undangan** dan terima. Akun demo hanya dapat mengundang sesama akun demo. Muat ulang untuk menghapus simulasi.

**Pembaruan server.** Cadangkan PostgreSQL, jalankan `npm ci`, `npm run build` dan `npm start`. Saat mulai, server menambahkan kolom nama tim serta tabel keanggotaan dan aktivitas. Gunakan konfigurasi Gmail dan OTP yang sudah ada.

## Kategori dan filter riset

Di langkah **Detail**, centang satu atau beberapa kategori untuk kuesioner atau uji aplikasi, termasuk hasil impor Google Forms. Centang **Teknologi** untuk membuka 25 bidang dalam lima kelompok. Kamu bisa menggabungkan **Pendidikan**, **Kesehatan**, **Machine Learning** dan **Aplikasi Mobile** dalam satu riset. Biarkan bidang kosong untuk Teknologi umum. Pilihan tampil di kartu, detail, tautan dan formulir pengisian.

Di **Jelajahi** atau **Tersimpan**, buka **Filter → Kategori riset**, centang beberapa kategori atau bidang lalu pilih **Terapkan Filter**. Riset muncul jika cocok dengan **minimal satu pilihan** dan memenuhi filter lain seperti jenis, durasi, prodi atau kata kunci. Tekan × pada satu pilihan untuk melepasnya. **Kosongkan kategori** menghapus pilihan topik saja.

Filter **Teknologi** tanpa pilihan bidang mencakup semua bidang dan riset Teknologi umum. Centang satu atau beberapa bidang untuk mempersempit bagian Teknologi. Melepas centang Teknologi juga menghapus semua pilihan bidangnya. Pencarian kata “teknologi” mencakup semua bidang tersebut.

Riset dengan satu kategori tetap mempertahankan pilihan sebelumnya. Riset lama tanpa kategori masuk ke **Lainnya**, kecuali contoh demo yang sudah dikenali. Pemilik bisa menggantinya melalui **Riset Saya → Edit**. Mengubah kategori saja tidak membuat versi pertanyaan baru atau mengubah jawaban lama. Pilihan kategori ada di `shared/topics.js`.

## Poster riset

Di **Riset Saya → Buat Riset** atau **Edit Riset**, buka langkah **Detail** dan pilih **Pilih poster**. Unggah JPG, PNG atau WebP statis hingga 5 MB dan 25 megapiksel. Rasio 16:9 paling pas untuk kartu. Poster vertikal tetap ditampilkan utuh. Periksa pratinjau, lalu terbitkan atau simpan perubahan.

Poster bersifat opsional. Gunakan **Ganti poster** atau **Hapus poster** untuk mengubahnya tanpa membuat versi pertanyaan baru. Poster muncul di Jelajahi, Tersimpan, Riset Saya dan tautan riset. Klik poster di detail riset untuk membuka ukuran penuh. Siapa pun yang memiliki URL gambar bisa membukanya, jadi hindari informasi pribadi.

Setelah memperbarui kode, jalankan `npm ci` untuk memasang Sharp, lalu `npm run build` dan `npm start`. Server membuat tabel PostgreSQL `study_posters` otomatis. Gambar dikonversi menjadi WebP dengan sisi terpanjang hingga 1920 piksel dan gambar kecil hingga 720 piksel. Saat poster diganti atau riset dihapus, server menghapus gambar lama.

## Memilih responden dan mengedit riset

Di **Riset Saya → Buat Riset → Detail**, centang satu atau beberapa program studi. Mahasiswa yang berasal dari salah satu prodi tersebut dapat mengisi. Pilih **Semua program studi** untuk membuka riset bagi seluruh prodi. Aturan ini berlaku di Jelajahi, tautan sukarela, dan kedua sisi pertukaran.

Pilih **Riset Saya → Edit** untuk mengubah detail, prodi, kuota, pertanyaan atau tugas uji aplikasi. Tinjau formulir lalu klik **Simpan Perubahan**. Tautan dan status arsip tetap sama.

- Target tidak boleh lebih kecil dari jumlah jawaban yang sudah diterima ditambah slot pertukaran aktif. Prodi pasangan aktif harus tetap disertakan. Ajakan tertunda yang tidak lagi memenuhi syarat akan dibatalkan.
- Perubahan pertanyaan, tipe riset, tautan aplikasi atau tugas membuat versi baru. Responden yang masih membuka formulir lama perlu membukanya kembali. Setiap mahasiswa tetap hanya bisa mengirim satu respons per riset.
- Di **Lihat Hasil**, pilih versi untuk melihat ringkasan, jawaban dan CSV dengan pertanyaan yang sesuai. Progres responden dihitung dari seluruh versi. Formulir lama yang hanya menargetkan satu prodi tetap didukung.
- Saat server dijalankan, tabel PostgreSQL `study_forms` dibuat otomatis. Gunakan database yang sama agar tautan dan jawaban sebelumnya tetap tersedia.

## Arsip dan penghapusan riset

Di **Riset Saya**, pilih **⋯ → Arsipkan** untuk menghentikan pengumpulan respons baru. Riset hilang dari Jelajahi dan tautannya berhenti menerima respons. Ajakan yang belum diterima dibatalkan. Formulir, hasil setiap versi dan pertukaran aktif tetap tersedia. Buka **Arsip → ⋯ → Aktifkan** untuk menggunakan kembali tautan yang sama jika kuota masih tersedia.

**⋯ → Hapus riset** hanya tersedia bagi pemilik individu atau ketua tim. Jika masih ada pertukaran aktif, dialog mengarahkanmu ke **Pertukaran**. Selesaikan semua pertukaran, sepakati pembatalan dengan setiap pasangan, atau tunggu hingga tenggat berakhir. Aturan ini juga berlaku untuk riset yang diarsipkan.

1. Periksa judul, jumlah respons dan ajakan tertunda di dialog **Hapus**.
2. Unduh CSV untuk setiap versi yang ingin disimpan. Pilih **Batal** atau tekan Esc untuk kembali.
3. Pilih **Ya, hapus riset** untuk menghapus formulir dan semua jawabannya secara permanen. Tautan berhenti berfungsi, riset hilang dari daftar tersimpan dan pasangan mendapat notifikasi jika ajakan tertunda dibatalkan. Hasil yang sudah diterima pasangan untuk risetnya sendiri tetap tersedia beserta riwayat pertukaran.

### Tenggat dan pengingat pertukaran

- Setelah ajakan diterima, kedua pihak punya **72 jam** untuk mengisi. Lihat sisa waktu di **Pertukaran → Berlangsung** dan tanggal batas di detail pertukaran. Pengingat di menu notifikasi dikirim sekali kepada pihak yang belum mengisi saat tersisa 24 jam.
- Pilih **Ajukan pembatalan** untuk meminta persetujuan pasangan. Pasangan bisa memilih **Setujui pembatalan** atau **Tolak pembatalan** dalam **24 jam**. Tenggat awal tetap berlaku jika lebih dekat. Pasangan mendapat pengingat saat batas tanggapan tersisa maksimal 6 jam.
- Selama menunggu, kedua slot tetap terpakai. Jika pasangan menolak atau salah satu pihak mengirim jawaban, permintaan ditutup dan pertukaran dilanjutkan dengan tenggat semula. Jika pasangan menyetujui, jawaban terkunci dihapus dan kedua slot dilepas.
- Tanpa tanggapan hingga batas pembatalan, pertukaran otomatis dibatalkan. Jika batas pengisian lebih dulu tercapai, statusnya **Kedaluwarsa**. Kedua pihak mendapat notifikasi, slot dilepas dan jawaban terkunci dihapus tanpa dibagikan. Lihat **Pertukaran → Riwayat**. Riset dapat dihapus setelah semua pertukaran aktif berakhir.

### Prioritas riset

Jika waktu habis dan hanya satu pihak sudah mengirim jawaban, riset milik pengisi mendapat **24 jam prioritas**. Ini juga berlaku untuk pembatalan otomatis tanpa tanggapan. Pembatalan atas kesepakatan bersama dan pertukaran tanpa jawaban tidak memberi prioritas.

Kartu **Prioritas** tampil lebih dulu di Jelajahi bagi responden yang memenuhi syarat. Filter pencarian, prodi dan kuota tetap berlaku. Cek waktu berakhir di **Riset Saya**. Setiap kompensasi menambah 24 jam. Saat riset diarsipkan, sisa prioritas disimpan hingga diaktifkan kembali.

Server memeriksa tenggat setiap menit dan saat dijalankan kembali. Notifikasi tersedia di aplikasi. Gunakan database PostgreSQL yang sama. Saat pembaruan pertama, server menambahkan kolom otomatis dan memberi pertukaran aktif lama 72 jam serta permintaan pembatalan lama 24 jam sejak migrasi. Restart berikutnya mempertahankan tenggat tersebut.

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

Untuk akses dari jaringan berbeda, gunakan server dengan HTTPS, set `COOKIE_SECURE=1`, dan konfigurasikan Gmail API sebelum membuka pendaftaran publik.

## Cara mengisi secara sukarela

1. Buka **Jelajahi** dan klik **Isi Sukarela** pada riset yang ingin kamu bantu.
2. Baca tujuan riset. Untuk uji aplikasi, klik **Buka Aplikasi**, coba tugas lalu kembali ke formulir.
3. Isi pertanyaan wajib, centang persetujuan, lalu pilih **Kirim Jawaban**.
4. Pemilik dan anggota aktif mendapat notifikasi dan bisa membuka **Riset Saya → Lihat Hasil**. Tab **Per respons** dan kolom **Cara pengisian** di CSV membedakan jawaban **Sukarela** dan **Tukar**.

## Alur tukar riset

1. Buat kuesioner atau tugas uji aplikasi. Tentukan estimasi durasi, target responden, dan program studi sasaran.
2. Cari riset di **Jelajahi**, pilih **Ajak Tukar**, lalu pilih risetmu yang akan diisi oleh pasangan.
3. Pasangan menerima ajakan. Sistem mencadangkan satu slot responden untuk tiap riset.
4. Masing-masing mengisi riset pasangannya melalui menu **Pertukaran**. Jawaban pertama tetap terkunci sampai jawaban kedua dikirim.
5. Setelah pertukaran selesai, kedua pihak beserta anggota tim aktif dapat melihat hasil riset masing-masing di **Riset Saya** dan mengunduh CSV.

Jika risetmu bertanda **terkendala** saat memilih pasangan, pilih judulnya untuk melihat alasan. Misalnya, jika prodi pasangan berbeda dari target risetmu, gunakan tombol **Cari mahasiswa** untuk menemukan mahasiswa dari prodi yang sesuai.

## Advanced Form Builder

Di **Buat Riset** atau **Edit Riset**, lengkapi Detail lalu klik **Lanjut** ke langkah **Pertanyaan**. Keempat fitur ini juga tersedia di demo Pages.

- **Kisi pilihan tunggal** memberi satu pilihan per baris. **Kisi kotak centang** mengizinkan beberapa pilihan per baris. Isi 1–20 baris dan 1–12 kolom. Jika wajib, setiap baris memerlukan jawaban. Satu kisi dihitung sebagai satu pertanyaan. Geser tabel ke samping di layar kecil.
- **Mulai bagian di sini** memberi judul dan deskripsi pada kelompok pertanyaan, mulai dari pertanyaan yang dipilih. Pemisah ikut berpindah jika pertanyaan tersebut dipindahkan. Semua bagian aktif tampil di satu halaman.
- **Lainnya** tersedia pada pilihan tunggal dan kotak centang. Setelah memilihnya, responden harus menulis jawaban sendiri, maksimal 200 karakter.
- **Atur percabangan** tersedia pada pilihan tunggal dan dropdown. Tambahkan bagian tujuan terlebih dahulu. Atur setiap opsi untuk lanjut berurutan, melompat ke bagian sesudahnya, atau mengakhiri formulir setelah bagian saat ini. Gunakan satu pertanyaan bercabang per bagian. Responden tetap perlu menyetujui dan mengirim jawaban.

**Contoh uji.** Buat pertanyaan “Pernah memakai aplikasi?” dengan pilihan Ya dan Tidak. Buat bagian Pengalaman berisi kisi penilaian, lalu bagian Saran berisi pertanyaan teks. Atur Tidak menuju Saran. Di **Tinjau**, pilih Ya, isi kisi, lalu ganti menjadi Tidak. Bagian Pengalaman akan hilang dan jawaban kisinya dikosongkan. Server juga mengabaikan jawaban dari bagian yang dilewati.

Ringkasan, tampilan per respons dan CSV memisahkan setiap baris kisi. Teks bebas memakai awalan `Lainnya: `. Perubahan struktur riset tetap mengikuti riwayat versi formulir.

## Impor dari Google Forms

Gunakan formulir yang bisa kamu edit. SalingIsi menyalin judul, deskripsi, pertanyaan, petunjuk, pilihan jawaban, dan pengaturan wajib isi ke draf kuesioner. Respons lama tetap di Google Forms. Perubahan berikutnya di kedua aplikasi berjalan terpisah.

### Impor lewat tautan editor

1. Di **Buat Riset** atau **Edit Riset**, pilih **Kuesioner → Impor dari Google Forms**.
2. Buka formulir asli dalam mode edit dan salin URL dari bilah alamat, misalnya `https://docs.google.com/forms/d/ID/edit`. Tautan pendek dan tautan pengisian `/viewform` tidak memuat ID editor yang diperlukan.
3. Tempel tautan, klik **Hubungkan Google dan lihat pratinjau**, lalu pilih akun editor dan izinkan pembacaan struktur formulir. Izinkan pop-up untuk situs ini.
4. Periksa daftar pertanyaan, tipe, pilihan jawaban dan catatan konversi. **Gabungkan** menambahkan pertanyaan di akhir dan mengisi judul atau deskripsi yang masih kosong. **Ganti semua** mengganti judul, deskripsi dan pertanyaan draf. Batas akhir 60 pertanyaan.
5. Klik **Impor … pertanyaan**, lengkapi detail dan tinjau sebelum menerbitkan atau menyimpan. **Batal** menutup pratinjau tanpa mengubah draf.

Impor API mempertahankan bagian, kisi, opsi bebas dan rute maju yang didukung. Rute mundur, tujuan yang hilang atau percabangan ganda dalam satu bagian menghasilkan peringatan. Unggahan file, durasi, kombinasi tanggal dengan waktu dan media perlu disesuaikan manual. Rating memakai bintang. Periksa juga catatan di bawah. Hindari mengimpor data pribadi ke riset yang dibagikan.

### Pengaturan Google Cloud untuk pengelola

Lakukan sekali per lingkungan aplikasi lengkap. GitHub Pages hanya menyediakan impor JSON.

1. Aktifkan [Google Forms API](https://console.cloud.google.com/apis/library/forms.googleapis.com) di proyek Google Cloud. Di **Google Auth Platform → Data Access**, tambahkan hanya `https://www.googleapis.com/auth/forms.body.readonly` untuk impor. Izin ini dapat membaca struktur formulir yang bisa diakses akun. SalingIsi hanya meminta formulir dari tautan yang kamu tempel.
2. Atur **Audience** sesuai kebijakan kampus. Untuk External dalam mode Testing, tambahkan akun editor di **Test users**. Penggunaan luas dapat memerlukan verifikasi Google atau persetujuan admin Workspace.
3. Di [Clients](https://console.cloud.google.com/auth/clients), buat OAuth Client **Web application** terpisah dari klien desktop Gmail pengirim OTP. Tambahkan **Authorized JavaScript origins** yang persis sama dengan alamat aplikasi, misalnya `http://127.0.0.1:3000` dan `http://localhost:3000`, masing-masing tanpa jalur. Untuk produksi gunakan origin HTTPS. Alur pop-up ini tidak membutuhkan redirect URI aplikasi.
4. Tambahkan baris berikut ke `.env` lokal. Ganti nilainya dengan Client ID Web asli. Jangan mengubah `GMAIL_*`, memasukkan Client Secret ke browser atau mengunggah `.env`.

```dotenv
GOOGLE_FORMS_CLIENT_ID=123456789-contoh.apps.googleusercontent.com
```

5. Jalankan `npm run build` lalu `npm start`. Untuk perubahan ID saja, mulai ulang server. Uji dengan formulir contoh milik akun berizin. Jika muncul `origin_mismatch`, cocokkan protokol, host dan port. Untuk 403, cek API, akun editor, Test users dan izin kampus.

Browser meminta token sementara lewat Google Identity Services dan memanggil [forms.get](https://developers.google.com/workspace/forms/api/reference/rest/v1/forms/get) langsung. SalingIsi tidak menyimpan token di database atau penyimpanan browser dan tidak meminta akses jawaban maupun Gmail untuk impor. Izin Google dapat dicabut di pengaturan akun Google.

### Alternatif tanpa OAuth web

#### 1. Salin skrip dari SalingIsi

Buka **Buat Riset → Kuesioner → Impor dari Google Forms → Impor file JSON lewat Apps Script**, lalu klik **Salin skrip**. Jika penyalinan otomatis gagal, pilih **Lihat skrip** dan salin seluruh kode secara manual. Kode yang sama tersedia di [GoogleForms.gs](src/GoogleForms.gs).

#### 2. Ekspor pertanyaan di Google Forms

1. Buka Google Forms dalam mode edit. Klik menu **⋮** di kanan atas, lalu pilih **Editor skrip** atau **Apps Script**.
2. Di editor Apps Script yang terbuka, klik **+ → Skrip** untuk membuat file baru. Tempel kode tadi dan simpan.
3. Pilih fungsi `eksporSalingIsi` di bilah alat, lalu klik **Jalankan**. Jika Google meminta izin, pilih akun yang mengelola formulir dan tinjau permintaan akses.
4. Kembali ke tab **Google Forms**. Di jendela **Ekspor ke SalingIsi**, klik **Unduh JSON** untuk menyimpan `form-salingisi.json`.

#### 3. Tinjau dan terbitkan di SalingIsi

1. Kembali ke panel **Impor dari Google Forms**. Pilih `form-salingisi.json` pada kolom **File JSON dari Google Forms**. Ukuran maksimal file adalah 2 MB.
2. Periksa judul, jumlah pertanyaan, dan peringatan konversi. Pilih **Gabungkan** atau **Ganti semua**, lalu klik **Impor … pertanyaan**.
3. Lengkapi durasi, target responden, dan prodi sasaran. Klik **Lanjut** untuk memeriksa dan mengedit pertanyaan.
4. Klik **Lanjut** lagi untuk mencoba pratinjau di langkah **Tinjau**. Setelah selesai, klik **Terbitkan Riset**.

### Apa yang perlu diperiksa setelah impor?

- Periksa batas kisi dan jumlah total 60 pertanyaan. Kisi di luar batas dilewati saat impor API.
- Untuk JSON, gunakan skrip terbaru agar kisi, bagian dan opsi bebas dipertahankan. Atur ulang percabangan di editor.
- Pertanyaan tanggal akan meminta tahun. Periksa juga judul atau deskripsi yang dipersingkat.
- Skrip melewati item yang belum didukung, seperti unggahan file dan media. Nilai kuis dan validasi khusus tidak disalin. Coba setiap jalur di Tinjau sebelum terbit.

Jika jendela unduhan belum muncul, pastikan kamu membuka Apps Script dari menu formulir yang ingin diekspor dan menjalankan fungsi `eksporSalingIsi`. Periksa **Log eksekusi** di Apps Script jika proses gagal.

## Stack teknologi

| Bagian | Teknologi |
| --- | --- |
| Antarmuka | React, CSS responsif, Lucide React |
| Build dan pengembangan | Vite |
| Server dan API | Node.js |
| Database lokal | PostgreSQL 16 melalui `postgres` (Postgres.js) |

## Menjalankan di lokal

Gunakan **Node.js 24 LTS**, npm dan PostgreSQL 16. Buka terminal PowerShell di folder proyek yang berisi `package.json`. Hentikan server versi lama dengan Ctrl+C. Server baru hanya menggunakan PostgreSQL. File SQLite lama tidak dibaca saat startup dan tidak dihapus.

### Pilihan A — Docker Desktop

Pasang dan buka [Docker Desktop](https://www.docker.com/products/docker-desktop/) dengan Linux containers. Untuk instalasi pertama jalankan:

```powershell
npm ci
npm run db:setup
npm run db:start
npm run build
npm start
```

- `db:setup` membuat `.env` dengan kata sandi acak dan `DATABASE_URL`. File yang sudah ada tidak ditimpa. Jika sudah memiliki `.env`, isi `POSTGRES_PASSWORD` dan `DATABASE_URL=postgresql://salingisi:PASSWORD@127.0.0.1:5433/salingisi` dengan kata sandi yang sama. Gunakan nilai alfanumerik acak. Jangan commit atau membagikan file ini.
- `db:start` menjalankan PostgreSQL di `127.0.0.1:5433`. Data disimpan di volume Docker. Simpan `.env` karena mengubahnya tidak mengganti password di volume yang sudah diinisialisasi.
- **Jika ingin mengimpor cadangan SQLite sehat**, lakukan setelah `db:start` dan sebelum `npm start` pertama. Jika file rusak atau ingin mulai dari nol, lewati impor.
- Buka [Login](http://127.0.0.1:3000/login) atau [Daftar](http://127.0.0.1:3000/register). Tabel dan contoh riset dibuat otomatis saat database kosong. Biarkan terminal server menyala.

Untuk menjalankan kembali, buka Docker Desktop, jalankan `npm run db:start` lalu `npm start`. Untuk berhenti, tekan Ctrl+C lalu jalankan `docker compose stop`. Hindari `docker compose down -v` karena menghapus volume data. Jika koneksi gagal, cek `docker compose ps`, port dan kredensial di `.env`. Variabel lingkungan yang sudah disetel di terminal lebih diutamakan.

### Pilihan B — PostgreSQL yang sudah terpasang

Di psql sebagai administrator buat role dan database baru. Perintah `\password` meminta kata sandi tanpa menyimpannya di riwayat perintah.

```sql
CREATE ROLE salingisi LOGIN;
\password salingisi
CREATE DATABASE salingisi OWNER salingisi;
```

Buat `.env` di folder proyek. Ganti PASSWORD dengan kata sandi role tersebut. Gunakan URL encoding untuk karakter khusus. Sesuaikan port jika perlu.

```dotenv
DATABASE_URL=postgresql://salingisi:PASSWORD@127.0.0.1:5432/salingisi
```

Jalankan `npm ci`, `npm run build`, kemudian `npm start`. Tidak perlu menjalankan perintah Docker.

### Impor opsional dari SQLite

Hentikan server lama dan simpan cadangan seluruh folder data beserta file pendampingnya. Gunakan **salinan yang sehat** dan database PostgreSQL baru yang kosong. Jalankan dari root proyek setelah `npm ci` dan konfigurasi koneksi, sebelum server pertama kali dijalankan.

```powershell
npm run import:sqlite -- ".\data-backup\demo.sqlite"
```

Ganti jalur sesuai lokasi salinan. Importir membuka SQLite dalam mode baca saja, memeriksa integritas, lalu menyalin akun, riset, tautan, riwayat pertukaran, jawaban, penanda dan notifikasi dalam satu transaksi. Sesi login lama tidak dipindahkan. Masuk kembali setelah impor. Impor membatalkan transaksi jika database tujuan berisi data atau terjadi kesalahan.

Jika muncul `database disk image is malformed`, hentikan impor. Simpan file asli untuk pemulihan terpisah. Gunakan cadangan lain atau jalankan server dengan PostgreSQL kosong dan buat akun baru. Migrasi tidak memperbaiki file SQLite yang rusak.

### Pengembangan dan pengujian

Gunakan `npm run dev` untuk pengembangan atau `npm start -- --share-lan` setelah build untuk uji Wi-Fi. Jalankan `npm test` dengan PostgreSQL aktif. Tes memakai schema acak terisolasi dan membersihkannya setelah selesai. Set `TEST_DATABASE_URL` untuk database pengujian terpisah dengan izin membuat schema. Jika tidak disetel, tes memakai `DATABASE_URL`. Gunakan database lokal untuk pengujian.

## Akun mahasiswa

### Verifikasi email kampus

Sejak v1.3.1 server mengirim kode melalui **Gmail API**. Hanya pengelola yang memberi akses ke akun pengirim. Mahasiswa cukup memasukkan kode yang diterima di email kampus. Demo GitHub Pages menggunakan akun fiktif dan tidak mengirim email.

**Migrasi dari v1.3.0.** Hapus variabel `SMTP_*` dari lingkungan server dan cabut App Password lama yang khusus dipakai SalingIsi. SMTP tidak lagi digunakan. Akun yang sudah terverifikasi tidak perlu verifikasi ulang. Tidak ada migrasi database baru.

#### Menyiapkan Gmail API

1. Gunakan akun Google Workspace khusus yang disetujui kampus. Buat proyek di [Google Cloud](https://console.cloud.google.com/) dan aktifkan [Gmail API](https://console.cloud.google.com/apis/library/gmail.googleapis.com).
2. Di **Google Auth Platform**, lengkapi Branding dan Audience. Pilih **Internal** jika proyek dan akun pengirim berada di organisasi Workspace yang sama. Untuk **External → Testing**, tambahkan akun pengirim ke Test users. Token untuk izin ini umumnya kedaluwarsa setelah tujuh hari dalam mode tersebut. Sebelum produksi, koordinasikan persetujuan admin Workspace dan persyaratan verifikasi Google untuk aplikasi eksternal.
3. Pada **Data Access**, tambahkan hanya `https://www.googleapis.com/auth/gmail.send`. Buat klien OAuth khusus bertipe **Desktop app** untuk skrip penyiapan di laptop. Simpan unduhan kredensial di luar folder proyek.
4. Setelah `npm ci`, isi nilai berikut di `.env` bersama `DATABASE_URL`. Gunakan alamat utama akun pengirim. Biarkan baris `GMAIL_REFRESH_TOKEN` tidak ada sampai skrip selesai.

```dotenv
GMAIL_CLIENT_ID=contoh.apps.googleusercontent.com
GMAIL_CLIENT_SECRET=ganti-dengan-secret-klien
GMAIL_FROM=akun-pengirim@example.org
```

5. Jalankan `npm run gmail:setup` dari root proyek. Dalam lima menit, buka URL Google di browser **komputer yang sama**, periksa akun pengirim dan izin kirim email, lalu setujui. Skrip menerima hasil melalui 127.0.0.1 dengan port sementara, memeriksa state dan memakai PKCE. Token diperbarui otomatis saat server mengirim email. Skrip menyimpan `GMAIL_REFRESH_TOKEN` di .env tanpa menampilkannya.
6. Jalankan `npm run build` lalu `npm start`. Buka [Daftar](http://127.0.0.1:3000/register) dengan alamat uji PCR berizin. Pilih **Kirim kode verifikasi**, periksa kotak masuk dan spam, lalu masukkan kode. Pastikan alamat pengirim sesuai dan hanya kode terbaru yang diterima aplikasi.

**Produksi.** Pindahkan keempat nilai ke penyimpanan rahasia backend, batasi akses file .env dan jangan kirim nilainya ke GitHub, Pages atau chat. Hindari awalan VITE_. Gunakan HTTPS, `COOKIE_SECURE=1`, `NODE_ENV=production`, pembatasan permintaan di reverse proxy dan pantau [batas pengiriman Workspace](https://support.google.com/a/answer/166852). Server produksi memerlukan konfigurasi Gmail lengkap. Jangan mengaktifkan mode demo di server publik.

**Jika gagal**, periksa status Gmail API, kebijakan admin, akun pengirim, masa berlaku token dan kuota. Jika izin dicabut atau token kedaluwarsa, hapus entri GMAIL_REFRESH_TOKEN lama, jalankan ulang skrip, perbarui rahasia server dan mulai ulang. Jika kredensial bocor, cabut izin aplikasi di akun Google dan rotasi kredensial. [Panduan OAuth Google](https://developers.google.com/identity/protocols/oauth2/native-app) · [Pengiriman Gmail API](https://developers.google.com/workspace/gmail/api/guides/sending).

**Simulasi tanpa Google.** Gunakan database uji terpisah, hapus konfigurasi email dari lingkungan uji dan jalankan `npm start -- --local-mail` sesudah build. Kode tampil di terminal. Mode ini hanya untuk 127.0.0.1 di luar produksi. Jangan teruskan port atau bagikan log. Akun simulasi tetap perlu verifikasi melalui email di server biasa.

OTP email terdiri dari 6 digit, termasuk kemungkinan nol di depan. Tempel seluruh kode ke kolom verifikasi. Pendaftaran dan lupa kata sandi memakai OTP yang berbeda. Kode pemulihan lama tidak berlaku lagi.

Server memakai HMAC untuk melindungi OTP. Di produksi, tetapkan `OTP_SECRET` yang sama di semua instans memakai nilai acak dari `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. Simpan di pengelola rahasia. Tanpa pengaturan ini, server membuat kunci sementara dan OTP yang belum dipakai kedaluwarsa saat server dimulai ulang.

Kode email berlaku 10 menit untuk satu alamat dan satu tujuan. Setelah 5 percobaan, minta kode baru. Pengiriman ulang tersedia setelah 60 detik dan membatalkan kode lama. Periksa folder spam. Verifikasi membuktikan akses kotak masuk saja. Status mahasiswa dan kecocokan pemilik NIM masih perlu dikonfirmasi kampus. Respons sukarela tamu tetap memakai pernyataan mandiri.

**Pembaruan dari v1.2.0.** Cadangkan PostgreSQL dan periksa alamat akun lama sebelum memperbarui. Skema diperbarui otomatis saat server mulai. Sesi lama akun mahasiswa tidak berlaku lagi. Login pertama memerlukan kata sandi dan kode email. Jika alamat lama di luar domain aktif atau sudah tidak bisa diakses, pengelola harus memvalidasi identitas dan memperbarui alamat di database serta mencabut sesi sebelum login. Riset dan jawaban tetap tersimpan.


1. Buka [Daftar](http://127.0.0.1:3000/register). Isi nama lengkap, NIM, email kampus, jurusan, program studi dan kata sandi 10–128 karakter. Ketik ulang kata sandi untuk konfirmasi. NIM dan email harus unik.
2. Pilih **Kirim kode verifikasi**, masukkan kode email dan pilih **Verifikasi dan masuk**. Kamu langsung masuk tanpa menyimpan kode pemulihan. Jika kamu datang dari **Ajak Tukar**, kamu akan kembali ke riset yang sama.
3. Buka [Masuk](http://127.0.0.1:3000/login) dengan NIM atau email. Sesi biasa berlaku hingga 12 jam dengan cookie sesi. **Ingat saya** menyimpan sesi selama 30 hari. Gunakan **Profil → Keluar** untuk mencabut sesi perangkat ini.
4. Buka [Lupa Kata Sandi](http://127.0.0.1:3000/forgot-password), masukkan email kampus atau NIM, lalu pilih **Kirim OTP**. Jika akun terdaftar, periksa email yang terhubung ke akun. Cari pesan **Atur ulang kata sandi SalingIsi**. Masukkan OTP 6 digit dan kata sandi baru dua kali. Pilih **Simpan kata sandi baru**, lalu masuk kembali. Semua sesi lama dicabut.
5. Jika pesan belum masuk, periksa spam dan kirim ulang setelah 60 detik. Jika sudah tidak punya akses ke email, hubungi pengelola untuk pemeriksaan identitas. Mode terminal hanya dapat mereset akun simulasi yang dibuat dengan `--local-mail`.

### Konfigurasi kampus

SalingIsi menggunakan konfigurasi [Politeknik Caltex Riau (PCR)](https://pcr.ac.id/) di [config/campus.json](config/campus.json). Setelah mengubah konfigurasi, mulai ulang server. Formulir, filter, pilihan responden dan pencocokan pertukaran memakai daftar prodi yang sama.

- Untuk uji lokal, gunakan email fiktif seperti `uji@mahasiswa.pcr.ac.id` dan NIM uji unik seperti `2555309001`. Hapus pengaturan lama `CAMPUS_EMAIL_DOMAIN` dari terminal jika masih aktif. Pakai mode terminal untuk data fiktif.
- NIM terdiri dari dua angka tahun masuk, empat angka kode prodi dan empat angka nomor urut. Kode `5530` memilih Teknik Informatika secara otomatis. Kode lain perlu dipetakan di `programCodes` setelah dikonfirmasi. Sementara itu, pilih jurusan dan prodi secara manual. Server menolak kombinasi yang bertentangan dengan kode yang sudah diketahui.

Daftar prodi mengikuti tiga tangkapan layar halaman jurusan PCR. Terdapat 14 program Sarjana Terapan dan 1 program Magister Terapan.

| Jurusan | Jenjang | Program studi |
| --- | --- | --- |
| Teknologi Informasi | Sarjana Terapan | Animasi, Teknologi Rekayasa Komputer, Sistem Informasi, Teknik Informatika |
| Teknologi Informasi | Magister Terapan | Teknik Komputer |
| Bisnis dan Komunikasi | Sarjana Terapan | Hubungan Masyarakat dan Komunikasi Digital, Akuntansi Perpajakan, Bisnis Digital |
| Teknologi Industri | Sarjana Terapan | Teknologi Rekayasa Mekatronika, Teknik Mesin, Teknologi Rekayasa Sistem Elektronika, Teknik Elektronika, Kecerdasan Buatan dan Robotika, Teknik Listrik, Teknologi Rekayasa Jaringan Telekomunikasi |

Kolom `departments` mengelompokkan prodi menurut jurusan dan jenjang. Pemetaan `aliases` menyelaraskan nama sementara “Teknik Elektronika Telekomunikasi” menjadi “Teknik Elektronika” saat aplikasi membaca akun dan target riset. Data PostgreSQL asli tetap tersimpan. Teknologi Rekayasa Jaringan Telekomunikasi tetap menjadi pilihan tersendiri.

Kata sandi diolah dengan scrypt dan salt acak. Database menyimpan hash token sesi dan HMAC untuk OTP. Jaga kerahasiaan `.env`, file SQLite lama dan cadangan PostgreSQL. Gunakan data fiktif selama pengujian.

## Mencoba demo lokal

Secara default aplikasi meminta login. Untuk mencoba akun fiktif, hentikan server lalu jalankan `npm start -- --demo` di laptop. Buka **Masuk → Coba akun demo lokal** dan pilih Raka Pratama untuk mencoba Pertukaran, atau Nara Wijaya untuk mencoba akun tanpa riset. Keluar dahulu untuk memilih akun lain. Mode demo hanya tersedia pada server lokal 127.0.0.1 dan tidak aktif dalam mode berbagi Wi-Fi.

Untuk mencoba pertukaran antar pengguna terdaftar, buat dua akun di browser atau profil browser berbeda. Buat riset pada setiap akun, lalu gunakan tautan dari **Riset Saya** untuk menguji ajakan. Akun contoh yang ditandai **(demo)** memerlukan operator demo untuk membalas ajakan.
