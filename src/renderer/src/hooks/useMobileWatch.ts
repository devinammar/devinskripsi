// ini useMobileWatch.ts

import { useCallback, useEffect, useRef, useState } from 'react'
import { io, type Socket } from 'socket.io-client'

export type Peringatan = { pesan: string; waktu: number }

type Signal = {
  type: 'offer' | 'answer' | 'candidate' | 'stop'
  sesi: string
  sdp?: RTCSessionDescriptionInit
  candidate?: RTCIceCandidateInit
}

const KUNCI_TOKEN = 'watchout-token'
// kode pairing ada di path link: http://IP:5000/884630
const KODE = location.pathname.split('/').filter(Boolean)[0] ?? ''

const DURASI_PERINGATAN_MS = 10_000 // banner peringatan hilang sendiri setelah ini
const DURASI_GALAT_ALARM_MS = 4_000
const PESAN_GALAT_ALARM = 'Gagal mengubah alarm di laptop'

const bacaToken = (): string | null => {
  try {
    return localStorage.getItem(KUNCI_TOKEN)
  } catch {
    return null
  }
}
const simpanToken = (token: string): void => {
  try {
    localStorage.setItem(KUNCI_TOKEN, token)
  } catch {
    /* penyimpanan tidak tersedia */
  }
}
const hapusToken = (): void => {
  try {
    localStorage.removeItem(KUNCI_TOKEN)
  } catch {
    /* penyimpanan tidak tersedia */
  }
}

