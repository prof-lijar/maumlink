/** Validate the versioned story content (content/episodes) against the step schema and index. */
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { StepEpisodeSchema, type StepEpisode } from '../src/content/stepSchema.ts'

/** Stories per area: the five reviewed stories plus seven 사회정서 drafts (2026-12-09). */
export const EPISODES_PER_DOMAIN: Record<string, number> = { A: 3, B: 2, C: 2, D: 2, E: 3 }
export const EPISODE_COUNT = Object.values(EPISODES_PER_DOMAIN).reduce((sum, n) => sum + n, 0)
/** The reviewed stories, whose wording comes from the educator design documents. */
export const REVIEWED_IDS = ['A01', 'B01', 'C01', 'D01', 'E01']

export function validateBehaviorContent(root: string): string[] {
  const errors: string[] = []
  const index = JSON.parse(readFileSync(join(root, 'content/episode-index.json'), 'utf8')) as {
    episodes: { id: string; title: string; domainId: string }[]
  }
  const files = readdirSync(join(root, 'content/episodes')).filter((file) => file.endsWith('.json'))
  // Five areas (자기 인식 · 관계 인식 · 관계 관리 · 마음건강관리 · 자기관리), 12 stories in one map.
  if (files.length !== EPISODE_COUNT || index.episodes.length !== EPISODE_COUNT)
    errors.push(`Story content must have exactly ${EPISODE_COUNT} episodes`)
  for (const [domain, count] of Object.entries(EPISODES_PER_DOMAIN)) {
    const found = index.episodes.filter((entry) => entry.domainId === domain).length
    if (found !== count)
      errors.push(`Domain ${domain} must have ${count} episodes (found ${found})`)
  }
  const titles = index.episodes.map((entry) => entry.title)
  if (new Set(titles).size !== titles.length)
    errors.push('Story titles must differ, so two stories about one situation can be told apart')
  const seen = new Set<string>()
  for (const file of files) {
    try {
      const raw = JSON.parse(readFileSync(join(root, 'content/episodes', file), 'utf8'))
      const parsed = StepEpisodeSchema.safeParse(raw)
      if (!parsed.success) {
        errors.push(
          ...parsed.error.issues.map(
            (issue) => `${file} ${issue.path.join('.')}: ${issue.message}`,
          ),
        )
        continue
      }
      const episode = parsed.data
      const entry = index.episodes.find((item) => item.id === episode.id)
      if (
        seen.has(episode.id) ||
        file !== `${episode.id}.json` ||
        !entry ||
        entry.title !== episode.title ||
        entry.domainId !== episode.domainId
      )
        errors.push(`${file}: ID, title, or domain does not match the episode index`)
      errors.push(...storyRuleErrors(file, episode))
      seen.add(episode.id)
    } catch (error) {
      errors.push(`${file}: ${String(error)}`)
    }
  }
  if (index.episodes.some((entry) => !seen.has(entry.id)))
    errors.push('Indexed episode is missing or invalid')
  return errors
}

/**
 * Product rules the schema alone cannot express (사회정서 12편, 2026-12-08). They apply to the
 * drafts; the reviewed stories keep the structure of their design documents.
 */
function storyRuleErrors(file: string, episode: StepEpisode): string[] {
  if (REVIEWED_IDS.includes(episode.id)) return []
  const errors: string[] = []
  const fail = (message: string) => errors.push(`${file}: ${message}`)
  if (episode.review.state !== 'draft' && episode.review.state !== 'reviewed')
    fail('a new story must be marked draft or reviewed')
  if (!episode.review.source?.includes('요청서')) fail('review.source must name the 요청서 ID')
  // 9-7 (2026-10-17): cheer instead of grading. The fixed praise word is 멋져요, not 잘했어요.
  if (JSON.stringify(episode).includes('잘했어요'))
    fail('use 멋져요 instead of 잘했어요 (docs/DECISIONS.md 9-7)')
  const kinds = episode.steps.map((step) => step.kind)
  const choiceAt = kinds.indexOf('choice')
  // 탐색(정답 없음) → 행동 선택 → 순서 맞추기 → 건너뛸 수 있는 상황별 미션.
  if (choiceAt < 1) fail('an exploration step must come before the action choice')
  if (kinds[choiceAt + 1] !== 'sequence') fail('the sequence must follow the action choice')
  episode.steps.forEach((step, index) => {
    const mission =
      step.kind === 'phrase_practice' || step.kind === 'picture_pick' || step.kind === 'turn_plan'
    if (mission && !step.skippable) fail(`steps.${index}: a 상황별 미션 must be skippable`)
    if (mission && index !== episode.steps.length - 1)
      fail(`steps.${index}: the 상황별 미션 comes last`)
    // When the story's safety note speaks of danger or fear, its order must not read as the
    // only right thing to do: the cards carry a caption saying so.
    if (
      step.kind === 'sequence' &&
      !step.safetyCaption &&
      /(위험|무서|무섭)/u.test(episode.safetyNote)
    )
      fail(`steps.${index}: the safety note mentions danger, so the sequence needs a safetyCaption`)
  })
  return errors
}
