import checklistIcon from '@renderer/assets/icons/checklist.png'
import questionIcon from '@renderer/assets/icons/questionmark.png'

export function Status({ connected }: { connected: boolean }) {
  return (
    <div
      className={`flex items-center justify-end gap-6 rounded-[16px] w-88 h-20 text-p text-black pr-4 ${
        connected ? 'bg-green2' : 'bg-yellow2'
      }`}
    >
      <span>{connected ? 'Perangkat sudah tersambung' : 'Perangkat belum tersambung'}</span>
      <span className="flex h-12 w-12 items-center justify-center rounded-[8px] bg-white">
        <img src={connected ? checklistIcon : questionIcon} alt="" className="h-10" />
      </span>
    </div>
  )
}