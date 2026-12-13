import { useEffect, type ReactNode } from 'react'
import { useWebcam } from '@renderer/hooks/useWebcam'

export function Areacamera({
  children,
  onStream
}: {
  children?: ReactNode
  onStream?: (s: MediaStream | null) => void
}) {
  const { videoRef, stream } = useWebcam()

  // beri tahu halaman induk kalau stream webcam sudah siap (dipakai untuk WebRTC)
  useEffect(() => {
    onStream?.(stream)
  }, [stream, onStream])

  return (
    <div className="relative h-165 w-full rounded-xl overflow-hidden bg-black">
      <video ref={videoRef} autoPlay playsInline muted className="h-full w-full object-cover" />

      {/* overlay di tengah: tombol "Mulai Mode Pengawasan" + pesan peringatan */}
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-4">
        {children}
      </div>
    </div>
  )
}

// _________________________________________________________________________

// ini yg lama

// import type { ReactNode } from 'react'
// import { useWebcam } from '@renderer/hooks/useWebcam'

// export function Areacamera({ children }: { children?: ReactNode }) {
//   const { videoRef } = useWebcam()

//   return (
//     <div className="relative h-165 w-full overflow-hidden bg-black">
//       <video ref={videoRef} autoPlay playsInline muted className="h-full w-full object-cover" />

//       {/* overlay di tengah: tombol "Mulai Mode Pengawasan" + pesan peringatan */}
//       <div className="absolute inset-0 flex flex-col items-center justify-center gap-4">
//         {children}
//       </div>
//     </div>
//   )
// }