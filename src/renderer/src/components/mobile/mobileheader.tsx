import titikTiga from '@renderer/assets/icons/titiktiga.png'

// warna outline bawah header (kiri -> kanan)
export type SudutBawah = {
  kiriBawah: string
  kananBawah: string
}

// ubah di sini, atau timpa lewat prop `sudut`
const SUDUT_BAWAAN: SudutBawah = {
  kiriBawah: '#d4e1ea',
  kananBawah: '#ffffff'
}

// glassmorphism putih (header: shadow luar dibuang, kilau inset dipertahankan)
const glass2 =
  'overflow-hidden text-navy backdrop-blur-lg backdrop-saturate-150 ' +
  'bg-[image:radial-gradient(120%_90%_at_10%_0%,rgba(255,255,255,0.8),transparent_55%),linear-gradient(135deg,rgba(255,255,255,0.75)_0%,rgba(232,239,249,0.85)_55%,rgba(220,231,246,0.78)_100%)] ' +
  'shadow-[0_14px_30px_-12px_rgba(70,100,160,0.42),inset_0_1px_0_rgba(255,255,255,0.95),inset_0_-8px_14px_-8px_rgba(150,185,230,0.25)]'

interface MobileHeaderProps {
  tersambung: boolean
  onMenu: () => void
  sudut?: Partial<SudutBawah> // timpa warna outline bawah
  tebal?: number // tebal outline dalam px (bawaan 2)
}

export function MobileHeader({ tersambung, onMenu, sudut, tebal = 2 }: MobileHeaderProps) {
  const warna = { ...SUDUT_BAWAAN, ...sudut }

  return (
    <header className={`relative flex h-14 items-center justify-between ${glass2}`}>
      <div className="flex items-center gap-3">
        <span
          className={`h-3 w-3 ml-4 rounded-full ${tersambung ? 'bg-green1' : 'bg-yellow1'}`}
        />
        <p className="text-p text-black">
          {tersambung ? 'Perangkat tersambung' : 'Perangkat belum tersambung'}
        </p>
      </div>

      <button
        type="button"
        onClick={onMenu}
        aria-label="Menu"
        className="flex h-10 w-10 items-center justify-center mr-2"
      >
        <img src={titikTiga} alt="" className="h-6 w-6 object-contain" />
      </button>

      {/* outline cuma di sisi bawah */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0"
        style={{
          height: tebal,
          backgroundImage: `linear-gradient(to right, ${warna.kiriBawah}, ${warna.kananBawah})`
        }}
      />
    </header>
  )
}

// ___________________________________________________________________________

// import titikTiga from '@renderer/assets/icons/titiktiga.png'

// interface MobileHeaderProps {
//   tersambung: boolean
//   onMenu: () => void
// }

// export function MobileHeader({ tersambung, onMenu }: MobileHeaderProps) {
//   return (
//     <header className="flex h-14 items-center justify-between bg-white">
//       <div className="flex items-center gap-3">
//         <span
//           className={`h-3 w-3 ml-4 rounded-full ${tersambung ? 'bg-green1' : 'bg-yellow1'}`}
//         />
//         <p className="text-p text-black">
//           {tersambung ? 'Perangkat tersambung' : 'Perangkat belum tersambung'}
//         </p>
//       </div>

//       <button
//         type="button"
//         onClick={onMenu}
//         aria-label="Menu"
//         className="flex h-10 w-10 items-center justify-center mr-2"
//       >
//         <img src={titikTiga} alt="" className="h-6 w-6 object-contain" />
//       </button>
//     </header>
//   )
// }