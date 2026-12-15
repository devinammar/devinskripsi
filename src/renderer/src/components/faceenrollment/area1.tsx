import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useWebcam } from '@renderer/hooks/useWebcam'
import { Button1 } from '@renderer/components/button1'
import { Button3 } from '@renderer/components/button3'
import { Bigboxenrollment } from '@renderer/components/bigboxenrollment'
import { Smallboxenrollment } from '@renderer/components/smallboxenrollment'
import faceIcon from '@renderer/assets/icons/faceicon.png'

const STEPS = [
  'Foto 1 dari 3: Wajah menghadap lurus ke depan',
  'Foto 2 dari 3: Wajah menghadap sedikit ke kiri',
  'Foto 3 dari 3: Wajah menghadap sedikit ke kanan'
]

// ambil satu frame dari <video> sebagai data URL JPEG
const LEBAR_MAKS = 640

// ambil satu frame dari <video> sebagai data URL JPEG (maks 640 px lebar)
function ambilFrame(video: HTMLVideoElement): string {
  const skala = Math.min(1, LEBAR_MAKS / video.videoWidth)
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(video.videoWidth * skala)
  canvas.height = Math.round(video.videoHeight * skala)
  canvas.getContext('2d')?.drawImage(video, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/jpeg', 0.92)
}

export function Area1() {
  const navigate = useNavigate()
  const { videoRef } = useWebcam()

  const [photos, setPhotos] = useState<string[]>([])
  const [pesan, setPesan] = useState('')
  const [menyimpan, setMenyimpan] = useState(false)

  const done = photos.length >= 3

  // muat foto yang sudah tersimpan (kalau pernah enrollment)
  useEffect(() => {
    let batal = false
    window.api.getEnrollment().then((e) => {
      if (!batal && e.enrolled) setPhotos(e.photos)
    })
    return () => {
      batal = true
    }
  }, [])

  const handleCapture = async () => {
    const video = videoRef.current
    if (!video || video.videoWidth === 0 || done || menyimpan) return

    const baru = [...photos, ambilFrame(video)]
    setPhotos(baru)
    setPesan('')

    // setelah foto ke-3: buat embedding + simpan terenkripsi
    if (baru.length === 3) {
      setMenyimpan(true)
      try {
        if (!(await window.api.pythonReady())) {
          throw new Error('layanan pengenalan wajah belum siap')
        }
        await window.api.saveEnrollment(baru)
        setPesan('Face enrollment berhasil disimpan')
      } catch (e) {
        const detail = e instanceof Error ? e.message : 'kesalahan tidak diketahui'
        const bersih = detail.replace(/^Error invoking remote method '[^']+': (Error: )?/, '')
        setPesan(`Gagal menyimpan: ${bersih}. Silakan ulangi pengambilan foto.`)
        setPhotos([])
      } finally {
        setMenyimpan(false)
      }
    }
  }

  const handleReset = async () => {
    await window.api.resetEnrollment()
    setPhotos([])
    setPesan('')
  }

  const teksArahan = menyimpan
    ? 'Menyimpan face enrollment...'
    : done
      ? 'Face enrollment sudah tersimpan. Tekan "Reset" jika ingin mengulang pengambilan gambar'
      : STEPS[photos.length]

  return (
    <div className="min-h-screen min-[1920px]:w-[1920px] min-[1920px]:justify-self-center">
      {/* judul + tombol ke beranda */}
      <div className="relative flex justify-center">
        <h1 className="mt-5 mb-15 text-center text-h1 font-medium text-black">Face Enrollment</h1>
        <Button3
          variant="glass1"
          className="absolute right-0 mt-5 mr-5"
          tebal={2}
          onClick={() => navigate('/')}
        >
          <img src={faceIcon} alt="" className="h-6 w-6" />
        </Button3>
      </div>

      {/* teks arahan + pesan: di atas bigbox. mb-6 = jarak ke bigbox */}
      <div className="mb-5 flex flex-col items-center">
        <p className="max-w-140 text-center text-p text-navy">{teksArahan}</p>
        <p className="max-w-150 text-center text-p text-black">{pesan}</p>
      </div>

      {/* bigbox di tengah, 3 kotak kecil di kanan, sejajar dengan atas bigbox */}
      <div className="flex w-full items-start gap-11">
        <div className="hidden flex-1 md:block" aria-hidden="true" />

        <div className="flex w-fit flex-col items-center gap-6">
          <Bigboxenrollment videoRef={videoRef} />
          <Button1 variant="glass1" className="hover:!shadow-none" onClick={handleCapture} disabled={done || menyimpan}>
            Ambil Gambar
          </Button1>
          <Button1
            variant="glass3"
            className=""
            onClick={handleReset}
            disabled={menyimpan}
          >
            Reset
          </Button1>
        </div>

        <div className="flex flex-1 items-start justify-start mb-20">
          <div className="flex flex-col gap-8">
            {[0, 1, 2].map((i) => (
              <Smallboxenrollment
                key={i}
                image={photos[i]}
                onContextMenu={done && !menyimpan ? () => window.api.photoMenu(i) : undefined}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
