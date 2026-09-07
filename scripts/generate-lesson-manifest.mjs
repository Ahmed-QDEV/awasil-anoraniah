// Generates functions/lesson-manifest.json — a small {id, lessonName,
// category} list for every lesson, used ONLY by functions/_middleware.js
// (the Cloudflare Pages Function that injects per-lesson social-preview
// meta tags at the edge). Deliberately NOT the full src/data/lessons.js
// (which also carries every pair/word/image/audio reference) — the edge
// function only ever needs a title + category to build a preview
// description, and keeping its own bundle tiny keeps it fast.
//
// Run automatically as part of `npm run build` (see package.json) — never
// needs to be run by hand, and never needs manual edits: it's fully
// regenerated from src/data/lessons.js every build, so it can never drift
// out of sync with the actual curriculum.
import { writeFile, mkdir } from 'node:fs/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'
import path from 'node:path'

const rootDir = path.dirname(path.dirname(fileURLToPath(import.meta.url)))

async function main() {
  // pathToFileURL is required here, not a raw path string: dynamic
  // import() demands a proper URL (file://...) on every platform, but
  // Windows absolute paths (e.g. "C:\Users\...\lessons.js") look like a
  // URL with an (invalid) "c:" scheme to the ESM loader if passed as a
  // plain string — pathToFileURL() converts it to a correct
  // "file:///C:/Users/.../lessons.js" URL that works identically on
  // Windows, macOS, and Linux.
  const lessonsUrl = pathToFileURL(path.join(rootDir, 'src/data/lessons.js'))
  const { lessons } = await import(lessonsUrl)

  const manifest = lessons.map((lesson) => ({
    id: lesson.id,
    lessonName: lesson.lessonName,
    category: lesson.category,
  }))

  const outDir = path.join(rootDir, 'functions')
  await mkdir(outDir, { recursive: true })
  const outPath = path.join(outDir, 'lesson-manifest.json')
  await writeFile(outPath, JSON.stringify(manifest), 'utf-8')

  console.log(`[generate-lesson-manifest] wrote ${manifest.length} lessons to ${path.relative(rootDir, outPath)}`)
}

main().catch((err) => {
  console.error('[generate-lesson-manifest] failed:', err)
  process.exit(1)
})
