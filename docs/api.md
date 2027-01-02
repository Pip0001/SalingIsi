# API SalingIsi v1.4.2

[README](../README.md) · [Panduan](../README.id.md) · [Skema data](database.md)

API internal untuk aplikasi web satu origin. Awalan lokal `http://127.0.0.1:3000/api`. Tabel di bawah memakai jalur relatif terhadap `/api`. Kirim objek JSON dengan `Content-Type: application/json` pada setiap POST. Gunakan cookie dari browser yang sama. Klien lintas situs tidak didukung.

## Sesi

Pendaftaran dan login pertama akun lama mengembalikan HTTP 202 dengan `{ok:true,verification:true,local:boolean}` tanpa sesi. Kirim ulang data yang sama dengan `code` (string 6 digit, termasuk nol di depan). Untuk meminta kode pengganti setelah 60 detik, hilangkan `code` dan tambahkan `resend:true`. Kode berlaku 10 menit dan maksimal 5 percobaan. Tabel menunjukkan respons akhir setelah verifikasi.

| Metode dan jalur | Isi permintaan | Respons sukses |
| --- | --- | --- |
| GET `/forms-config` | Tanpa sesi | `{clientId}` publik untuk OAuth Web atau string kosong jika belum dikonfigurasi |
| GET `/auth/config` | Tanpa sesi | Kampus, domain, jurusan, kelompok prodi, kode NIM dan daftar demo |
| POST `/auth/register` | `name, nim, email, department, program, password, confirm` | Sesi baru dan `{ok:true}` |
| POST `/auth/login` | `identifier` (email atau NIM), `password`, opsional `remember` boolean | Sesi dan `{ok:true}` |
| POST `/auth/demo` | `uid` numerik dari config, khusus mode demo lokal | Sesi demo dan `{ok:true}` |
| POST `/auth/logout` | `{}` | Cookie dihapus, `{ok:true}` |
| POST `/auth/request-reset` | `identifier` (email kampus atau NIM) | HTTP 202 `{ok:true,verification:true,local:boolean}` tanpa mengungkap keberadaan akun. Ulangi setelah 60 detik untuk meminta OTP baru. |
| POST `/auth/reset` | `identifier, code, password, confirm` | OTP khusus reset dikonsumsi dan semua sesi dicabut. Respons `{ok:true}`. Masuk ulang. |
| GET `/state` | Sesi aktif | Data akun saat ini dan katalog |

Kata sandi baru minimal 10 karakter setelah spasi tepi dipangkas dan maksimal 128 karakter. Kode pemulihan lama tidak diterima. OTP reset hanya dikirim ke email yang tersimpan di akun. Jangan mencatat kode, cookie atau jawaban ke log. Cookie `si_session` memakai HttpOnly dan SameSite=Lax. Sesi biasa berlaku hingga 12 jam, atau 30 hari dengan `remember:true`. Gunakan HTTPS dengan `COOKIE_SECURE=1` untuk deployment di luar lingkungan lokal.

## Riset dan pertukaran

Semua POST di dua tabel berikut memerlukan sesi dan **`as` berupa angka yang sama dengan `uid` dari GET /state**. Server mengembalikan snapshot baru seperti GET /state dengan `uid, users, programs, campus, studies, exchanges, saved, notices`. Hasil dan riwayat versi hanya tersedia bagi pemilik dan anggota aktif. Gunakan snapshot terbaru setelah setiap perubahan.

| POST | Properti tambahan | Fungsi |
| --- | --- | --- |
| `/create` | Definisi riset, opsional `team: {name, identifier}` | Membuat formulir |
| `/edit` | `id, revision` dan definisi lengkap | Menolak revisi usang |
| `/pause` | `id, paused` boolean | Mengarsipkan atau membuka kembali |
| `/delete` | `id, confirmed:true, deleteState` dari snapshot | Hapus setelah konfirmasi. Pertukaran aktif harus selesai dulu. |
| `/save` | `id, saved` boolean | Mengatur penanda |
| `/read` | Tidak ada | Menandai notifikasi sudah dibaca |
| `/volunteer` | `id` riset dan isian | Mengirim respons sukarela |

| POST | Properti tambahan | Perubahan |
| --- | --- | --- |
| `/offer` | `id` riset tujuan dan `own` ID riset individu atau tim, opsional `peer` ID penerima (default ketua) | Ajakan baru berstatus `pending` |
| `/accept`, `/reject` | `id` pertukaran | Penerima memilih `active` atau `rejected` |
| `/cancel` | `id` pertukaran | Pengirim menarik ajakan tertunda |
| `/requestCancel` | `id` pertukaran | Minta pembatalan saat aktif |
| `/approveCancel`, `/declineCancel` | `id` pertukaran | Pasangan menyetujui atau menolak pembatalan |
| `/submit` | `id` pertukaran dan isian riset pasangan | Jawaban pertama terkunci hingga keduanya mengirim dan status menjadi `done` |

### Tim

POST `/team` memakai `as`, `id` riset dan `op`. Untuk tim demo gunakan identifier `demo-17` untuk Nara. Untuk akun biasa gunakan NIM atau email kampus yang terdaftar.

