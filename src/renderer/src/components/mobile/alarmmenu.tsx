import alarmRed from '@renderer/assets/icons/alarmred.png'
import alarmBlack from '@renderer/assets/icons/alarmblack.png'

interface AlarmMenuProps {
  nyala: boolean
  onToggle: () => void
}

// tombol alarm yang muncul saat ikon titik tiga ditekan: "Alarm" (merah) -> "Matikan" (hitam)
export function AlarmMenu({ nyala, onToggle }: AlarmMenuProps) {
  return (
    <div className="absolute right-0 top-full z-10 rounded-bl-[12px] bg-white shadow-md">
      <button
        type="button"
        onClick={onToggle}
        className="flex h-14 w-32 items-center justify-end gap-4 pr-4"
      >
        <span className={`text-p ${nyala ? 'text-black' : 'text-red'}`}>
          {nyala ? 'Matikan' : 'Alarm'}
        </span>
        <img src={nyala ? alarmBlack : alarmRed} alt="" className="h-6 object-contain" />
      </button>
    </div>
  )
}