export function useMobileWatch() {
  const [tersambung, setTersambung] = useState(false)
  const [sesiBerakhir, setSesiBerakhir] = useState(false)
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [peringatan, setPeringatan] = useState<Peringatan | null>(null)
  const [alarmNyala, setAlarmNyala] = useState(false)
  const [pesan, setPesan] = useState('')
  const socketRef = useRef<Socket | null>(null)

  const pakaiKode = useCallback((): void => {
    const s = socketRef.current
    if (!s) return
    if (!KODE) {
      setPesan('Buka link lengkap yang tampil di laptop')
      return
    }
    s.emit('pair', KODE, (token: string | null) => {
      if (!token) {
        setPesan('Kode salah atau sudah dipakai. Buka link terbaru dari laptop.')
        return
      }
      simpanToken(token)
      setTersambung(true)
      setPesan('')
    })
  }, [])

  const sambungkan = useCallback((): void => {
    const s = socketRef.current
    if (!s) return
    const token = bacaToken()
    if (!token) {
      pakaiKode()
      return
    }
    s.emit('auth', token, (ok: boolean) => {
      if (ok) {
        setTersambung(true)
        setPesan('')
        return
      }
      hapusToken()
      pakaiKode()
    })
  }, [pakaiKode])

  // banner peringatan hilang sendiri; peringatan baru mengulang hitungan
  useEffect(() => {
    if (!peringatan) return
    const t = setTimeout(() => setPeringatan(null), DURASI_PERINGATAN_MS)
    return () => clearTimeout(t)
  }, [peringatan])

  useEffect(() => {
    const s = io()
    socketRef.current = s

    let pc: RTCPeerConnection | null = null
    let sesiAktif: string | null = null
    let antrean: Promise<void> = Promise.resolve()

    // untuk menghitung rata-rata jitter buffer per interval (nilai dari WebRTC bersifat kumulatif)
    let jbDelayLama = 0
    let jbCountLama = 0

    const tutupVideo = (): void => {
      pc?.close()
      pc = null
      sesiAktif = null
      setStream(null)
    }

    const tangani = async (m: Signal): Promise<void> => {
      if (m.type === 'offer') {
        if (!m.sdp) return
        tutupVideo()
        sesiAktif = m.sesi
        jbDelayLama = 0
        jbCountLama = 0
        const koneksi = new RTCPeerConnection({ iceServers: [] })
        pc = koneksi
        koneksi.ontrack = (e) => setStream(e.streams[0] ?? null)
        koneksi.onicecandidate = (e) => {
          if (e.candidate) {
            s.emit('signal', {
              type: 'candidate',
              sesi: m.sesi,
              candidate: e.candidate.toJSON()
            })
          }
        }
        await koneksi.setRemoteDescription(m.sdp)
        const answer = await koneksi.createAnswer()
        await koneksi.setLocalDescription(answer)
        s.emit('signal', {
          type: 'answer',
          sesi: m.sesi,
          sdp: { type: answer.type, sdp: answer.sdp }
        })
      } else if (m.type === 'candidate') {
        if (pc && m.candidate && m.sesi === sesiAktif) await pc.addIceCandidate(m.candidate)
      } else if (m.type === 'stop') {
        if (m.sesi === sesiAktif) tutupVideo()
      }
    }

    // statistik video tiap detik -> laptop (log latensi: fps, jitter buffer, RTT)
    const timerStat = setInterval(() => {
      const koneksi = pc
      if (!koneksi) return
      koneksi
        .getStats()
        .then((laporan) => {
          let fps: number | null = null
          let jbMs: number | null = null
          let rttMs: number | null = null
          laporan.forEach((rep) => {
            const r = rep as unknown as Record<string, unknown>
            if (r.type === 'inbound-rtp' && r.kind === 'video') {
              if (typeof r.framesPerSecond === 'number') fps = r.framesPerSecond
              if (
                typeof r.jitterBufferDelay === 'number' &&
                typeof r.jitterBufferEmittedCount === 'number'
              ) {
                const dCount = r.jitterBufferEmittedCount - jbCountLama
                if (dCount > 0) jbMs = ((r.jitterBufferDelay - jbDelayLama) / dCount) * 1000
                jbDelayLama = r.jitterBufferDelay
                jbCountLama = r.jitterBufferEmittedCount
              }
            } else if (
              r.type === 'candidate-pair' &&
              r.nominated === true &&
              typeof r.currentRoundTripTime === 'number'
            ) {
              rttMs = r.currentRoundTripTime * 1000
            }
          })
          s.emit('statvideo', { fps, jbMs, rttMs })
        })
        .catch(() => {})
    }, 1000)

    // kalau HP sudah pernah dipasangkan, sambung otomatis (juga saat koneksi putus-nyambung)
    s.on('connect', () => {
      if (bacaToken()) sambungkan()
    })

    s.on('disconnect', (alasan: string) => {
      tutupVideo()
      setTersambung(false)
      setAlarmNyala(false)
      if (alasan === 'io server disconnect') {
        // sesi pengawasan di laptop berakhir: token dihapus, perlu link baru
        hapusToken()
        setSesiBerakhir(true)
        setPesan('Sesi berakhir. Buka link terbaru dari laptop.')
      } else {
        setPesan('Terputus dari laptop, mencoba menyambung kembali...')
      }
    })

    s.on('signal', (m: Signal) => {
      antrean = antrean.then(() => tangani(m)).catch((err) => console.error(err))
    })

    // notifikasi peringatan dari laptop (orang yang bukan pemilik terdeteksi)
    s.on('alert', (p: Peringatan, ack?: (ok: boolean) => void) => {
      setPeringatan(p)
      navigator.vibrate?.([300, 150, 300])
      ack?.(true) // beri tahu laptop bahwa notifikasi sampai
    })

    return () => {
      clearInterval(timerStat)
      s.close()
      socketRef.current = null
      tutupVideo()
    }
  }, [sambungkan])

  // tombol alarm: nyala/mati di laptop
  const toggleAlarm = useCallback((): void => {
    const s = socketRef.current
    if (!s) return
    const mau = !alarmNyala
    s.emit('alarm', mau, (ok: boolean) => {
      if (!ok) {
        setPesan(PESAN_GALAT_ALARM)
        // pesan error alarm hilang sendiri, pesan status lain dibiarkan
        setTimeout(
          () => setPesan((p) => (p === PESAN_GALAT_ALARM ? '' : p)),
          DURASI_GALAT_ALARM_MS
        )
        return
      }
      setPesan('')
      setAlarmNyala(mau)
    })
  }, [alarmNyala])

  const tutupPeringatan = useCallback((): void => setPeringatan(null), [])

  return {
    tersambung,
    sesiBerakhir,
    stream,
    peringatan,
    alarmNyala,
    pesan,
    sambungkan,
    toggleAlarm,
    tutupPeringatan
  }
}