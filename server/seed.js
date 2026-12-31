import { departments, programs } from './campus.js'
export { campus, programs } from './campus.js'

// Demo identities should not change when the admissions list is reordered.
const demoPrograms = [
  'Teknik Informatika', 'Sistem Informasi', 'Teknologi Rekayasa Komputer',
  'Animasi', 'Teknik Komputer (Magister Terapan)',
]
const roster = [
  ['Raka Pratama', 0],
  ['Nadia Putri', 1],
  ['Dimas Saputra', 0],
  ['Alya Maharani', 3],
  ['Fajar Ramadhan', 2],
  ['Siti Aisyah', 4],
  ['Keisha Amanda', 1],
  ['Rizky Aditya', 0],
  ['Zahra Nuraini', 0],
  ['Arif Wibowo', 2],
  ['Kevin Wijaya', 4],
  ['Clara Permata', 3],
  ['Bagas Maulana', 0],
  ['Tasya Kirana', 1],
  ['Intan Safitri', 3],
  ['Rio Kurniawan', 4],
  ['Nara Wijaya', 0],
]
export const users = roster.map(([name, p], i) => {
  const program = programs.includes(demoPrograms[p]) ? demoPrograms[p] : programs[p % programs.length]
  return {
    id: i + 1,
    name,
    program,
    department: Object.keys(departments).find(d => departments[d].includes(program)),
    nim: '23' + (p + 11) + String(i + 1).padStart(4, '0'),
  }
})
const choice = (text, ...options) => ({ type: 'choice', text, options })
const scale = (text) => ({ type: 'scale', text })
const free = (text) => ({ type: 'text', text })
const appQuestions = [
  choice(
    'Apakah kamu berhasil menyelesaikan tugas?',
    'Ya, tanpa kendala',
    'Ya, dengan bantuan',
    'Belum berhasil',
  ),
  scale('Langkah-langkah di aplikasi mudah dipahami.'),
  free('Bagian mana yang paling membantu atau perlu diperbaiki?'),
]
function quiz(topic, title, minutes, target, desc, question, statement, feedback) {
  return {
    type: 'survey',
    topic,
    title,
    minutes,
    target,
    desc,
    questions: [question, scale(statement), free(feedback)],
  }
}
function app(topic, title, minutes, target, desc, task, id) {
  return {
    type: 'app',
    topic,
    title,
    minutes,
    target,
    desc,
    task,
    url: '/uji.html?modul=' + id,
    questions: appQuestions,
  }
}
const freq = (text) =>
  choice(text, 'Setiap hari', 'Beberapa kali seminggu', 'Sesekali', 'Tidak pernah')
