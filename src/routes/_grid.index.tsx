import { createFileRoute } from '@tanstack/react-router'

// The home page is the grid itself (_grid.tsx), with no kanji open.
export const Route = createFileRoute('/_grid/')({ component: () => null })
