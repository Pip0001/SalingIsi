# Roadmap SalingIsi

Catatan ini mengikuti perkembangan proyek. Setiap perubahan fitur atau rilis perlu memperbarui status, bukti pengujian, dan langkah berikutnya di sini. Nomor versi berikutnya masih berupa rencana.

| Versi | Fokus | Status |
| --- | --- | --- |
| 1.0.0 | Portofolio, dokumentasi visual, diagram, CI dan GitHub Release | [Terbit](https://github.com/Pip0001/SalingIsi/releases/tag/v1.0.0) |
| 1.1.0 | Audit aksesibilitas, dokumentasi API dan perluasan tes UI | Direncanakan |
| 1.2.0 | Deployment dan demo publik dengan data fiktif terisolasi | Direncanakan |
| 1.3.0 | Verifikasi email kampus dan peninjauan keamanan | Direncanakan |
| 1.4.0 | Uji kegunaan bersama mahasiswa, SUS dan evaluasi waktu mencari responden | Direncanakan |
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
- Berikutnya untuk v1.1.0, audit navigasi keyboard, kontras dan label formulir. Dokumentasikan API dan tambahkan uji antarmuka untuk alur pertukaran.
