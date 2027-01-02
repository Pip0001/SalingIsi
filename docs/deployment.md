# Deployment demo SalingIsi

[Demo publik](https://pip0001.github.io/SalingIsi/) · [Arsitektur aplikasi lengkap](architecture.md)

## Cara mencoba

1. Halaman terbuka sebagai **Raka Pratama**. Cari **Pengaruh AI terhadap Produktivitas Belajar Mahasiswa** dan pilih **Ajak Tukar → Kirim Ajakan**.
2. Tutup dialog lalu pilih **Nadia Putri** di **Ganti peran**. Buka **Pertukaran**, pilih ajakan Raka, lalu **Terima Ajakan**. Isi riset dan kirim jawaban. Hasilnya masih terkunci.
3. Kembali menjadi Raka di tab yang sama. Buka **Pertukaran**, pilih Nadia dan selesaikan formulir. Buka **Lihat Hasil**.
4. Untuk mencoba kontribusi tanpa riset, pilih **Nara Wijaya** dan gunakan **Isi Sukarela** pada riset yang sesuai.
5. Pilih **Ulangi demo** atau muat ulang halaman untuk kembali ke kondisi awal.

## Batas data

| | Demo publik | Aplikasi lengkap |
| --- | --- | --- |
| Hosting | Aset statis melalui GitHub Pages | Node.js dan PostgreSQL |
| Identitas | Peran fiktif yang dapat diganti | Akun dan sesi pengguna |
| Penyimpanan | PGlite dalam memori per tab | Database persisten |
| Pertukaran | Simulasi kedua peran dalam satu tab | Dua mahasiswa di perangkat masing-masing |
| Tautan dan poster | Dinonaktifkan | Tersedia |

Jangan masukkan identitas, kata sandi atau data riset asli. Semua peran dalam satu tab dapat diakses pengunjung yang sama. Batas ini berguna untuk demonstrasi, bukan untuk privasi antarperan. Muat ulang menghapus data simulasi, tetapi file CSV yang diunduh tetap ada di perangkat. Membuka tautan uji eksternal dapat meninggalkan situs demo.

## Build dan publikasi

Gunakan Node.js 24 dan npm dari root repositori.

```sh
npm ci
npm run build:demo
npx playwright install chromium --only-shell
npm run test:demo
```

Mode Vite `portfolio` menghubungkan UI ke [sesi tab](../demo/session.js) dan [adapter PGlite](../demo/database.js). Keduanya memakai aturan dari store, skema dan seed yang sama dengan aplikasi lengkap. Demo tidak memerlukan file .env, URL database atau proses backend. Peramban perlu mendukung WebAssembly. Unduhan awal mencakup modul Wasm dan data PostgreSQL sekitar 14 MB sebelum kompresi.

Publikasikan **hanya isi dist-demo/** sebagai root situs statis HTTPS. Pertahankan nama file dan jalur aset. Sajikan .wasm sebagai application/wasm dan .data sebagai application/octet-stream. Jangan unggah root repositori, file konfigurasi lokal atau hasil build server. Untuk menguji di laptop, gunakan `npx vite preview --mode portfolio --outDir dist-demo` dan buka URL localhost yang ditampilkan.

## GitHub Pages

Pilih **Settings → Pages → Build and deployment → GitHub Actions**. Mode `portfolio` memakai jalur `/SalingIsi/`. Buka jalur itu juga saat mencoba preview lokal. Build aplikasi lengkap tetap memakai `/`.

Setiap push ke `main` menjalankan [Test and build SalingIsi](../.github/workflows/check-salingisi.yml). Setelah tes PostgreSQL, build aplikasi, tes UI dan simulasi demo lulus, workflow menerbitkan artefak `dist-demo` ke Pages. Pull request dan tag hanya menjalankan pemeriksaan. Untuk menerbitkan ulang, jalankan workflow tersebut secara manual dari `main`.

Setelah deployment, Chrome menguji pertukaran dua arah, isolasi tab dan reset di URL publik. Untuk mengulangi tes tanpa deployment, pilih **Actions → Verify public SalingIsi demo → Run workflow**. Di Bash gunakan `TEST_LIVE_DEMO=1 npm run test:demo`. Di PowerShell jalankan `$env:TEST_LIVE_DEMO="1"`, lalu `npm run test:demo`. Hapus variabel tersebut untuk kembali ke pengujian lokal.

## Pengujian terbuka

Rute khusus [pengujian](open-testing.md) menggunakan Supabase untuk hasil yang dikirim secara sadar. Demo biasa tetap memakai PGlite dan data per tab. Ganti konfigurasi sebelum menerbitkan fork.
