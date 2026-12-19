import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider, createRouter } from '@tanstack/react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { routeTree } from './routeTree.gen'
import './index.css'

const queryClient = new QueryClient()

const router = createRouter({
  routeTree,
  context: { queryClient },
  defaultPreload: 'intent', // preload a route on link hover
  // Restore scroll on back/forward for every page except the grid (/) and the kanji details over it
  // (/kanji/:id). The grid saves its own position in localStorage so it survives closing the app;
  // returning false there stops the router from also scrolling it to the top after it renders.
  scrollRestoration: ({ location }) => !(location.pathname === '/' || location.pathname.startsWith('/kanji/')),
  // Remember one position per page rather than per history entry, so a page comes back where you
  // left it however you return: closing the flashcards (a new entry for /review) or the bottom nav.
  getScrollRestorationKey: (location) => location.pathname,
})

// Gives you type-safe <Link to="..."> across the app
declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
)
