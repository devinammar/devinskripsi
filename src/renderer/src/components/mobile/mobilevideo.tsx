import { useEffect, useRef } from 'react'

interface MobileVideoProps {
  stream: MediaStream | null
  onClick?: () => void
}

// area tampilan monitoring: video dari laptop, atau placeholder abu-abu kalau belum ada
export function MobileVideo({ stream, onClick }: MobileVideoProps) {
  const ref = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const v = ref.current
    if (!v) return
    v.srcObject = stream
    if (stream) v.play().catch(() => {})
  }, [stream])

  return (
    <div
      onClick={onClick}
      className="relative flex h-full w-full items-center justify-center bg-[#4f4f4f]"
    >
      <video
        ref={ref}
        autoPlay
        playsInline
        muted
        className={`absolute inset-0 h-full w-full bg-black object-contain ${stream ? '' : 'hidden'}`}
      />
    </div>
  )
}