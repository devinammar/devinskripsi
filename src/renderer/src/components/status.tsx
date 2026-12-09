import checklistIcon from '@renderer/assets/icons/checklist.png'
import questionIcon from '@renderer/assets/icons/questionmark.png'

// glassmorphism: tersambung = hijau mint, belum tersambung = kuning krem
const gayaTersambung =
  'text-[#1f6a56] border-white/80 ' +
  'bg-[image:linear-gradient(120deg,rgba(226,241,233,0.88)_0%,rgba(196,236,221,0.92)_55%,rgba(184,232,213,0.96)_100%)] ' +
  'shadow-[0_14px_30px_-12px_rgba(40,120,95,0.38),inset_0_1px_0_rgba(255,255,255,0.85)]'

const gayaBelum =
  'text-[#7a4f10] border-white/80 ' +
  'bg-[image:linear-gradient(120deg,rgba(254,244,224,0.9)_0%,rgba(252,230,189,0.92)_55%,rgba(250,221,168,0.96)_100%)] ' +
  'shadow-[0_14px_30px_-12px_rgba(180,120,30,0.35),inset_0_1px_0_rgba(255,255,255,0.85)]'

export function Status({ connected }: { connected: boolean }) {
  return (
    <div
      className={`flex items-center justify-end gap-6 rounded-[16px] border-2 w-88 h-20 text-p pr-4 backdrop-blur-md ${
        connected ? gayaTersambung : gayaBelum
      }`}
    >
      <span>{connected ? 'Perangkat sudah tersambung' : 'Perangkat belum tersambung'}</span>
      <span className="flex h-12 w-12 items-center justify-center rounded-[10px] bg-white/95 shadow-[0_4px_10px_-4px_rgba(0,0,0,0.18)]">
        <img src={connected ? checklistIcon : questionIcon} alt="" className="h-10" />
      </span>
    </div>
  )
}