const studies = [
  quiz(
    'Pendidikan',
    'Pengalaman Mahasiswa Menggunakan LMS Kampus',
    5,
    12,
    'Riset ini mengevaluasi kenyamanan mahasiswa saat mengakses materi dan tugas melalui LMS kampus.',
    freq('Seberapa sering kamu membuka LMS kampus?'),
    'Saya mudah menemukan materi kuliah di LMS.',
    'Apa yang ingin kamu perbaiki dari LMS kampus?',
  ),
  quiz(
    'Kecerdasan Buatan (AI)',
    'Pengaruh AI terhadap Produktivitas Belajar Mahasiswa',
    5,
    12,
    'Saya ingin mengetahui bagaimana mahasiswa memanfaatkan asisten AI untuk belajar mandiri dan menyelesaikan tugas kuliah.',
    freq('Seberapa sering kamu menggunakan AI untuk belajar?'),
    'AI membantu saya memahami materi kuliah lebih cepat.',
    'Ceritakan pengalaman atau alasanmu memilih untuk tidak memakai AI.',
  ),
  app(
    'Desain & UX',
    'Uji Usabilitas Aplikasi Kantin Digital Kampus',
    8,
    10,
    'Bantu saya menilai apakah alur pemesanan makanan di kantin digital mudah diikuti. Tidak ada transaksi sungguhan.',
    'Pilih Nasi Ayam, tambahkan ke pesanan, lalu konfirmasi untuk diambil di kantin.',
    'kantin',
  ),
  quiz(
    'Bisnis & Keuangan',
    'Preferensi Mahasiswa dalam Menggunakan E-Wallet',
    3,
    15,
    'Studi tentang pertimbangan mahasiswa dalam menggunakan dompet digital untuk transaksi sehari-hari di kampus.',
    choice(
      'Apa pertimbangan utamamu saat memilih dompet digital?',
      'Keamanan',
      'Promo',
      'Kemudahan',
      'Belum menggunakan',
    ),
    'Saya nyaman bertransaksi dengan dompet digital.',
    'Apa yang membuatmu memilih atau menghindari dompet digital?',
  ),
  app(
    'Kehidupan Kampus',
    'Pengujian Fitur Peminjaman Buku Perpustakaan',
    6,
    10,
    'Evaluasi proses peminjaman buku secara daring melalui prototipe pustaka kampus.',
    'Temukan buku Dasar Pemrograman dan konfirmasi peminjaman buku tersebut.',
    'pustaka',
  ),
  quiz(
    'Pendidikan',
    'Kebiasaan Belajar Coding secara Mandiri',
    4,
    14,
    'Saya ingin memahami kebiasaan mahasiswa belajar bahasa pemrograman baru di luar jam kelas.',
    choice(
      'Sumber belajar mana yang paling sering kamu gunakan?',
      'Video',
      'Dokumentasi',
      'Kursus',
      'Belum belajar mandiri',
    ),
    'Saya mudah belajar pemrograman secara mandiri.',
    'Apa tantangan terbesarmu saat belajar pemrograman?',
  ),
  quiz(
    'Kesehatan',
    'Dampak Media Sosial terhadap Pola Tidur Mahasiswa',
    5,
    10,
    'Riset ini mempelajari kaitan kebiasaan bermedia sosial sebelum tidur dan waktu istirahat mahasiswa.',
    freq('Seberapa sering kamu membuka media sosial sebelum tidur?'),
    'Saya bisa mengatur waktu penggunaan media sosial dengan baik.',
    'Apa yang biasanya kamu lakukan agar tidur tepat waktu?',
  ),
  app(
    'Desain & UX',
    'Evaluasi Antarmuka Pemesanan Ruang Diskusi',
    10,
    12,
    'Uji alur reservasi ruang untuk diskusi kelompok di kampus.',
    'Pilih Ruang B untuk jadwal pukul 13.00 dan selesaikan reservasi.',
    'ruang',
  ),
  quiz(
    'Rekayasa Perangkat Lunak',
    'Pengalaman Kolaborasi Menggunakan Git',
    5,
    4,
    'Studi tentang praktik mengelola kode dalam proyek kelompok.',
    freq('Seberapa sering kamu memakai Git bersama tim?'),
    'Git memudahkan tim saya mengelola perubahan kode.',
    'Fitur apa yang ingin kamu pelajari lebih lanjut?',
  ),
  quiz(
    'Jaringan Komputer',
    'Kualitas Jaringan Wi-Fi di Lingkungan Kampus',
    3,
    12,
    'Pemetaan area dan waktu saat jaringan kurang stabil.',
    choice(
      'Di mana kamu sering terhubung ke Wi-Fi?',
      'Ruang kelas',
      'Perpustakaan',
      'Kantin',
      'Tidak memakai',
    ),
    'Koneksi kampus cukup stabil untuk belajar.',
    'Area mana yang perlu mendapat perhatian?',
  ),
  app(
    'Desain & UX',
    'Pengalaman Pengguna saat Memesan Menu Kantin',
    7,
    9,
    'Saya menguji keterbacaan daftar menu dan tombol konfirmasi.',
    'Pilih Es Teh, cek harga, lalu lakukan konfirmasi pesanan simulasi.',
    'kantin',
  ),
  quiz(
    'Karier',
    'Minat Mahasiswa Mengikuti Program Magang',
    4,
    15,
    'Mempelajari faktor yang memengaruhi mahasiswa saat mencari magang.',
    choice(
      'Apa prioritasmu saat memilih magang?',
      'Mentor',
      'Lingkup pekerjaan',
      'Uang saku',
      'Lokasi',
    ),
    'Saya mudah menemukan informasi magang yang relevan.',
    'Dukungan seperti apa yang kamu harapkan dari kampus?',
  ),
  quiz(
    'Kehidupan Kampus',
    'Penggunaan Aplikasi Pencatat Tugas Kuliah',
    5,
    12,
    'Penelitian tentang cara mahasiswa memantau tenggat tugas individu dan kelompok.',
    freq('Seberapa sering kamu memakai aplikasi pencatat tugas?'),
    'Pengingat digital membantu saya mengumpulkan tugas tepat waktu.',
    'Bagaimana caramu mengatur tugas sehari-hari?',
  ),
  app(
    'Desain & UX',
    'Evaluasi Tampilan Katalog Buku Digital',
    6,
    12,
    'Uji kemudahan melihat koleksi pustaka dan memilih buku.',
    'Pinjam buku Desain Interaksi dan periksa pesan konfirmasinya.',
    'pustaka',
  ),
  quiz(
    'Pendidikan',
    'Efektivitas Video untuk Pembelajaran Daring',
    5,
    10,
    'Menggali preferensi mahasiswa saat belajar dari rekaman kuliah.',
    choice(
      'Berapa durasi video belajar yang kamu sukai?',
      'Di bawah 5 menit',
      '5–15 menit',
      'Lebih dari 15 menit',
    ),
    'Contoh visual membantu pemahaman saya.',
    'Materi apa yang cocok disajikan dalam bentuk video?',
  ),
  quiz(
    'Pendidikan',
    'Kesiapan Mahasiswa Menghadapi Proyek Akhir',
    4,
    10,
    'Meneliti tantangan dalam merancang dan mengerjakan proyek akhir.',
    choice(
      'Sudah sejauh mana persiapanmu?',
      'Menentukan topik',
      'Merancang',
      'Mengerjakan',
      'Belum mulai',
    ),
    'Saya tahu cara menyusun rencana proyek akhir.',
    'Hal apa yang paling kamu butuhkan saat ini?',
  ),
]
// Identify unchanged demo studies created before categories were introduced.
export function demoTopic(owner, title) {
  const original = studies[owner - 1]
  return original && original.title === title ? original.topic : undefined
}

