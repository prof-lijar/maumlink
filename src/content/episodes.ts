import rawA01 from '@content/episodes/A01.json'
import rawA03 from '@content/episodes/A03.json'
import rawA04 from '@content/episodes/A04.json'
import rawB01 from '@content/episodes/B01.json'
import rawB03 from '@content/episodes/B03.json'
import rawC01 from '@content/episodes/C01.json'
import rawC03 from '@content/episodes/C03.json'
import rawD01 from '@content/episodes/D01.json'
import rawD02 from '@content/episodes/D02.json'
import rawE01 from '@content/episodes/E01.json'
import rawE02 from '@content/episodes/E02.json'
import rawE04 from '@content/episodes/E04.json'
import { StepEpisodeSchema, type StepEpisode } from './stepSchema'
export { StepEpisodeSchema, type StepEpisode } from './stepSchema'
import { episodes } from '@/content/episodeIndex'

/**
 * 12 stories across the five social-emotional areas (자기 인식 · 관계 인식 · 관계 관리 ·
 * 마음건강관리 · 자기관리). `*01` are the reviewed stories: their wording comes from the educator
 * design documents (content-source/reviewed/) and only the step structure is app authoring.
 * The other seven are 사회정서 drafts added on 2026-12-08 (`review.state: "draft"`,
 * `review.source` names the 요청서 ID); they wait for educator review. Five more drafts told the
 * same situation as a reviewed story and were taken out on 2026-12-09 (kept in
 * content-source/removed-2026-12-09/).
 */
export const stepEpisodes = [
  rawA01,
  rawA03,
  rawA04,
  rawB01,
  rawB03,
  rawC01,
  rawC03,
  rawD01,
  rawD02,
  rawE01,
  rawE02,
  rawE04,
].map((raw) => StepEpisodeSchema.parse(raw))
const stepById = new Map(stepEpisodes.map((episode) => [episode.id, episode]))
if (
  stepById.size !== episodes.length ||
  episodes.some((episode) => {
    const content = stepById.get(episode.id)
    return !content || content.domainId !== episode.domainId || content.title !== episode.title
  })
)
  throw new Error('Episode data must match the episode index')
export const getStepEpisode = (id: string): StepEpisode | undefined => stepById.get(id)
