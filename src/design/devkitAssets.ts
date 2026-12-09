/**
 * Artwork paths. Every picture is a Codex-generated cartoon render from
 * content-source/art/manifest.json, optimised by `pnpm art:build` into public/img/v3
 * (sprites: <id>-400/-800.webp with alpha; scenes: <id>-800/-1600.webp + <id>.png).
 * Nothing is fetched from outside the app bundle at runtime.
 */
import { episodes, getEpisode, type DomainId } from '@/content/episodeIndex'
import type { AvatarId } from '@/services/profile'

const V3 = '/img/v3'
const sprite = (id: string, width: 400 | 800 = 400) => `${V3}/${id}-${width}.webp`
const scene = (id: string, width: 800 | 1600 = 800) => `${V3}/${id}-${width}.webp`

/** Named pictures used by more than one screen. */
export const devkitArt = {
  village: scene('bg-village', 1600),
  villageNarrow: scene('bg-village', 800),
  /** Chunky sticker microphone for 말로 이야기하기 (Codex render, same style as the faces). */
  mic: sprite('icon-mic'),
  haruFull: sprite('char-haru', 800),
  haruAvatar: sprite('char-haru'),
  haruWave: sprite('char-haru'),
  haruThinking: sprite('guide-think'),
  haruCelebrate: sprite('celebrate', 800),
  dog: sprite('guide-wave', 800),
  guidePoint: sprite('guide-point'),
  guideCheer: sprite('guide-cheer'),
  teacher: sprite('teacher'),
} as const

/** The four companions the child can pick (하루 · 소라 · 미나 · 준), full body. */
export const avatarArt: Record<AvatarId, string> = {
  haru: sprite('char-haru'),
  sora: sprite('char-sora'),
  mina: sprite('char-mina'),
  jun: sprite('char-jun'),
}
export const avatarArtLarge: Record<AvatarId, string> = {
  haru: sprite('char-haru', 800),
  sora: sprite('char-sora', 800),
  mina: sprite('char-mina', 800),
  jun: sprite('char-jun', 800),
}
export const avatarNames: Record<AvatarId, string> = {
  haru: '하루',
  sora: '소라',
  mina: '미나',
  jun: '준',
}

/** 친구와 대화하기: my face is the chosen companion; the friend is another companion. */
export function conversationFaces(avatarId: AvatarId | null) {
  const me: AvatarId = avatarId ?? 'haru'
  const friend: AvatarId = me === 'sora' ? 'mina' : 'sora'
  return { me: avatarArt[me], friend: avatarArt[friend] }
}

/** Landmark art per place (생활 정원 · 우리 집 · 학교 · 도움 쉼터). */
export const placeArt: Record<DomainId, string> = {
  A: sprite('place-self'),
  B: sprite('place-social'),
  C: sprite('place-relation'),
  D: sprite('place-mind'),
  E: sprite('place-manage'),
}

/** Home map: generated village background and the landmark for each place. */
export const mapBackground = scene('bg-village', 1600)
export const mapPlaces: Record<DomainId, { image: string; height: number; wide: boolean }> = {
  A: { image: sprite('place-self', 800), height: 150, wide: true },
  B: { image: sprite('place-social', 800), height: 150, wide: false },
  C: { image: sprite('place-relation', 800), height: 150, wide: false },
  D: { image: sprite('place-mind', 800), height: 150, wide: false },
  E: { image: sprite('place-manage', 800), height: 150, wide: false },
}

/**
 * Story pictures are optional: the 2026-12-08 stories ship before their illustrations. Only
 * files that exist in public/img/v3 at build time are referenced (`__ART_FILES__`, see
 * scripts/art-files.ts), so a missing picture is simply not shown instead of rendering broken.
 */
const artFiles = new Set(typeof __ART_FILES__ === 'undefined' ? [] : __ART_FILES__)
const hasArt = (id: string, width: number) => artFiles.has(`${id}-${width}.webp`)
const episodeIds = episodes.map((episode) => episode.id)

/**
 * Small same-style object pictures for the episode list and dialogs. A story has one only
 * once `thumb-<ID>` exists; until then the list shows the story's symbol.
 */
export const episodeThumb: Record<string, string> = Object.fromEntries(
  episodeIds.filter((id) => hasArt(`thumb-${id}`, 400)).map((id) => [id, sprite(`thumb-${id}`)]),
)

/**
 * The scene picture (1536 × 1024 renders) shown above the situation text. A story's own
 * `scene-<ID>` file wins; otherwise the named picture below. (Until 2026-12-09 five newer
 * stories shared these pictures; they told the same situations and were taken out.)
 */
const sceneIds: Record<string, string> = {
  A01: 'scene-self-presentation-teasing',
  B01: 'scene-social-playground',
  C01: 'scene-relation-pencil-prank',
  D01: 'scene-mind-lunch-line',
  E01: 'scene-E01-urge',
}
const sceneNames: Record<string, string> = Object.fromEntries(
  episodeIds.flatMap((id) => {
    const name = hasArt(`scene-${id}`, 800) ? `scene-${id}` : sceneIds[id]
    return name && hasArt(name, 800) ? [[id, name]] : []
  }),
)
/** Absent for a story whose picture does not exist yet. */
export const sceneArt: Record<string, string> = Object.fromEntries(
  Object.entries(sceneNames).map(([id, name]) => [id, scene(name)]),
)
export const sceneArtLarge: Record<string, string> = Object.fromEntries(
  Object.entries(sceneNames).map(([id, name]) => [
    id,
    scene(name, hasArt(name, 1600) ? 1600 : 800),
  ]),
)
/** Extra cuts for stories whose source asks for several panels (first panel is `sceneArt`). */
export const scenePanels: Record<string, string[]> = {
  E01: [scene('scene-E01-urge'), scene('scene-E01-speak')],
}
export const scenePanelSrcSet = (src: string) =>
  `${src} 800w, ${src.replace('-800.webp', '-1600.webp')} 1600w`

/** srcset so HiDPI phones get the 1600 px scene. */
export const sceneSrcSet = (id: string) => `${sceneArt[id]} 800w, ${sceneArtLarge[id]} 1600w`

/** Cartoon face card for a reviewed emotion id (angry, upset, …, not-sure). */
export const faceArt = (emotionId: string) => sprite(`face-${emotionId}`)

export interface EpisodeTile {
  background: string
  color?: string
  glyph?: string
  image?: string
}
const tileTint: Record<DomainId, string> = {
  A: '#e3f5ea',
  B: '#fff0dc',
  C: '#e4f1fb',
  D: '#fde8ef',
  E: '#fff8d9',
}
/** List tiles: the episode's thumbnail (or its symbol until one exists) on its area's tint. */
export const episodeTile = (id: string): EpisodeTile => ({
  image: episodeThumb[id],
  glyph: getEpisode(id)?.symbol,
  background: tileTint[id[0] as DomainId] ?? '#fff1e4',
})

/**
 * Picture for a mission card (그림 카드 고르기, 번갈아 정하기): `card-<episode>-<item id>`,
 * e.g. `card-E02-notebook`. Undefined until the file exists; the card then shows its symbol.
 */
export const cardArt = (episodeId: string, itemId: string): string | undefined =>
  hasArt(`card-${episodeId}-${itemId}`, 400) ? sprite(`card-${episodeId}-${itemId}`) : undefined
