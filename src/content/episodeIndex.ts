import raw from '@content/episode-index.json'
import { z } from 'zod'

const DomainId = z.enum(['A', 'B', 'C', 'D', 'E'])
const Domain = z.object({
  id: DomainId,
  name: z.string().min(1),
  place: z.string().min(1),
  /** Short label above the place art on the home map. */
  mapName: z.string().min(1),
  symbol: z.string().min(1),
  description: z.string().min(1),
})
const Episode = z.object({
  id: z.string().regex(/^[ABCDE]\d{2}$/),
  domainId: DomainId,
  title: z.string().min(1),
  /** Child-facing one-line description on the episode list. */
  summary: z.string().min(1),
  /** Optional child-facing skill label shown on the list and game screens. */
  skillTag: z.string().min(1).optional(),
  symbol: z.string().min(1),
  objective: z.string().min(1),
  situation: z.string().min(1),
  safetyNote: z.string().min(1),
})
/**
 * Stories per area (2026-12-09): the five reviewed stories plus seven 사회정서 drafts, 12 in one
 * map. Change these numbers together with the content when a story is added or taken out.
 */
export const EPISODES_PER_DOMAIN = { A: 3, B: 2, C: 2, D: 2, E: 3 } as const
export const EPISODE_COUNT = Object.values(EPISODES_PER_DOMAIN).reduce((sum, n) => sum + n, 0)

const Index = z
  .object({
    packId: z.literal('mvp-v1'),
    schemaVersion: z.literal(1),
    domains: z.array(Domain).length(5),
    episodes: z.array(Episode).length(EPISODE_COUNT),
  })
  .superRefine((index, ctx) => {
    if (new Set(index.domains.map((d) => d.id)).size !== 5)
      ctx.addIssue({ code: 'custom', message: 'Each domain must appear once' })
    if (new Set(index.episodes.map((e) => e.id)).size !== index.episodes.length)
      ctx.addIssue({ code: 'custom', message: 'Episode IDs must be unique' })
    // Episode IDs are stable storage keys: the letter is the area the story is listed under.
    if (index.episodes.some((e) => e.id[0] !== e.domainId))
      ctx.addIssue({ code: 'custom', message: 'Episode ID must start with its domain letter' })
    for (const id of DomainId.options) {
      const count = index.episodes.filter((e) => e.domainId === id).length
      if (count !== EPISODES_PER_DOMAIN[id])
        ctx.addIssue({
          code: 'custom',
          message: `Domain ${id} must have ${EPISODES_PER_DOMAIN[id]} episodes (found ${count})`,
        })
    }
  })

export const episodeIndex = Index.parse(raw)
export type DomainId = z.infer<typeof DomainId>
export type Episode = z.infer<typeof Episode>
export const domains = episodeIndex.domains
export const episodes = episodeIndex.episodes
export const getDomain = (id: string) => domains.find((domain) => domain.id === id)
export const getEpisode = (id: string) => episodes.find((episode) => episode.id === id)
export const episodesFor = (id: DomainId) => episodes.filter((episode) => episode.domainId === id)
