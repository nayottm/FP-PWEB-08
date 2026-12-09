import { useEffect, useId, useRef, useState } from 'react'
import { Ikon } from './shell/Ikon'
import { TOMBOL } from './tombol'

interface ConfirmButtonProps {
  label: string
  confirmText: string            // pertanyaan konfirmasi, mis. "Terima Budi di Mitra A? …"
  onConfirm: () => Promise<void> // aksi sebenarnya (panggil API); error ditangani pemanggil
  variant?: 'primary' | 'danger' // primary = berisi; danger = bergaris merah (UI.md §5)
  disabled?: boolean
  keterangan?: string            // alasan tombol nonaktif, mis. "Kuota penuh. …" (wajib bila disabled karena aturan)
}

type Tahap = 'awal' | 'konfirmasi' | 'proses'

// Tombol aksi dengan konfirmasi DI TEMPAT (tanpa modal):
// klik → muncul pertanyaan + Ya/Batal → Ya menjalankan onConfirm → tombol nonaktif "Memproses…" sampai selesai.
export function ConfirmButton({ label, confirmText, onConfirm, variant = 'primary', disabled = false, keterangan }: ConfirmButtonProps) {
  const [tahap, setTahap] = useState<Tahap>('awal')
  // Penjaga klik ganda. Ref (bukan state) karena berubah SEKETIKA, sebelum React sempat menggambar ulang.
  // Tetap, jaminan sebenarnya ada di backend (update bersyarat → 409 untuk klik kedua).
  const sedangProses = useRef(false)
  const tombolAsal = useRef<HTMLButtonElement>(null)
  const kembalikanFokus = useRef(false)
  const idKet = useId()

  // Setelah Batal/selesai, fokus kembali ke tombol asal supaya pengguna keyboard tidak kehilangan posisi.
  useEffect(() => {
    if (tahap === 'awal' && kembalikanFokus.current) {
      kembalikanFokus.current = false
      tombolAsal.current?.focus()
    }
  }, [tahap])

  async function jalankan() {
    if (sedangProses.current) return // klik "Ya" kedua diabaikan
    sedangProses.current = true
    setTahap('proses')
    try {
      await onConfirm()
    } finally {
      sedangProses.current = false
      kembalikanFokus.current = true
      setTahap('awal')
    }
  }

  function batal() {
    kembalikanFokus.current = true
    setTahap('awal')
  }

  if (tahap === 'awal') {
    return (
      <span className="inline-grid gap-2">
        <button
          ref={tombolAsal}
          type="button"
          disabled={disabled}
          aria-describedby={disabled && keterangan ? idKet : undefined}
          onClick={() => setTahap('konfirmasi')}
          className={variant === 'danger' ? TOMBOL.bahaya : TOMBOL.utama}
        >
          {disabled && <Ikon nama="gembok" className="size-[18px]" />}
          {label}
        </button>
        {disabled && keterangan && (
          <span id={idKet} className="max-w-prose text-sm font-bold text-bahaya">{keterangan}</span>
        )}
      </span>
    )
  }

  const proses = tahap === 'proses'
  return (
    <div
      role="group"
      aria-label={`Konfirmasi ${label}`}
      className="flex flex-wrap items-center justify-between gap-3 rounded-kontrol border-2 border-stempel bg-latar px-4 py-3"
    >
      <p className="max-w-[54ch]">{confirmText}</p>
      <span className="flex flex-wrap gap-2" aria-live="polite">
        <button
          type="button"
          autoFocus
          disabled={proses}
          onClick={jalankan}
          className={variant === 'danger' ? TOMBOL.bahayaIsi : TOMBOL.utama}
        >
          {proses ? 'Memproses…' : 'Ya'}
        </button>
        {!proses && (
          <button type="button" onClick={batal} className={TOMBOL.garis}>
            Batal
          </button>
        )}
      </span>
    </div>
  )
}
