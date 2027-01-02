# Pengujian mandiri SalingIsi

[Mulai uji](https://pip0001.github.io/SalingIsi/#pengujian) · [Rekap pengelola](https://pip0001.github.io/SalingIsi/#rekap-ux) · [Sesi dengan moderator](usability.md)

## Bagikan ke calon peserta

> Bantu kami menguji SalingIsi, platform mahasiswa untuk mencari responden. Cukup 10–15 menit di HP atau laptop, tanpa akun. Coba lima tugas dengan data fiktif, lalu beri penilaian. Sukarela dan boleh berhenti kapan saja. Jangan masukkan data pribadi. https://pip0001.github.io/SalingIsi/#pengujian

Gunakan tautan lengkap sampai `#pengujian`. Tautan demo biasa tidak mencatat penilaian. Lakukan uji coba terbatas sebelum distribusi luas. Pastikan izin kampus sesuai tujuan penelitian. Rekrutmen sukarela dari media sosial berpotensi bias seleksi. Pisahkan mahasiswa PCR, kampus lain, umum dan peserta yang tidak menjawab.

## Pengalaman peserta

Peserta menyetujui pengujian, memilih kelompok serta pengalaman dan mencoba sebagai Raka. Status peserta berdasarkan pengakuan. Jenis perangkat diperkirakan oleh browser. Gunakan tab yang sama sampai selesai. Judul panel bisa diketuk untuk mengecilkan petunjuk. Tindakan di luar tugas dibatasi agar tidak mengubah tugas berikutnya.

1. Kirim tawaran riset LMS ke riset AI Nadia.
2. Kirim respons sukarela pada riset e-wallet.
3. Terbitkan kuesioner pribadi dengan pilihan tunggal Ya dan Tidak serta opsi bebas Lainnya.
4. Undang Nara Wijaya ke tim Lab UX pada riset LMS.
5. Unduh contoh JSON dari panel dan impor ke draf baru. Tugas ini menguji impor JSON, tanpa OAuth Google.

Sistem memeriksa keberhasilan aksi dan struktur pilihan, tanpa menilai makna teks bebas. Waktu berjalan sejak data demo siap hingga berhasil, menyerah atau melewati tugas. Waktu termasuk jeda dan perpindahan tab. Membuka bantuan dicatat. SEQ diberikan setelah tiap tugas dengan skala 1–7 dari sangat sulit sampai sangat mudah. Peserta yang melewati semua tugas tidak mengirim sesi.

## Data dan pelaporan

Hanya tombol **Kirim penilaian** yang mengirim data pengujian. Data berisi versi, persetujuan, ID sesi acak, kelompok, pengalaman, perangkat, status tugas, detik, bantuan, SEQ, sepuluh butir SUS dan masukan opsional. Tautan biasa, respons kuesioner demo dan data formulir tidak diunggah ke Supabase. Penyedia hosting dan database dapat menyimpan log teknis seperti IP. Jangan menulis informasi pribadi dalam masukan. Sebelum mengirim, peserta dapat keluar tanpa menyimpan sesi.

- Rekap hanya mewakili sesi terkirim. Sesi yang ditinggalkan tidak dapat dihitung. ID adalah kode sesi, bukan bukti satu orang unik. Persentase keseluruhan membagi keberhasilan dengan lima tugas per sesi. Per tugas, jumlah percobaan dan rerata SEQ mengecualikan tugas yang dilewati. Median waktu hanya untuk tugas berhasil tanpa membuka bantuan. Angka bantuan mencakup semua pembukaan per tugas, dihitung satu kali per sesi.
- Skor SUS 0–100 dihitung dari kontribusi butir ganjil (nilai dikurangi satu) dan genap (lima dikurangi nilai), dijumlahkan lalu dikali 2,5. Ini adaptasi formatif bahasa Indonesia, belum divalidasi sebagai instrumen penelitian PCR. Jangan mencampur dengan hasil sesi moderator. Waktu mengirim ajakan berbeda dari waktu memperoleh responden nyata.
- Simpan kode privat setelah pengiriman. Buka halaman pengujian lalu **Hapus penilaian saya** untuk mencabut data di database. Untuk salinan CSV, kirim ID sesi kepada rafifbelajar14@gmail.com. Jangan mengirim kode privat. Pengelola harus menghapus baris pada salinan terpisah dan membatasi penyimpanan ekspor hingga 30 hari. Dashboard membatasi data ke 30 hari terakhir. Cron membersihkan entri kedaluwarsa setiap jam. Jangan commit ekspor atau membagikan data individual.

## Akses admin

Di proyek Supabase milikmu, buka **Authentication → Users → Add user → Create new user**. Buat akun untuk email pengelola yang kamu kuasai dengan kata sandi unik. Pemilik proyek dapat mengonfirmasi akun sendiri melalui **Auto Confirm User** setelah memastikan email benar. Akun dashboard Supabase dan akun Auth proyek berbeda. Jangan mengirim kata sandi ke chat. Pastikan akun terkonfirmasi. Tutup pendaftaran publik di Authentication jika tidak digunakan untuk layanan lain.

Masuk ke **Rekap pengelola** dengan email dan kata sandi Supabase Auth. Server mengecek UID sesi dan email terkonfirmasi pada daftar pengelola privat. Pilih kelompok peserta, tekan Perbarui untuk memuat data baru, unduh CSV bila diperlukan dan keluar setelah selesai. Token akses disimpan di memori tab. Jika kedaluwarsa, masuk ulang.

## Detail dan hapus sesi

Di **Detail per sesi**, cocokkan waktu pengiriman dalam WIB, perangkat, kelompok dan ID. Kamu bisa mencari sebagian ID. Pencarian hanya mengubah daftar sesi. Statistik dan CSV tetap mengikuti filter kelompok. Satu sesi mewakili satu pengiriman anonim. Orang yang sama bisa mengirim lebih dari sekali.

Buka sesi untuk melihat status, durasi, penggunaan bantuan, nilai SEQ masing-masing tugas, jawaban 10 butir SUS, skor dan masukan. Kode privat penghapusan peserta tidak ditampilkan. Untuk membersihkan percobaan sendiri, pilih **Hapus sesi**, cocokkan kembali ID dan waktu, lalu pilih **Hapus permanen**. Sesi langsung keluar dari rekap dan ekspor berikutnya. Hapus salinan CSV lama secara terpisah bila diperlukan.

Untuk menghapus beberapa sesi sekaligus, centang sesi satu per satu atau gunakan **Pilih semua yang tampil**. Sesi yang belum dimuat melalui **Tampilkan lainnya** tidak ikut terpilih. Batas sekali hapus adalah 100 sesi. Mengubah pencarian atau kelompok akan mengosongkan pilihan.

Pilih **Hapus terpilih**, periksa jumlah, ID, waktu WIB, kelompok dan perangkat dalam pop-up. Pilih **Batal** untuk meninjau ulang atau **Hapus permanen** untuk melanjutkan. Jika satu ID atau waktu sudah tidak cocok, seluruh penghapusan dibatalkan. Klik **Perbarui** dan periksa lagi sebelum mencoba ulang.

## Pemasangan ulang pada proyek terpisah

1. Jalankan semua berkas [migrasi](../supabase/migrations) menurut urutan nama di SQL Editor Supabase. Pastikan hanya schema API yang diperlukan terbuka. Jangan mengekspos schema si_ux. Tabel privat memakai RLS tanpa kebijakan akses langsung. Fungsi publik memakai hak pemanggil dengan izin terbatas ke helper privat.
2. Daftarkan alamat yang kamu kuasai dengan mengganti contoh dalam `insert into si_ux.admins(email) values ('admin@example.org') on conflict do nothing;`. Tambahkan akun Auth sesuai petunjuk di atas. Sesuaikan alamat kontak di halaman dan panduan sebelum publikasi ulang.
3. Ganti kedua nilai di [ux-config.json](../public/ux-config.json) memakai URL proyek dan kunci publik berawalan `sb_publishable_`. Jangan pernah memasukkan kunci rahasia atau service role. Kosongkan keduanya untuk latihan. Fork harus mengganti konfigurasi sebelum mencoba mengirim. Untuk menutup pengumpulan di server, cabut akses dengan `revoke execute on function public.si_ux_submit(jsonb) from anon;`.
4. Jalankan `npm ci`, `npm run build:demo` dan `npm run test:demo`. Tes lokal memakai backend simulasi serta PGlite untuk migrasi inti melalui `npm test`. Build Pages memuat konfigurasi publik tersebut. Gunakan HTTPS. Dashboard memakai Supabase Auth dan PostgREST, tanpa kredensial PostgreSQL dalam browser.

Sistem membatasi sesi tersimpan secara global hingga 30 per menit dan 500 per 24 jam, mencegah duplikasi ID, dan memvalidasi ukuran serta tipe isian di database. Pengiriman ulang data identik mengembalikan kode hapus yang sama. Pembatasan global tidak menghentikan bot terdistribusi atau peserta yang memulai sesi baru. Jika terjadi penyalahgunaan, hentikan pemasukan dan tambahkan CAPTCHA serta pembatasan per sumber melalui Edge Function sebelum membuka kembali.
