import { convertGoogleForm } from '../shared/googleForms.js'

const scope = 'https://www.googleapis.com/auth/forms.body.readonly'
let loading
export async function prepareForms() {
  if (import.meta.env.MODE === 'portfolio') return ''
  const res = await fetch('/api/forms-config')
  if (!res.ok) throw Error('Konfigurasi impor tidak tersedia. Muat ulang halaman.')
  const { clientId } = await res.json()
  if (!clientId) return ''
  if (!window.isSecureContext) throw Error('Gunakan HTTPS atau localhost untuk menghubungkan Google.')
  if (!window.google?.accounts?.oauth2) {
    loading ??= new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.src = 'https://accounts.google.com/gsi/client'
      script.onload = resolve
      script.onerror = () => {
        loading = null
        reject(Error('Google gagal dimuat. Periksa koneksi atau gunakan JSON.'))
      }
      document.head.append(script)
    })
    await loading
  }
  return clientId
}

// Called directly from the button so the OAuth popup retains user activation.
export function previewForm(clientId, id, signal) {
  return new Promise((resolve, reject) => {
    const client = window.google.accounts.oauth2.initTokenClient({
      client_id: clientId, scope, include_granted_scopes: false, prompt: 'select_account',
      error_callback: () => reject(Error('Jendela Google ditutup atau diblokir. Izinkan pop-up lalu coba lagi.')),
      callback: async result => {
        if (signal.aborted) return
        if (result.error || !result.access_token)
          return reject(Error('Izin baca belum diberikan. Pilih akun yang dapat mengedit formulir.'))
        try {
          const res = await fetch('https://forms.googleapis.com/v1/forms/' + id, {
            headers: { Authorization: 'Bearer ' + result.access_token },
            credentials: 'omit', redirect: 'error', cache: 'no-store', signal,
          })
          if (!res.ok) return reject(Error({
            401: 'Sesi Google berakhir. Hubungkan ulang akun.',
            403: 'Akses ditolak. Periksa akun editor, izin kampus dan aktivasi Google Forms API.',
            404: 'Formulir tidak ditemukan. Periksa tautan editor dan akun Google.',
            429: 'Kuota Google sementara habis. Coba lagi nanti.',
          }[res.status] || 'Gagal membaca formulir. Periksa tautan dan coba lagi.'))
          const form = await res.json()
          resolve(convertGoogleForm(form))
        } catch (error) {
          reject(error instanceof TypeError ? Error('Gagal membaca Google Forms. Periksa koneksi.') : error)
        }
      },
    })
    client.requestAccessToken()
  })
}
