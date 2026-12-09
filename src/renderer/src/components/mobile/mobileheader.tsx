

// ___________________________________________________________________________

import titikTiga from '@renderer/assets/icons/titiktiga.png'

interface MobileHeaderProps {
  tersambung: boolean
  onMenu: () => void
}

export function MobileHeader({ tersambung, onMenu }: MobileHeaderProps) {
  return (
    <header className="flex h-14 items-center justify-between bg-white">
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
    </header>
  )
}