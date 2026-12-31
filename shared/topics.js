export const otherTopic = 'Lainnya'
export const topics = [
  'Pendidikan',
  'Teknologi',
  'Desain & UX',
  'Kehidupan Kampus',
  'Kesehatan',
  'Sosial & Komunikasi',
  'Bisnis & Keuangan',
  'Karier',
  'Lingkungan',
  'Gaya Hidup',
  otherTopic,
]

export const techGroups = {
  'Pengembangan aplikasi': [
    'Pengembangan Web',
    'Aplikasi Mobile',
    'Rekayasa Perangkat Lunak',
    'Sistem Informasi',
    'Pengembangan Gim',
  ],
  'AI dan data': [
    'Kecerdasan Buatan (AI)',
    'Machine Learning',
    'Sains & Analisis Data',
    'Basis Data',
    'Computer Vision',
    'Pemrosesan Bahasa (NLP)',
  ],
  'Infrastruktur dan keamanan': [
    'Jaringan Komputer',
    'Telekomunikasi',
    'Keamanan Siber',
    'Cloud & DevOps',
  ],
  'Perangkat dan industri': [
    'Internet of Things (IoT)',
    'Sistem Tertanam',
    'Elektronika',
    'Robotika & Mekatronika',
    'Otomasi Industri',
    'Teknik Listrik & Energi',
    'Mesin & Manufaktur',
  ],
  'Media interaktif': [
    'Animasi & Multimedia',
    'Augmented Reality (AR)',
    'Virtual Reality (VR)',
  ],
}

export const techTopics = Object.values(techGroups).flat()
export const parentTopic = topic => techTopics.includes(topic) ? 'Teknologi' : topic
export const matchesTopic = (topic, filter) =>
  !filter || topic === filter || parentTopic(topic) === filter

export function matchesTopics(selected, filters) {
  return !filters.length || selected.some(topic => filters.some(filter => matchesTopic(topic, filter)))
}

export function normalizeTopics(values) {
  if (!Array.isArray(values) || !values.length || values.length > topics.length + techTopics.length ||
      !values.every(value => topics.includes(value) || techTopics.includes(value))) return null
  const selected = [...new Set(values)]
  return selected.some(value => techTopics.includes(value))
    ? selected.filter(value => value !== 'Teknologi')
    : selected
}
