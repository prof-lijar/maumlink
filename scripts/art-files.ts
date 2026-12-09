/**
 * Lists the story artwork that exists in public/img/v3 when the app is built. The list is
 * baked into the bundle as `__ART_FILES__` (vite `define`), so a screen only points at a
 * picture that is really there: a story without its scene shows no picture frame, and a list
 * tile without a thumbnail shows the story's symbol. Dropping `scene-<ID>`, `thumb-<ID>` or
 * `card-<ID>-<item>` files into the folder (`pnpm art:build`) is enough; no code changes.
 */
import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

export function artFiles(root: string): string[] {
  const dir = join(root, 'public', 'img', 'v3')
  if (!existsSync(dir)) return []
  return readdirSync(dir)
    .filter((file) => /^(scene|thumb|card)-.+\.webp$/.test(file))
    .sort()
}
