import { useNavigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { Button1 } from '@renderer/components/button1'
import { Button2 } from '@renderer/components/button2'
import { Notification } from '@renderer/components/notification'
import { Areacamera } from '@renderer/components/areacamera'
import { Status } from '@renderer/components/status'
import { useWebRTC } from '@renderer/hooks/useWebRTC'
import { useWatch } from '@renderer/hooks/useWatch'
import { WatchDebug } from '@renderer/components/watchmode/watchdebug'
import { WatchOverlay } from '@renderer/components/watchmode/watchoverlay'

export function Area1() {
  const [connected, setConnected] = useState(false) // dari server di laptop (HP sudah pairing)
  const [started, setStarted] = useState(false)
  const [showWarning, setShowWarning] = useState(false)
  const [link, setLink] = useState('') // alamat server laptop + kode pairing
  const [stream, setStream] = useState<MediaStream | null>(null) // stream webcam
  const navigate = useNavigate()

  // kirim video webcam ke HP selama mode pengawasan berjalan dan HP tersambung
  useWebRTC(stream, started && connected)

  // kirim frame webcam ke Python (YOLO -> MTCNN -> ArcFace) selama mode pengawasan berjalan
  const watch = useWatch(started ? stream : null)

  useEffect(() => {
    // link berubah tiap kode berganti, jadi diambil ulang tiap ada kabar
    const segarkanLink = (): void => {
      window.api.serverInfo().then((s) => setLink(s.url))
    }
    const berhenti = window.api.onDeviceStatus((c) => {
      setConnected(c)
      segarkanLink()
    })

    // membuka halaman Pengawasan = sesi baru: token lama dihapus, kode baru
    window.api.resetPairing().then(segarkanLink)

    return () => {
      berhenti()
      window.api.resetPairing() // keluar dari halaman = sesi berakhir
    }
  }, [])

  const handleStart = () => {
    if (!connected) {
      setShowWarning(true)
      return
    }
    setShowWarning(false)
    setStarted(true)
  }

  const handleStop = () => {
    setStarted(false)
    navigate('/')
  }

  return (
    <div className="flex min-h-screen flex-col p-10 min-[1920px]:w-[1920px] min-[1920px]:justify-self-center">
      <Areacamera onStream={setStream}>
        {/* kotak di wajah: hijau = pemilik, merah = asing */}
        {started && <WatchOverlay tampil={watch.tampil} />}

        {!started && (
          <div className="relative">
            {showWarning && !connected && (
              <Notification className="absolute bottom-full left-1/2 mb-4 -translate-x-1/2 whitespace-nowrap">
                Mode pengawasan belum bisa dimulai, belum ada perangkat yang tersambung
              </Notification>
            )}
            <Button1
              variant="glass1"
              tebal={2}
              onClick={handleStart}
              className="bg-[image:radial-gradient(120%_90%_at_8%_0%,rgba(255,255,255,0.40),transparent_55%),linear-gradient(135deg,rgba(25,42,86,0.74)_0%,rgba(38,62,132,0.88)_55%,rgba(30,52,116,0.94)_100%)]!"
            >
              Mulai Mode Pengawasan
            </Button1>
          </div>
        )}
      </Areacamera>

      <div className="mt-10 flex items-start gap-6">
        {started ? (
          <Button1 variant="glass1" tebal={2} className="hover:!shadow-none" onClick={handleStop}>
            Hentikan Mode Pengawasan
          </Button1>
        ) : (
          <Button2 variant="glass" tebal={2} onClick={() => navigate('/')}>
            Kembali ke beranda
          </Button2>
        )}

        {/* panel hasil deteksi (sementara, untuk pengujian) */}
        {started && <WatchDebug watch={watch} />}
      </div>

      <div className="mt-30 flex items-end justify-between gap-8">
        <div className="w-[540px] shrink-0">
          <p className="text-h2 font-semibold text-navy2">{link}</p>
          <p className="text-p text-black">
            Buka link ini di browser pada perangkat smartphone anda untuk menghubungkan dan memulai
            real-time monitoring
          </p>
        </div>
        <Status connected={connected} />
      </div>
    </div>
  )
}

// ________________________________________________________________________

// ini yg lama

// import { useNavigate } from 'react-router-dom'
// import { useEffect, useState } from 'react'
// import { Button1 } from '@renderer/components/button1'
// import { Button2 } from '@renderer/components/button2'
// import { Areacamera } from '@renderer/components/areacamera'
// import { Status } from '@renderer/components/status'

// export function Area1() {
//   const [connected, setConnected] = useState(false) // nanti dari Socket.IO
//   const [started, setStarted] = useState(false)
//   const [showWarning, setShowWarning] = useState(false)
//   const [link, setLink] = useState('') // alamat server laptop, dibuka dari HP
//   const navigate = useNavigate()

//   useEffect(() => {
//     window.api.serverInfo().then((s) => setLink(s.url))
//   }, [])

//   const handleStart = () => {
//     if (!connected) {
//       setShowWarning(true)
//       return
//     }
//     setShowWarning(false)
//     setStarted(true)
//   }

//   const handleStop = () => {
//     setStarted(false)
//     navigate('/')
//   }

//   return (
//     <div className="flex min-h-screen flex-col p-10 min-[1920px]:w-[1920px] min-[1920px]:justify-self-center">
//       <Areacamera>
//         {!started && (
//           <div className="relative">
//             {showWarning && !connected && (
//               <p className="absolute bottom-full left-1/2 mb-4 -translate-x-1/2 whitespace-nowrap rounded-lg bg-white px-6 py-3 text-center text-p text-black">
//                 Mode pengawasan belum bisa dimulai, belum ada perangkat yang tersambung
//               </p>
//             )}
//             <Button1 variant="primary" onClick={handleStart}>
//               Mulai Mode Pengawasan
//             </Button1>
//           </div>
//         )}
//       </Areacamera>

//       <div className="mt-10">
//         {started ? (
//           <Button1 variant="primary" onClick={handleStop}>
//             Hentikan Mode Pengawasan
//           </Button1>
//         ) : (
//           <Button2 variant="primary" onClick={() => navigate('/')}>
//             Kembali ke beranda
//           </Button2>
//         )}
//       </div>

//       <div className="mt-30 flex items-end justify-between gap-8">
//         <div className="w-[540px] shrink-0">
//           <p className="text-h2 font-semibold text-navy2">{link}</p>
//           <p className="text-p text-black">
//             Buka link ini di browser pada perangkat smartphone anda untuk menghubungkan dan memulai real-time monitoring
//           </p>
//         </div>
//         <Status connected={connected} />
//       </div>

//       {/* SEMENTARA, hapus nanti: simulasi HP tersambung/putus */}
//       <button
//         onClick={() => setConnected((c) => !c)}
//         className="fixed top-2 right-2 text-p underline"
//       >
//         toggle connected
//       </button>
//     </div>
//   )
// }

// ________________________________________________________________________

// ini hanya layout

// import { Button1 } from '@renderer/components/button1'
// import { Button2 } from '@renderer/components/button2'
// import { Areacamera } from '@renderer/components/areacamera'

// export function Area1() {
//   return (
//     <div className="h-screen min-[1920px]:w-[1920px] min-[1920px]:justify-self-center">
//         <div>
//             areacamera
//             <Button1 variant="primary">Ambil Gambar</Button1>
//         </div>
//         <div>
//         <Button2 variant="primary">Ambil Gambar</Button2>
//             link
//             text
//             status
//         </div>
//     </div>
//   )
// }
