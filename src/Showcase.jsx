import React from 'react'
import {
  BrainCircuit, CodeXml, GraduationCap, HeartPulse, Palette, Wallet, BriefcaseBusiness,
  MessagesSquare, Leaf, LibraryBig, Coffee, Telescope, Wifi, Smartphone, Gamepad2,
  LayoutGrid, List, Cpu, ChevronLeft, ChevronRight,
} from 'lucide-react'
import { parentTopic } from '../shared/topics'

const artwork = {
  'Kecerdasan Buatan (AI)': [BrainCircuit, 'iris'],
  'Machine Learning': [BrainCircuit, 'iris'],
  'Jaringan Komputer': [Wifi, 'ocean'],
  'Aplikasi Mobile': [Smartphone, 'iris'],
  'Pengembangan Gim': [Gamepad2, 'peach'],
  Teknologi: [CodeXml, 'ocean'],
  'Desain & UX': [Palette, 'peach'],
  Pendidikan: [GraduationCap, 'ocean'],
  'Bisnis & Keuangan': [Wallet, 'mint'],
  'Kehidupan Kampus': [LibraryBig, 'sand'],
  Kesehatan: [HeartPulse, 'rose'],
  'Sosial & Komunikasi': [MessagesSquare, 'iris'],
  Karier: [BriefcaseBusiness, 'sand'],
  Lingkungan: [Leaf, 'mint'],
  'Gaya Hidup': [Coffee, 'rose'],
  'Internet of Things (IoT)': [Cpu, 'mint'],
}

export function Cover({ study, variant, mini }) {
  const topic = study.topics[0]
  const [Icon, base] = artwork[topic] || artwork[parentTopic(topic)] || [Telescope, 'iris']
  const tones = ['iris', 'ocean', 'mint', 'peach', 'rose', 'sand']
  const tone = tones[(tones.indexOf(base) + variant * 2) % tones.length]
  if (mini) return <span aria-hidden="true" className={'cover tile ' + tone}><Icon size={24} /></span>
  return (
    <div aria-hidden="true" className={'cover ' + tone}>
      <svg viewBox="0 0 380 130" fill="none">
        <path d="M-24 98Q72 -42 182 63T410 22" stroke="white" strokeWidth="44" opacity=".28" />
        <path d="M-16 122C46 35 115 142 185 71S300 7 409 61" stroke="currentColor" strokeDasharray="4 6" opacity=".46" strokeWidth="1.6"/>
        <g transform={variant === 1 ? "rotate(-16 183 50)" : "rotate(13 198 62)"}>
          <rect x="160" y="25" width="86" height="84" rx="20" fill="currentColor" opacity=".72"/>
          <rect x="160" y="21" width="86" height="84" rx="20" stroke="white" fill="currentColor" strokeWidth="2"/>
        </g>
        <g transform={variant === 1 ? "rotate(9 181 65)" : "rotate(-10 181 65)"}>
          <rect x="138" y="28" width="86" height="80" rx="20" fill="currentColor" opacity=".35"/>
          <rect x="138" y="23" width="86" height="80" rx="20" fill="white"/>
          <Icon x="156" y="38" width="50" height="50" strokeWidth="1.8"/>
        </g>
        <path d="M113 34l3 9 9 3-9 3-3 9-3-9-9-3 9-3zM265 80l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="currentColor"/>
        <circle cx="88" cy="91" r="6" fill="white"/>
        <circle cx="289" cy="42" r="6" stroke="currentColor" strokeWidth="3"/>
        <path d="M63 37h10m-5-5v10m242 49h12m-6-6v12" stroke="white" strokeWidth="3" strokeLinecap="round"/>
      </svg>
    </div>
  )
}

export function Pager({ page, pages, onPage }) {
  if (pages <= 1) return null
  const start = Math.max(2, Math.min(page - 1, pages - 3))
  const end = Math.min(pages - 1, start + 2)
  const number = n => (
    <button key={n} aria-label={'Halaman ' + n} aria-current={page === n ? 'page' : undefined}
      onClick={() => onPage(n)}>{n}</button>
  )
  return (
    <div role="navigation" className="study-pages" aria-label="Halaman riset">
      <button aria-label="Halaman sebelumnya" disabled={page === 1} onClick={() => onPage(page - 1)}><ChevronLeft size={18}/></button>
      {number(1)}
      {start > 2 && <span>…</span>}
      {Array.from({ length: end - start + 1 }, (_, i) => number(start + i))}
      {end < pages - 1 && <span>…</span>}
      {number(pages)}
      <button aria-label="Halaman berikutnya" disabled={page === pages} onClick={() => onPage(page + 1)}><ChevronRight size={18}/></button>
    </div>
  )
}

export function ShowcaseBar({ total, offset, pageSize, compact, setCompact }) {
  return (
    <div className="showcase-bar">
      <span role="status">{total ? (offset + 1) + '–' + Math.min(offset + pageSize, total) + ' dari ' + total + ' riset' : '0 riset'}</span>
      <div role="group" aria-label="Tampilan riset">
        <button aria-pressed={!compact} onClick={() => setCompact(false)}><LayoutGrid size={15}/>Kartu</button>
        <button aria-pressed={compact} onClick={() => setCompact(true)}><List size={17}/>Daftar</button>
      </div>
    </div>
  )
}
