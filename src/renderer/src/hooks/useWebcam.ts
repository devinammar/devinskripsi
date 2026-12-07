import { useEffect, useRef, useState } from 'react'

export function useWebcam() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let aktif: MediaStream | null = null
    let batal = false

    navigator.mediaDevices
      .getUserMedia({ video: { width: 1280, height: 720 }, audio: false }) 
      // bisa dicoba dgn ganti jadi width: 640, height: 480 
      .then((s) => {
        if (batal) {
          s.getTracks().forEach((t) => t.stop())
          return
        }
        aktif = s
        if (videoRef.current) videoRef.current.srcObject = s
        setStream(s)
      })
      .catch((e) => {
        console.error('Webcam error:', e.name, e.message)
        setError('Webcam tidak bisa diakses')
      })

    return () => {
      batal = true
      aktif?.getTracks().forEach((t) => t.stop())
    }
  }, [])

  return { videoRef, stream, error }
}

// _________________________________________________________________________________

// ini yg lama

// import { useEffect, useRef, useState } from 'react'

// export function useWebcam() {
//   const videoRef = useRef<HTMLVideoElement>(null)
//   const [error, setError] = useState<string | null>(null)

//   useEffect(() => {
//     let stream: MediaStream | null = null
//     let cancelled = false

//     navigator.mediaDevices
//       .getUserMedia({ video: { width: 1280, height: 720 }, audio: false })
//       .then((s) => {
//         // kalau komponen sudah keburu hilang, langsung matikan webcam
//         if (cancelled) {
//           s.getTracks().forEach((t) => t.stop())
//           return
//         }
//         stream = s
//         if (videoRef.current) videoRef.current.srcObject = s
//       })
//       .catch(() => setError('Webcam tidak bisa diakses'))

//     return () => {
//       cancelled = true
//       stream?.getTracks().forEach((t) => t.stop())
//     }
//   }, [])

//   return { videoRef, error }
// }