import { createRootRouteWithContext, Outlet } from '@tanstack/react-router'
import { TanStackRouterDevtools } from '@tanstack/react-router-devtools'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import type { QueryClient } from '@tanstack/react-query'
import { GlassBackdrop } from '@kanjitile/ui'
import { BottomNav } from '../components/BottomNav'

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: () => (
    <GlassBackdrop>
      {/* Bottom padding keeps the last row of tiles clear of the floating nav. */}
      <main className="px-6 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[calc(6rem+env(safe-area-inset-bottom))]">
        <Outlet />
      </main>
      <BottomNav />
      <TanStackRouterDevtools />
      <ReactQueryDevtools />
    </GlassBackdrop>
  ),
})
