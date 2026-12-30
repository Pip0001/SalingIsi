const examples = {
  kantin: [
    'Kantin Digital',
    'Pilih menu untuk diambil di kantin',
    'pesanan',
    [
      ['Soto Ayam', 'Rp15.000'],
      ['Nasi Ayam', 'Rp17.000'],
      ['Es Teh', 'Rp4.000'],
    ],
  ],
  ruang: [
    'Ruang Diskusi',
    'Pilih ruang dan jam tersedia',
    'reservasi',
    [
      ['Ruang A', '10.00'],
      ['Ruang B', '13.00'],
      ['Ruang C', '14.00'],
    ],
  ],
  pustaka: [
    'Perpustakaan',
    'Pilih buku yang ingin dipinjam',
    'peminjaman',
    [
      ['Dasar Pemrograman', '7 hari'],
      ['Desain Interaksi', '14 hari'],
      ['Jaringan Komputer', '7 hari'],
    ],
  ],
}
const key = new URLSearchParams(location.search).get('modul')
const [title, prompt, kind, items] = Object.hasOwn(examples, key) ? examples[key] : examples.kantin
const box = document.querySelector('section')
document.querySelector('h1').textContent = title
function button(label, action, primary = false) {
  const el = document.createElement('button')
  el.innerHTML = label
  el.onclick = action
  if (primary) el.className = 'ok'
  box.append(el)
}
function menu() {
  box.innerHTML = '<b>' + prompt + '</b>'
  for (const [name, value] of items)
    button(name + '<span>' + value + '</span>', () => {
      box.innerHTML = '<b>Ringkasan ' + kind + '</b><p>' + name + ' · ' + value + '</p>'
      button(
        'Konfirmasi ' + kind,
        () => {
          box.innerHTML = '<b>Berhasil dikonfirmasi!</b><p>' + name + ' · ' + value + '</p>'
          button('Coba lagi', menu)
        },
        true,
      )
      button('Ubah pilihan', menu)
    })
}
menu()