export async function seed(sql) {
  if ((await sql`SELECT id FROM studies LIMIT 1`).length) return
  const now = Date.now()
  for (const [i, s] of studies.entries()) {
    const spec = JSON.stringify({ ...s, audience: i === 8 ? users[0].program : '' })
    await sql`INSERT INTO studies (owner,spec,created)
      VALUES (${i + 1}, ${spec}, ${now - (i + 16) * 3600000})`
  }
  const exchange = (a, b, sa, sb, status, aa, ab, updated) =>
    sql`INSERT INTO swaps ${sql({ a, b, sa, sb, status, aa, ab, updated })}`
  const answers = (id, by) => {
    const s = studies[id - 1]
    const sample = {
      1: [
        'Materi per minggu perlu dikelompokkan.',
        'Pencarian materi sangat membantu.',
        'Tenggat tugas perlu lebih menonjol.',
        'Notifikasi saat dosen mengunggah materi akan sangat membantu.',
      ],
      2: [
        'Saya lebih suka diskusi dengan teman kelompok.',
        'Saya membandingkan penjelasan AI dengan catatan dosen.',
        'Saya pakai untuk membuat latihan mandiri.',
        'Membantu merangkum artikel panjang.',
        'Saya memeriksa lagi referensi yang diberikan AI.',
      ],
      4: [
        'Lebih praktis saat tidak membawa uang tunai.',
        'Mudah melihat riwayat pengeluaran bulanan.',
        'Saya mempertimbangkan biaya isi ulang.',
        'Saya ingin membatasi pengeluaran impulsif.',
      ],
      6: [
        'Memahami pesan kesalahan saat menjalankan program.',
        'Memilih proyek yang cocok untuk pemula.',
        'Menemukan waktu di antara tugas kuliah.',
      ],
      7: [
        'Menaruh ponsel jauh dari tempat tidur.',
        'Memasang pengingat jam tidur.',
        'Mematikan notifikasi setelah jam sembilan.',
      ],
      9: [
        'Cara menggabungkan cabang kode dengan aman.',
        'Mengulas perubahan kode lewat pull request.',
      ],
      10: [
        'Perpustakaan lantai dua.',
        'Kantin terutama saat makan siang.',
        'Laboratorium jaringan dekat tangga.',
      ],
      12: [
        'Informasi lowongan yang diperbarui setiap minggu.',
        'Sesi ulasan portofolio.',
        'Latihan wawancara dengan alumni.',
      ],
      13: [
        'Saya membuat daftar berdasarkan tenggat.',
        'Saya mencatat tugas di kalender ponsel.',
        'Membagi tugas besar ke beberapa target mingguan.',
      ],
      15: [
        'Praktik desain antarmuka.',
        'Tutorial instalasi perangkat lunak.',
        'Simulasi rangkaian elektronik.',
      ],
      16: [
        'Bimbingan penulisan proposal.',
        'Contoh proyek angkatan sebelumnya.',
        'Jadwal konsultasi yang tetap.',
      ],
    }[id] || [
      'Tombol konfirmasi terlihat jelas.',
      'Ukuran teks bisa diperbesar.',
      'Navigasi cukup sederhana.',
      'Saya ingin ada informasi langkah berikutnya.',
    ]
    return JSON.stringify([
      s.questions[0].options[by % s.questions[0].options.length],
      String(3 + (by % 3)),
      sample[by % sample.length],
    ])
  }
  const pairs = {
    1: [14, 15, 16],
    2: [4, 5, 6, 7, 8, 10, 11, 12],
    3: [5, 6, 7, 10, 13],
    4: [5, 6, 7, 8, 9, 10, 11, 12, 13, 14],
    5: [6, 10, 11, 13, 16],
    6: [7, 8],
    7: [10, 12],
    8: [11, 13],
    9: [13],
    10: [11, 14],
    11: [12],
    12: [13],
    13: [15],
  }
  for (const [key, peers] of Object.entries(pairs))
    for (const b of peers) {
      const a = Number(key)
      await exchange(a, b, a, b, 'done', answers(b, a), answers(a, b), now - (a + b) * 59000)
    }
  await exchange(13, 1, 13, 1, 'active', answers(1, 13), null, now - 1200000)
  await exchange(12, 1, 12, 1, 'pending', null, null, now - 260000)
  await sql`INSERT INTO saved VALUES (1,5),(1,8)`
  const notify = (uid, body, created) => sql`INSERT INTO notices ${sql({ uid, body, created })}`
  await notify(1, 'Bagas sudah mengisi risetmu. Giliranmu mengisi riset Bagas.', now - 1200000)
  await notify(1, 'Clara mengajakmu bertukar riset.', now - 260000)
}
