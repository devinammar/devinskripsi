interface PeringatanBannerProps {
  pesan: string
  onTutup: () => void
}

// notifikasi peringatan: menempel di bawah layar, 8 px di atas bottom bar HP (ketuk untuk menutup)
export function PeringatanBanner({ pesan, onTutup }: PeringatanBannerProps) {
  return (
    <button
      type="button"
      onClick={onTutup}
      className="fixed inset-x-2 bottom-[calc(0.5rem+env(safe-area-inset-bottom))] z-20 rounded-2xl bg-red px-8 py-5 text-left text-white shadow-lg"
    >
      <p className="text-[20px] font-semibold">Ancaman Terdeteksi!</p>
      <p className="mt-1 text-p">{pesan}</p>
    </button>
  )
}