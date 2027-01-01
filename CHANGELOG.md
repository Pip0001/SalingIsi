# SalingIsi v1.0.0 — Portfolio Release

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
