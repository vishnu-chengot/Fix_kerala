import { useState } from 'react'
import { clsx } from '@/lib/clsx'
import { MaterialSymbol } from '@/components/ui/MaterialSymbol'
import { usePWAInstall } from '@/hooks/usePWAInstall'

/**
 * "Install app" button. Hidden when already installed or unsupported.
 * On iOS (no programmatic prompt) it reveals the manual Add-to-Home-Screen hint.
 */
export function InstallAppButton({ className }: { className?: string }) {
  const { canInstall, isIOS, hasPrompt, promptInstall } = usePWAInstall()
  const [showIOSHint, setShowIOSHint] = useState(false)

  if (!canInstall) return null

  async function onClick() {
    if (hasPrompt) {
      await promptInstall()
    } else if (isIOS) {
      setShowIOSHint((v) => !v)
    }
  }

  return (
    <div className={className}>
      <button
        onClick={onClick}
        className={clsx(
          'flex w-full items-center gap-md rounded-lg border border-primary-container/40 bg-primary-container/10 px-md py-sm text-primary transition-colors active:scale-[0.99]',
        )}
      >
        <MaterialSymbol name="install_mobile" />
        <span className="font-label-md text-label-md font-bold">Install app</span>
      </button>
      {showIOSHint && (
        <p className="mt-xs flex items-center gap-xs rounded-lg bg-surface-container-low px-md py-sm font-label-sm text-label-sm text-on-surface-variant">
          <MaterialSymbol name="ios_share" size={16} />
          Tap Share, then “Add to Home Screen”.
        </p>
      )}
    </div>
  )
}