| op | Parameter dan izin |
| --- | --- |
| start | Pemilik individu mengirim `name` dan opsional `identifier` |
| invite | Ketua mengirim `identifier` |
| revoke, transfer, remove | Ketua mengirim `target` berupa ID mahasiswa |
| join, decline | Penerima undangan |
| leave | Anggota aktif selain ketua |

`members` mencakup ketua dan anggota aktif. `invited` berlaku bagi pengguna saat ini. Hanya ketua menerima `pendingMembers`. Tim menerima `history`, `workload` dan `contributions`. Untuk tautan kelompok, gunakan pasangan `id` dan `peer` dari `offers` sebagai `own` dan `peer`. Ajakan hanya dapat dijawab oleh penerimanya.

Waktu berupa milidetik Unix. `deadline` berlaku selama 72 jam setelah diterima. Jika ada permintaan pembatalan, batas respons `cancelDue` adalah 24 jam dengan tenggat awal tetap berlaku. Lihat [alur status](architecture.md#response-visibility).

### Contoh membuat riset

POST `/api/create` dengan sesi demo Raka. Ganti `as` sesuai identitas aktif.

```json
{
  "as": 1,
  "type": "survey",
  "title": "Akses materi kuliah",
  "desc": "Evaluasi pengalaman memakai LMS kampus.",
  "minutes": 2,
  "target": 5,
  "topics": ["Pendidikan"],
  "audience": [],
  "questions": [
    {"text": "Materi mudah ditemukan?", "type": "choice", "options": ["Ya", "Tidak"], "required": true}
  ]
}
```

- Judul 5–100 karakter, deskripsi 10–800, durasi 1–60 menit dan target bilangan bulat positif sesuai kapasitas. `audience:[]` menerima semua prodi. Untuk `type:"app"`, sertakan `url` HTTP(S) dan `task` 5–600 karakter.
- 1–60 pertanyaan dengan `text, type` dan opsional `required, help`. Jenis `choice, multi, dropdown` memakai 1–50 opsi berbeda. Jenis lainnya meliputi `short, text, number, email, date, time, scale, rating`. Lihat [aturan validasi](../shared/questions.js).
- `posterUpload` menerima data URL base64 JPEG, PNG atau WebP hingga 5 MiB dan 25 megapiksel. Saat mengedit, abaikan properti untuk mempertahankan poster atau kirim `null` untuk menghapusnya.

### Contoh isian

Untuk responden dengan UID 2 dan riset contoh ber-ID 18, POST `/api/volunteer` berikut mengirim satu pilihan. Ganti ID dan versi dengan nilai aktual.

```json
{"as":2,"id":18,"version":1,"consent":true,"answers":["Ya"]}
```

Pertanyaan pertama suatu bagian dapat memuat `section: {id, title, desc}` dengan ID unik. Pada satu pertanyaan `choice` atau `dropdown` per bagian, `routes` mengikuti indeks opsi, lalu opsi bebas jika ada. Gunakan string kosong untuk urutan biasa, ID bagian sesudahnya untuk melompat, atau `end` untuk selesai setelah bagian ini. Server mengosongkan nilai dari bagian yang dilewati.

Untuk `grid` dan `multiGrid`, isi `rows` (1–20 label) dan `options` (1–12 kolom). Jawaban berupa satu string per baris atau satu array string per baris untuk `multiGrid`. Semua baris wajib jika pertanyaan wajib. Pada `choice` dan `multi`, `other:true` mengizinkan satu nilai berawalan `Lainnya: ` diikuti 1–200 karakter.

Urutan dan panjang `answers` mengikuti pertanyaan. Gunakan string termasuk untuk angka dan skala, serta array string untuk `multi`. Kolom opsional kosong memakai `""` atau `[]`. Minimal satu jawaban terisi. Untuk uji aplikasi sertakan `visited:true` setelah menjalankan tugas.

## Tautan dan poster

- GET `/isi/{share_key}` mengatur cookie tamu `si_guest`. Respons memuat `study, campus, owner, account, name, offers, programs` atau `{reason,title}` bila partisipasi terhalang. Pertahankan cookie dan nilai `account` dari respons.
- POST `/isi/{share_key}` menerima isian dengan `account` (UID atau `null`). Tamu juga mengirim `campusConfirmed:true` dan `program`. Respons sukses `{sent:true}`. Untuk ajakan, kirim `{account,action:"offer",own}` dengan sesi aktif. Respons `{offered:true}`.
- GET `/poster/{uuid}` dan GET `/poster/{uuid}/small` mengembalikan gambar WebP tanpa sesi, bukan JSON.

## Kesalahan

Respons gagal berbentuk `{"error":"pesan"}`. Baca status HTTP sebelum memproses data.

| HTTP | Kondisi |
| --- | --- |
| 400 | Format, ukuran, kredensial, versi formulir, kepemilikan atau status tindakan tidak valid |
| 401 | Sesi diperlukan atau habis |
| 403 | Metode, origin, tipe konten atau cookie tamu tidak sesuai. Rute lama `/switch` diblokir. |
| 404 | Poster tidak ditemukan |
| 429 | Lebih dari 15 permintaan autentikasi selain logout per IP dalam satu menit |
| 500 | Kesalahan internal |

Batas panjang badan permintaan adalah 9 juta unit string JavaScript untuk create/edit terautentikasi, 2 juta untuk POST lain. Referensi implementasi [router](../server/index.js), [akun](../server/auth.js) dan [operasi data](../server/store.js).
