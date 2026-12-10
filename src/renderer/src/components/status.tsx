import type { CSSProperties } from 'react'
import checklistIcon from '@renderer/assets/icons/checklist.png'
import questionIcon from '@renderer/assets/icons/questionmark.png'

// warna outline per sudut
type Sudut = {
  kiriAtas: string
  kananAtas: string
  kananBawah: string
  kiriBawah: string
}

// ===== warna outline (ubah di sini) =====
const SUDUT_TERSAMBUNG: Sudut = {
  kiriAtas: '#FFFFFF',
  kananAtas: '#9DE7C5',
  kananBawah: '#FFFFFF',
  kiriBawah: '#e9f8f1'
}

const SUDUT_BELUM: Sudut = {
  kiriAtas: '#FFFFFF',
  kananAtas: '#FBE0B0',
  kananBawah: '#FFFFFF',
  kiriBawah: '#f4f0e8'
}

const TEBAL = 2 // tebal outline (px)
const LEBAR_SISI = 16 // lebar strip kiri/kanan (px), kira-kira sebesar radius sudut

// glassmorphism: tersambung = hijau mint, belum tersambung = kuning krem
const gayaTersambung =
  'text-green1 ' +
  'bg-[image:linear-gradient(120deg,rgba(226,241,233,0.88)_0%,rgba(196,236,221,0.92)_55%,rgba(184,232,213,0.96)_100%)] ' +
  'shadow-[0_14px_30px_-12px_rgba(40,120,95,0.38),inset_0_1px_0_rgba(255,255,255,0.85)]'

const gayaBelum =
  'text-[#DA9732] ' +
  'bg-[image:linear-gradient(120deg,rgba(254,244,224,0.9)_0%,rgba(252,230,189,0.92)_55%,rgba(250,221,168,0.96)_100%)] ' +
  'shadow-[0_14px_30px_-12px_rgba(180,120,30,0.35),inset_0_1px_0_rgba(255,255,255,0.85)]'

// cincin outline: 4 gradien sisi (atas, bawah, kiri, kanan) yang di-mask jadi garis tipis
function gayaCincin(s: Sudut, tebal: number): CSSProperties {
  const mask = 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)'
  return {
    padding: tebal,
    backgroundImage: [
      `linear-gradient(to bottom, ${s.kiriAtas}, ${s.kiriBawah})`,
      `linear-gradient(to bottom, ${s.kananAtas}, ${s.kananBawah})`,
      `linear-gradient(to right, ${s.kiriAtas}, ${s.kananAtas})`,
      `linear-gradient(to right, ${s.kiriBawah}, ${s.kananBawah})`
    ].join(','),
    backgroundSize: `${LEBAR_SISI}px 100%, ${LEBAR_SISI}px 100%, 100% 50%, 100% 50%`,
    backgroundPosition: 'left top, right top, left top, left bottom',
    backgroundRepeat: 'no-repeat',
    backgroundOrigin: 'border-box',
    WebkitMask: mask,
    mask,
    WebkitMaskComposite: 'xor',
    maskComposite: 'exclude'
  }
}

export function Status({ connected }: { connected: boolean }) {
  return (
    <div
      className={`relative flex items-center justify-end gap-6 rounded-[16px] w-88 h-20 text-p pr-4 backdrop-blur-md ${
        connected ? gayaTersambung : gayaBelum
      }`}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-[inherit]"
        style={gayaCincin(connected ? SUDUT_TERSAMBUNG : SUDUT_BELUM, TEBAL)}
      />
      <span>{connected ? 'Perangkat sudah tersambung' : 'Perangkat belum tersambung'}</span>
      <span className="flex h-12 w-12 items-center justify-center rounded-[10px] bg-white/95 shadow-[0_4px_10px_-4px_rgba(0,0,0,0.18)]">
        <img src={connected ? checklistIcon : questionIcon} alt="" className="h-10" />
      </span>
    </div>
  )
}