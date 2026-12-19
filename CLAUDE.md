# CLAUDE.md

Kanji grid app: React 19 + React Compiler, Vite 8, TypeScript 7, TanStack Router and Query, Tailwind CSS v4, oxlint. See README.md for the full layout.

## Commands

- Use **pnpm**, never npm or yarn: there is a single `pnpm-lock.yaml`.
- `pnpm dev`: dev server on http://localhost:5173
- `pnpm lint`: oxlint
- `pnpm build`: `tsc -b`, then `vite build`. This is the type check.
- `pnpm test`: Vitest, for plain TypeScript only (`src/**/*.test.ts`, config in `vitest.config.ts`).
- Before calling a change done, run `pnpm lint && pnpm build && pnpm test`.

## Rules

### UI library boundary (`src/ui`)

`src/ui` is meant to be extracted into its own package later.
- The app imports it only as `'@kanjitile/ui'`, never as `./ui/...` or `../ui/...`.
- Files in `src/ui` import only `react` and other files inside `src/ui`. Nothing from `src/data`, `src/types.ts`, `src/routes`, `@tanstack/*` or `@kanjitile/*`.
- Lint enforces both rules (`no-restricted-imports` in `.oxlintrc.json`). Don't weaken those rules to make an import pass: move the code instead.
- Anything the app uses must be exported from `src/ui/index.ts`. Keep internals such as `styles.ts` and `tilt.ts` unexported.
- Components take `KanjiItem` (`id`, `kanji`, `lessonStart?`), not `KanjiEntry`, and stay generic (`<T extends KanjiItem>`). The app handles any conversion, in `src/data/kanji.ts`.
- For colors, use the `glass-*` tokens from `src/ui/theme.css` (`text-glass-ink`, `bg-glass-backdrop`). Add a new token there rather than hardcoding a hex value. Arbitrary white or black alpha values in shadows and gradients are fine.
- `src/ui/theme.css` must not `@import 'tailwindcss'`: the app does that once, in `src/index.css`.
- `dark:` follows `data-theme="dark"` on an ancestor, not the OS setting.
- `KanjiGrid` is virtualized: only rows near the screen are in the DOM, positioned by `layout.ts` (explicit `gridRow` / `gridColumn`). Don't query the DOM for off-screen tiles, and don't add CSS that changes a tile's size: `layout.ts` assumes square tiles of `MIN_TILE_SIZE`+ with `GAP` between them. Change those constants instead.
- The grid has one Tab stop (roving `tabIndex`) and arrow-key navigation (`neighbor()` in `layout.ts`). Keep new interactive tiles on that pattern instead of giving each one a Tab stop.
- Tiles must not use `backdrop-blur`. With a few hundred tiles on screen it drops scrolling to about 43 fps, and the backdrop is already blurred. `backdrop-saturate` is fine.
- Don't use `overflow-hidden` on page-level wrappers such as `GlassBackdrop`. It makes them scrollable by code, which breaks restoring the window's scroll position. Use `overflow-clip`.

### Routing

- Pages are files in `src/routes/` (`createFileRoute`). Never edit `src/routeTree.gen.ts`: the router plugin regenerates it during `pnpm dev` and `pnpm build`.
- `tanstackRouter()` must stay the first plugin in `vite.config.ts`.
- `/` is the kanji grid: `_grid.tsx` is a pathless layout, and `_grid.index.tsx` renders nothing at `/`. `study.$.tsx` redirects the old `/study` and `/study/:id` addresses; keep it for links and installed apps.
- The grid restores its own scroll position: it saves the top kanji's id in localStorage (`kanjitile:study:top-id`; the key keeps its old name so saved positions survive), through `KanjiGrid`'s `initialItemId` and `onTopItemChange`. In `src/main.tsx`, `scrollRestoration` returns false for `/` and `/kanji/`, because the router would otherwise scroll the grid to the top after it renders. If you move those routes or add another page that keeps its own scroll, update that check. `getScrollRestorationKey` keys saved positions by pathname, not by history entry, so `/review` comes back where you left it after closing the flashcards (a new history entry) or switching tabs in the bottom nav.
- `/kanji/$id` (`_grid.kanji.$id.tsx`) renders inside `_grid.tsx`'s `<Outlet />`, as a modal `<dialog>` over the grid. Keep it a child of `_grid`, so the grid stays mounted. Prev/next use `replace: true`.
- In the dialog, focus with an effect, not `autoFocus`: `showModal()` runs after React's autoFocus and moves focus to the dialog's first button. `KanjiDetail` focuses the dialog itself, so arrow keys don't show a focus ring on Close, and blurs the restored tile after a pointer close. Don't remove the `focus-visible` outlines to hide rings: keyboard users need them.
- oxlint's `only-export-components` warning on route files is expected with this route-file layout. Ignore it.

### Data

- Never import `kanji.json` statically: it is about 790 KB. The grid uses `kanjiList`, which comes from `virtual:kanji-index`, a characters-only index (~13 KB) that a plugin in `vite.config.ts` builds from the JSON. Get full entries with the async `loadAllKanji()` / `getKanji(id)`, which download the JSON once, on demand. For React components, wrap them in a React Query `queryOptions` with `staleTime: Infinity`.
- Ids are 1..2200 with no gaps, in order: id n is at position n - 1. The plugin fails the build if that ever stops being true.
- Don't hand-edit `kanji.json` without being asked.
- `src/srs` is the flashcard scheduler (Anki-style SM-2) and daily queue: pure functions with no React, DOM, storage or `src/data` imports, so they stay unit-tested. Each kanji has two cards, `${id}:k` and `${id}:w`. On the review screen their tiles get grid ids 2n − 1 and 2n (ids must be unique in a `KanjiGrid`), with n shown through `label`.
- Flashcard progress lives in IndexedDB (`kanjitile-srs`) and settings in localStorage, through `src/data/srs-store.ts`. Components read it with `useSrs()` after the route loader awaits `loadSrs()`. Change it only through the store's functions, so memory, IndexedDB and other tabs stay in step.

## Code style

The files follow two styles; match whichever file you're editing.
- `src/ui/**` and `src/data/**` use tabs, single quotes, semicolons and no trailing commas.
- `src/routes/**`, `src/components/**`, `main.tsx` and the config files use 2 spaces, single quotes, no semicolons and trailing commas.
- App components live in `src/components/`. They may use `KanjiEntry`, the router and React Query, unlike `src/ui`. Keep non-component helpers in `.ts` files (such as `kanji-detail/text.ts`), so fast refresh keeps working.

Tailwind classes go inline in `className`. For long class lists in `src/ui`, follow the arrays of strings in `styles.ts`.
