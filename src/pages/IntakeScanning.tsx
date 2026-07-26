import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { MaterialSymbol } from '@/components/ui/MaterialSymbol'
import { Button } from '@/components/ui/Button'

/**
 * Serial / IMEI scanning screen. A real build would attach a camera/barcode
 * stream here; for the PWA we provide a manual-entry fallback and a simulated
 * scan, both of which hand the value back to the intake form.
 */
export function IntakeScanning() {
  const navigate = useNavigate()
  const [manual, setManual] = useState(false)
  const [value, setValue] = useState('')

  function useSerial(serial: string) {
    navigate('/intake', { state: { prefillSerial: serial } })
  }

  function simulate() {
    const rnd = Math.random().toString(36).slice(2, 8).toUpperCase()
    useSerial(`SN-${rnd}`)
  }

  return (
    <div className="relative flex min-h-dvh flex-col bg-[#0d0e12] text-white">
      {/* Top bar */}
      <header className="absolute left-0 right-0 top-0 z-20 flex h-[64px] items-center justify-between px-md">
        <button
          aria-label="Close"
          onClick={() => navigate(-1)}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-black/40 active:scale-95"
        >
          <MaterialSymbol name="close" />
        </button>
        <h1 className="font-headline-sm text-headline-sm font-bold">Scan Serial / IMEI</h1>
        <span className="h-10 w-10" />
      </header>

      {/* Viewfinder */}
      <div className="relative flex flex-1 items-center justify-center">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_30%,rgba(0,0,0,0.7)_100%)]" />
        <div className="relative h-56 w-72 rounded-lg">
          {/* corner brackets */}
          {['left-0 top-0 border-l-4 border-t-4 rounded-tl-lg', 'right-0 top-0 border-r-4 border-t-4 rounded-tr-lg', 'left-0 bottom-0 border-l-4 border-b-4 rounded-bl-lg', 'right-0 bottom-0 border-r-4 border-b-4 rounded-br-lg'].map((c) => (
            <span key={c} className={`absolute h-10 w-10 border-primary-container ${c}`} />
          ))}
          {/* scan line */}
          <div className="absolute inset-x-4 top-1/2 h-0.5 animate-pulse bg-primary-container shadow-[0_0_12px_2px_#ff6b00]" />
        </div>
        <p className="absolute bottom-10 px-md text-center font-body-md text-body-md text-white/80 drop-shadow">
          Center the serial number or IMEI within the frame
        </p>
      </div>

      {/* Controls */}
      <div className="relative z-20 space-y-sm bg-gradient-to-t from-black/80 to-transparent p-md pb-[max(env(safe-area-inset-bottom),16px)]">
        {manual ? (
          <div className="space-y-sm">
            <input
              autoFocus
              type="text"
              inputMode="text"
              autoCapitalize="characters"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="done"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="Enter serial or IMEI"
              className="min-h-[48px] w-full rounded-lg border border-white/20 bg-white/10 px-md font-body-md text-body-md text-white placeholder:text-white/50 focus:border-primary-container focus:outline-none"
            />
            <Button fullWidth icon="check" disabled={!value.trim()} onClick={() => useSerial(value.trim())}>
              Use this serial
            </Button>
          </div>
        ) : (
          <>
            <Button fullWidth icon="qr_code_scanner" onClick={simulate}>
              Simulate Scan
            </Button>
            <button
              onClick={() => setManual(true)}
              className="flex h-touch-target w-full items-center justify-center gap-sm rounded-lg border border-white/25 font-label-md text-label-md font-bold text-white active:scale-[0.98]"
            >
              <MaterialSymbol name="keyboard" size={20} />
              Enter Serial Manually
            </button>
          </>
        )}
      </div>
    </div>
  )
}
