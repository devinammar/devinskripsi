import { useEffect } from 'react'

// Laptop = pengirim video. Pesan signaling (offer/answer/candidate) lewat main process -> Socket.IO -> HP.
export function useWebRTC(stream: MediaStream | null, aktif: boolean): void {
  useEffect(() => {
    if (!aktif || !stream) return

    const sesi = Math.random().toString(36).slice(2) // pembeda tiap percobaan koneksi
    const pc = new RTCPeerConnection({ iceServers: [] }) // satu jaringan: STUN/TURN tidak perlu
    stream.getTracks().forEach((t) => pc.addTrack(t, stream))

    pc.onicecandidate = (e) => {
      if (e.candidate) {
        window.api.sendSignal({ type: 'candidate', sesi, candidate: e.candidate.toJSON() })
      }
    }

    // pesan dari HP diproses berurutan supaya candidate tidak mendahului answer
    let antrean: Promise<void> = Promise.resolve()
    const berhenti = window.api.onSignal((msg) => {
      if (msg.sesi !== sesi) return
      antrean = antrean
        .then(async () => {
          if (msg.type === 'answer' && msg.sdp) await pc.setRemoteDescription(msg.sdp)
          else if (msg.type === 'candidate' && msg.candidate) await pc.addIceCandidate(msg.candidate)
        })
        .catch((err) => console.error('[webrtc]', err))
    })

    pc.createOffer()
      .then(async (offer) => {
        await pc.setLocalDescription(offer)
        window.api.sendSignal({ type: 'offer', sesi, sdp: { type: offer.type, sdp: offer.sdp } })
      })
      .catch((err) => console.error('[webrtc]', err))

    return () => {
      berhenti()
      window.api.sendSignal({ type: 'stop', sesi })
      pc.close()
    }
  }, [stream, aktif])
}