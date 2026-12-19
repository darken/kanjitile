import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import { tanstackRouter } from '@tanstack/router-plugin/vite'
import tailwindcss from '@tailwindcss/vite'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { defineConfig, type Plugin } from 'vite'

// 'virtual:kanji-index': just the characters from src/data/kanji.json, in id order (~13 KB
// instead of ~780 KB), so the grid can render without downloading readings and example words.
// Built from the JSON on every build and dev start, so it can't go stale.
function kanjiIndex(): Plugin {
  const id = 'virtual:kanji-index'
  const resolvedId = '\0' + id
  const file = fileURLToPath(new URL('./src/data/kanji.json', import.meta.url))
  return {
    name: 'kanji-index',
    resolveId: (source) => (source === id ? resolvedId : undefined),
    load(loadId) {
      if (loadId !== resolvedId) return
      this.addWatchFile(file)
      const entries = JSON.parse(readFileSync(file, 'utf8')) as { id: number; kanji: string }[]
      entries.forEach((entry, i) => {
        // The app turns a position into an id with i + 1, so ids must run 1..N in order.
        if (entry.id !== i + 1) throw new Error(`kanji.json: expected id ${i + 1} at position ${i}, found ${entry.id}`)
      })
      return `export default ${JSON.stringify(entries.map((entry) => entry.kanji))}`
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    tanstackRouter({ target: 'react', autoCodeSplitting: true }), // must come first
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    tailwindcss(),
    kanjiIndex(),
  ],
  resolve: {
    // Same as "paths" in tsconfig.app.json. Point this at the package once the UI is extracted.
    alias: {
      '@kanjitile/ui': fileURLToPath(new URL('./src/ui/index.ts', import.meta.url)),
    },
  },
})
