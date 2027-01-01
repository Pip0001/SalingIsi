# Audit aksesibilitas v1.1.0

[README](../README.md) · [Tes browser](../tests/ui/exchange.test.js)

## Temuan dan perbaikan

| Area | Temuan awal | Perubahan |
| --- | --- | --- |
| Keyboard | Pengguna harus melewati seluruh header untuk mencapai konten. | Tab pertama menampilkan **Lewati navigasi**. Enter memindahkan fokus ke konten tanpa mengubah tab aktif. |
| Fokus | Fokus pada menu profil dan dialog bisa hilang saat komponen dilepas. | Escape mengembalikan fokus ke pemicu. Dialog ditutup sebelum elemen dilepas dari DOM. |
| Kontras | Garis fokus hijau awal terhadap putih memiliki rasio 2,54 banding 1. | Garis fokus utama kini memakai `#104639` dengan rasio 10,73 banding 1 terhadap putih dan lapisan pemisah putih. |
| Formulir | Petunjuk pertanyaan belum terhubung secara programatis. Batas kata sandi mengandalkan placeholder. | Kelompok jawaban merujuk petunjuk melalui `aria-describedby`. Batas panjang kata sandi baru tetap terlihat saat mengetik. |
| Teks contoh | Warna placeholder umum memiliki rasio 4,55 banding 1 terhadap putih. | Warna `#526279` meningkatkan rasio menjadi 6,21 banding 1. |

Rasio dihitung dari luminansi relatif warna solid terhadap putih. Hasil ini tidak mewakili setiap kombinasi warna pada ilustrasi, gradasi atau status interaktif.

## Menjalankan pemeriksaan

Gunakan Node.js 24 dan PostgreSQL lokal dengan izin membuat skema. Setelah konfigurasi database sesuai [panduan](../README.id.md), jalankan dari root proyek.

```sh
npm ci
npm run build
npx playwright install chromium --only-shell
npm run test:ui
```

Di Linux yang memerlukan pustaka sistem, gunakan `npx playwright install --with-deps chromium --only-shell`. CI memakai Chrome bawaan runner Ubuntu 24.04. Alternatifnya, arahkan `CHROMIUM_PATH` ke executable Chromium. Tes memulai server demo loopback pada port bebas dan membuat skema acak di `TEST_DATABASE_URL` atau `DATABASE_URL`. Jalankan ulang build setelah mengubah frontend.

Playwright membuka dua sesi Raka dan Nadia. Skenario memeriksa Tab, Enter, Escape, fokus setelah menutup dialog dan menu, pengiriman ajakan, penerimaan, jawaban terkunci, lalu keterlihatan hasil kedua pihak. axe-core memeriksa halaman akun, Jelajahi, pembuatan dan detail riset, Pertukaran, pengisian serta hasil menggunakan aturan otomatis WCAG 2.0 dan 2.1 tingkat A dan AA.

## Batas pengujian

Tes dijalankan di Chromium desktop dan viewport ponsel. Pemeriksaan otomatis tidak membuktikan kepatuhan penuh WCAG. Pemeriksaan manual berikutnya mencakup pembaca layar, navigasi keyboard sepanjang formulir kompleks, perbesaran 200%, kontras pada gradasi, Safari dan Firefox.
