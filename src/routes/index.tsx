import { createFileRoute, redirect } from '@tanstack/react-router'

// No home page yet: send people straight to studying.
export const Route = createFileRoute('/')({
  beforeLoad: () => {
    throw redirect({ to: '/study' })
  },
})
