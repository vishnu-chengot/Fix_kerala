import { clsx } from '@/lib/clsx'
import { BottomNav } from './BottomNav'
import { SideNav } from './SideNav'

interface Props {
  children: React.ReactNode
  /** Pad the top to clear a fixed TopAppBar (64px). */
  hasTopBar?: boolean
  className?: string
}

/**
 * App chrome for authenticated screens: desktop side nav, mobile bottom nav,
 * and a content column that shifts right of the side nav on md+.
 */
export function AppShell({ children, hasTopBar, className }: Props) {
  return (
    <div className="min-h-dvh bg-background">
      <SideNav />
      <main
        className={clsx(
          'mx-auto w-full max-w-[1200px] px-container-margin pb-[96px] md:ml-[240px] md:w-[calc(100%-240px)] md:max-w-[calc(1200px-240px)] md:pb-xl',
          hasTopBar ? 'pt-[80px]' : 'pt-md',
          className,
        )}
      >
        {children}
      </main>
      <BottomNav />
    </div>
  )
}
