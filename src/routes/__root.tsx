import { createRootRouteWithContext, Link, Outlet } from '@tanstack/react-router'
import { TanStackRouterDevtools } from '@tanstack/react-router-devtools'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import type { QueryClient } from '@tanstack/react-query'
import { GlassBackdrop } from '@kanjitile/ui'

const linkClass = 'text-glass-ink/60 hover:text-glass-ink dark:text-glass-paper/60 dark:hover:text-glass-paper'
const activeClass = 'font-semibold text-glass-ink dark:text-glass-paper'

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: () => (
    <GlassBackdrop>
      <nav className="flex gap-4 px-6 py-4">
        <Link to="/" className={linkClass} activeProps={{ className: activeClass }}>
          Study
        </Link>
        <Link to="/review" className={linkClass} activeProps={{ className: activeClass }}>
          Review
        </Link>
      </nav>
      <main className="px-6 pb-12">
        <Outlet />
      </main>
      <TanStackRouterDevtools />
      <ReactQueryDevtools />
    </GlassBackdrop>
  ),
})
