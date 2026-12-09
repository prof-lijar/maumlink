import { z } from 'zod'
import {
  ConversationStateSchema,
  conversationDone,
  initialConversation,
  validConversation,
} from './conversation'
import type {
  EmotionBodyMissionData,
  EpisodeStep,
  ExpressionChoiceMissionData,
  PhrasePracticeMissionData,
  PicturePickMissionData,
  SequenceMissionData,
  StepEpisode,
  TurnPlanMissionData,
} from '@/content/stepSchema'

/* ── mission: 행동 순서 맞추기 (sequence) ──────────────────────────────────── */

export const SequenceStateSchema = z.object({
  kind: z.literal('sequence'),
  /** Display order of the cards, shuffled once when the mission starts. */
  pool: z.array(z.string()),
  placed: z.array(z.string()),
  result: z.enum(['correct', 'wrong']).nullable(),
  attempts: z.number().int().nonnegative(),
  hintVisible: z.boolean(),
})
export type SequenceState = z.infer<typeof SequenceStateSchema>
export type SequenceEvent =
  | { type: 'place'; id: string }
  | { type: 'remove'; id: string }
  | { type: 'check' }
  | { type: 'toggleHint' }
  | { type: 'reset' }

/** Shuffle so the cards never start already in an accepted order. */
export function shuffleCards(mission: SequenceMissionData, random = Math.random): string[] {
  const ids = mission.cards.map((card) => card.id)
  const accepted = (order: string[]) =>
    mission.acceptedOrders.some((ok) => ok.join('|') === order.join('|'))
  for (let tries = 0; tries < 20; tries++) {
    const order = [...ids]
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1))
      ;[order[i], order[j]] = [order[j]!, order[i]!]
    }
    if (!accepted(order)) return order
  }
  return [...ids].reverse()
}

export const initialSequence = (
  mission: SequenceMissionData,
  random = Math.random,
): SequenceState => ({
  kind: 'sequence',
  pool: shuffleCards(mission, random),
  placed: [],
  result: null,
  attempts: 0,
  hintVisible: false,
})

export function reduceSequence(
  state: SequenceState,
  event: SequenceEvent,
  mission: SequenceMissionData,
): SequenceState {
  if (event.type === 'toggleHint') return { ...state, hintVisible: !state.hintVisible }
  if (event.type === 'reset') return { ...state, placed: [], result: null, hintVisible: false }
  if (state.result === 'correct') return state
  switch (event.type) {
    case 'place':
      if (state.placed.includes(event.id) || !state.pool.includes(event.id)) return state
      return { ...state, placed: [...state.placed, event.id], result: null }
    case 'remove':
      return { ...state, placed: state.placed.filter((id) => id !== event.id), result: null }
    case 'check': {
      if (state.placed.length !== mission.cards.length) return state
      const correct = mission.acceptedOrders.some(
        (order) => order.join('|') === state.placed.join('|'),
      )
      // A different order keeps the cards in place and opens the hint (명세 5.2-6).
      return {
        ...state,
        result: correct ? 'correct' : 'wrong',
        attempts: state.attempts + 1,
        hintVisible: correct ? state.hintVisible : true,
      }
    }
  }
}

/* ── mission: 감정과 신체 반응 연결하기 (emotion ↔ body) ──────────────────── */

export const EmotionBodyStateSchema = z.object({
  kind: z.literal('emotion_body_match'),
  selectedEmotionId: z.string().nullable(),
  /** One line per feeling; linking a feeling again replaces its line. */
  links: z.array(z.object({ emotionId: z.string(), bodyId: z.string() })),
  /** The most recent link, whose explanation is showing. */
  lastEmotionId: z.string().nullable(),
  hintVisible: z.boolean(),
})
export type EmotionBodyState = z.infer<typeof EmotionBodyStateSchema>
export type EmotionBodyEvent =
  | { type: 'selectEmotion'; id: string }
  | { type: 'selectBody'; id: string }
  | { type: 'toggleHint' }
  | { type: 'reset' }

export const initialEmotionBody = (): EmotionBodyState => ({
  kind: 'emotion_body_match',
  selectedEmotionId: null,
  links: [],
  lastEmotionId: null,
  hintVisible: false,
})

export function reduceEmotionBody(
  state: EmotionBodyState,
  event: EmotionBodyEvent,
  mission: EmotionBodyMissionData,
): EmotionBodyState {
  switch (event.type) {
    case 'toggleHint':
      return { ...state, hintVisible: !state.hintVisible }
    case 'reset':
      return initialEmotionBody()
    case 'selectEmotion':
      if (!mission.emotions.some((emotion) => emotion.id === event.id)) return state
      return {
        ...state,
        selectedEmotionId: state.selectedEmotionId === event.id ? null : event.id,
      }
    case 'selectBody': {
      const emotionId = state.selectedEmotionId
      if (!emotionId || !mission.bodies.some((body) => body.id === event.id)) return state
      return {
        ...state,
        selectedEmotionId: null,
        links: [
          ...state.links.filter((link) => link.emotionId !== emotionId),
          { emotionId, bodyId: event.id },
        ],
        lastEmotionId: emotionId,
      }
    }
  }
}

/** "화가 날 때 얼굴이 뜨거워지는 사람이 있어요. 내 몸에서는 …" — every pair is explained. */
export function emotionBodyFeedback(
  mission: EmotionBodyMissionData,
  emotionId: string,
  bodyId: string,
): string {
  const emotion = mission.emotions.find((item) => item.id === emotionId)
  const body = mission.bodies.find((item) => item.id === bodyId)
  if (!emotion || !body) return ''
  return `${emotion.when} ${body.who} 사람이 있어요. ${mission.feedbackTail}`
}

/* ── mission: 상황에 맞는 말 고르기 + 도움 요청 + 말하기 연습 (expression) ─── */

export const ExpressionStateSchema = z.object({
  kind: z.literal('expression_choice'),
  /** Index into situations; situations.length = the practice screen. */
  situationIndex: z.number().int().nonnegative(),
  picks: z.array(z.string().nullable()),
  listened: z.boolean(),
  practiced: z.boolean(),
  hintVisible: z.boolean().default(false),
})
export type ExpressionState = z.infer<typeof ExpressionStateSchema>
export type ExpressionEvent =
  | { type: 'pick'; id: string }
  | { type: 'nextSituation' }
  | { type: 'listened' }
  | { type: 'practiced' }
  | { type: 'reset' }
  | { type: 'toggleHint' }

export const initialExpression = (mission: ExpressionChoiceMissionData): ExpressionState => ({
  kind: 'expression_choice',
  situationIndex: 0,
  picks: mission.situations.map(() => null),
  listened: false,
  practiced: false,
  hintVisible: false,
})

const expressionPicked = (mission: ExpressionChoiceMissionData, state: ExpressionState) => {
  const situation = mission.situations[state.situationIndex]
  const pick = state.picks[state.situationIndex]
  return Boolean(situation?.choices.some((choice) => choice.id === pick))
}

export function reduceExpression(
  state: ExpressionState,
  event: ExpressionEvent,
  mission: ExpressionChoiceMissionData,
): ExpressionState {
  const onPractice = state.situationIndex >= mission.situations.length
  switch (event.type) {
    case 'reset':
      return initialExpression(mission)
    case 'toggleHint':
      return { ...state, hintVisible: !state.hintVisible }
    case 'pick': {
      const situation = mission.situations[state.situationIndex]
      if (!situation?.choices.some((choice) => choice.id === event.id)) return state
      return {
        ...state,
        picks: state.picks.map((pick, i) => (i === state.situationIndex ? event.id : pick)),
      }
    }
    case 'nextSituation':
      // Every choice gives explanatory feedback; self-expression is never forced.
      if (onPractice || !expressionPicked(mission, state)) return state
      if (state.situationIndex === mission.situations.length - 1 && !mission.practice) return state
      return { ...state, situationIndex: state.situationIndex + 1, hintVisible: false }
    case 'listened':
      return onPractice ? { ...state, listened: true } : state
    case 'practiced':
      // Listening is optional: reading the sentence is enough to finish (명세 5.1).
      return onPractice ? { ...state, practiced: true } : state
  }
}

export function expressionDone(mission: ExpressionChoiceMissionData, state: ExpressionState) {
  if (mission.practice) return state.practiced
  return state.situationIndex === mission.situations.length - 1 && expressionPicked(mission, state)
}

/* ── mission: 말 고르기·따라 말하기 (phrase practice) ─────────────────────── */

export const PhraseStateSchema = z.object({
  kind: z.literal('phrase_practice'),
  /** `pick` mode: the chosen phrase. Every phrase is accepted. */
  selectedId: z.string().nullable(),
  listened: z.boolean(),
  practiced: z.boolean(),
})
export type PhraseState = z.infer<typeof PhraseStateSchema>
export type PhraseEvent =
  { type: 'pick'; id: string } | { type: 'listened' } | { type: 'practiced' } | { type: 'reset' }

export const initialPhrase = (): PhraseState => ({
  kind: 'phrase_practice',
  selectedId: null,
  listened: false,
  practiced: false,
})

/** `say` mode is ready at once; `pick` mode once a phrase is chosen. */
export const phraseReady = (mission: PhrasePracticeMissionData, state: PhraseState) =>
  mission.mode === 'say' || mission.phrases.some((p) => p.id === state.selectedId)

export function reducePhrase(
  state: PhraseState,
  event: PhraseEvent,
  mission: PhrasePracticeMissionData,
): PhraseState {
  switch (event.type) {
    case 'reset':
      return initialPhrase()
    case 'pick':
      if (mission.mode !== 'pick' || !mission.phrases.some((p) => p.id === event.id)) return state
      return state.selectedId === event.id
        ? state
        : { ...state, selectedId: event.id, listened: false, practiced: false }
    case 'listened':
      return phraseReady(mission, state) ? { ...state, listened: true } : state
    case 'practiced':
      // Listening is optional: reading the sentence is enough to finish.
      return phraseReady(mission, state) ? { ...state, practiced: true } : state
  }
}

/* ── mission: 그림 카드 고르기 (picture pick) ───────────────────────────────── */

export const PictureStateSchema = z.object({
  kind: z.literal('picture_pick'),
  found: z.array(z.string()),
  /** The most recently tapped card, whose explanation is showing. */
  lastId: z.string().nullable(),
})
export type PictureState = z.infer<typeof PictureStateSchema>
export type PictureEvent = { type: 'tap'; id: string } | { type: 'reset' }

export const initialPicture = (): PictureState => ({
  kind: 'picture_pick',
  found: [],
  lastId: null,
})

export function reducePicture(
  state: PictureState,
  event: PictureEvent,
  mission: PicturePickMissionData,
): PictureState {
  if (event.type === 'reset') return initialPicture()
  const item = mission.items.find((candidate) => candidate.id === event.id)
  if (!item) return state
  // Only fitting cards are kept; other cards just explain themselves.
  const found =
    item.target && !state.found.includes(item.id) ? [...state.found, item.id] : state.found
  return { ...state, found, lastId: item.id }
}

export const pictureDone = (mission: PicturePickMissionData, state: PictureState) =>
  mission.items.filter((item) => item.target).every((item) => state.found.includes(item.id))

/* ── mission: 번갈아 정하기 (turn plan) ─────────────────────────────────────── */

export const TurnPlanStateSchema = z.object({
  kind: z.literal('turn_plan'),
  picks: z.record(z.string(), z.string()),
})
export type TurnPlanState = z.infer<typeof TurnPlanStateSchema>
export type TurnPlanEvent = { type: 'pick'; slotId: string; optionId: string } | { type: 'reset' }

export const initialTurnPlan = (): TurnPlanState => ({ kind: 'turn_plan', picks: {} })

export function reduceTurnPlan(
  state: TurnPlanState,
  event: TurnPlanEvent,
  mission: TurnPlanMissionData,
): TurnPlanState {
  if (event.type === 'reset') return initialTurnPlan()
  if (
    !mission.slots.some((slot) => slot.id === event.slotId) ||
    !mission.options.some((option) => option.id === event.optionId)
  )
    return state
  return { ...state, picks: { ...state.picks, [event.slotId]: event.optionId } }
}

export const turnPlanFilled = (mission: TurnPlanMissionData, state: TurnPlanState) =>
  mission.slots.every((slot) => state.picks[slot.id])

/** Every option used once (e.g. 오늘 피구, 다음에 줄넘기 — or the other way round). */
export const turnPlanDone = (mission: TurnPlanMissionData, state: TurnPlanState) =>
  turnPlanFilled(mission, state) &&
  new Set(mission.slots.map((slot) => state.picks[slot.id])).size === mission.options.length

/* ── single picks ──────────────────────────────────────────────────────────── */

const ReflectStateSchema = z.object({
  kind: z.literal('reflect'),
  selectedId: z.string().nullable(),
  /** `multiSelect` steps (e.g. 몸의 변화); absent in saves made before it existed. */
  selectedIds: z.array(z.string()).optional(),
  /** What the child said through 말로 이야기하기; counts as an answer like a picked card. */
  spoken: z.string().optional(),
})
const ChoiceStateSchema = z.object({
  kind: z.literal('choice'),
  selectedId: z.string().nullable(),
  /** What the child said through 말로 이야기하기; counts as an answer like a confirmed card. */
  spoken: z.string().optional(),
  /** The option whose feedback is showing (set when the child confirms). */
  submittedId: z.string().nullable(),
  solved: z.boolean(),
  hintVisible: z.boolean(),
})
const PlainStateSchema = z.object({ kind: z.literal('plain') })
export const StepStateSchema = z.discriminatedUnion('kind', [
  ReflectStateSchema,
  ChoiceStateSchema,
  PlainStateSchema,
  SequenceStateSchema,
  EmotionBodyStateSchema,
  ExpressionStateSchema,
  ConversationStateSchema,
  PhraseStateSchema,
  PictureStateSchema,
  TurnPlanStateSchema,
])
export type StepState = z.infer<typeof StepStateSchema>
export type ChoiceState = z.infer<typeof ChoiceStateSchema>

export function initialStepState(step: EpisodeStep, random = Math.random): StepState {
  switch (step.kind) {
    case 'reflect':
      return { kind: 'reflect', selectedId: null }
    case 'choice':
      return {
        kind: 'choice',
        selectedId: null,
        submittedId: null,
        solved: false,
        hintVisible: false,
      }
    case 'sequence':
      return initialSequence(step, random)
    case 'emotion_body_match':
      return initialEmotionBody()
    case 'expression_choice':
      return initialExpression(step)
    case 'conversation':
      return initialConversation()
    case 'phrase_practice':
      return initialPhrase()
    case 'picture_pick':
      return initialPicture()
    case 'turn_plan':
      return initialTurnPlan()
    default:
      return { kind: 'plain' }
  }
}

type ReflectState = Extract<StepState, { kind: 'reflect' }>

/** Ungraded pick: single steps replace the choice, multi-select steps toggle it. */
export function reduceReflect(
  state: ReflectState,
  id: string,
  step: Extract<EpisodeStep, { kind: 'reflect' }>,
): ReflectState {
  if (!step.options.some((option) => option.id === id)) return state
  if (!step.multiSelect) return { ...state, selectedId: id }
  const current = state.selectedIds ?? []
  const selectedIds = current.includes(id) ? current.filter((x) => x !== id) : [...current, id]
  return { ...state, selectedIds, selectedId: selectedIds.at(-1) ?? null }
}

export type ChoiceEvent =
  { type: 'select'; id: string } | { type: 'submit' } | { type: 'toggleHint' }

export function reduceChoice(
  state: ChoiceState,
  event: ChoiceEvent,
  step: Extract<EpisodeStep, { kind: 'choice' }>,
): ChoiceState {
  if (event.type === 'toggleHint') return { ...state, hintVisible: !state.hintVisible }
  if (event.type === 'select') {
    if (!step.options.some((option) => option.id === event.id)) return state
    // Changing one's mind is always allowed, even after an accepted answer: the new pick
    // simply needs confirming again (2026-10-12 user report: "can't change option").
    if (state.solved && state.selectedId === event.id) return state
    return { ...state, selectedId: event.id, submittedId: null, solved: false }
  }
  if (state.solved) return state
  if (!state.selectedId) return state
  const solved = step.acceptedIds.includes(state.selectedId)
  return {
    ...state,
    submittedId: state.selectedId,
    solved,
    hintVisible: state.hintVisible || (!solved && Boolean(step.hint)),
  }
}

/** Whether the child may move on from this step. */
export function stepDone(state: StepState | undefined, step?: EpisodeStep): boolean {
  if (!state) return false
  switch (state.kind) {
    case 'emotion_body_match':
      return state.links.length > 0
    case 'expression_choice':
      return step?.kind === 'expression_choice' ? expressionDone(step, state) : false
    case 'conversation':
      return step?.kind === 'conversation' ? conversationDone(state, step) : false
    case 'reflect':
      return (
        state.selectedId !== null || (state.selectedIds?.length ?? 0) > 0 || Boolean(state.spoken)
      )
    case 'phrase_practice':
      return state.practiced
    case 'picture_pick':
      return step?.kind === 'picture_pick' ? pictureDone(step, state) : false
    case 'turn_plan':
      return step?.kind === 'turn_plan' ? turnPlanDone(step, state) : false
    case 'choice':
      return state.solved || Boolean(state.spoken)
    case 'plain':
      return true
    case 'sequence':
      return state.result === 'correct'
  }
}

/* ── whole episode ─────────────────────────────────────────────────────────── */

/** `screen` 0 = situation, 1…n = steps, n + 1 = completion. */
export const StepGameSchema = z.object({
  screen: z.number().int().nonnegative(),
  steps: z.array(StepStateSchema),
  /** Personal wrap-up generated from what the child said (undefined when nothing was spoken). */
  wrapup: z.string().optional(),
})
export type StepGame = z.infer<typeof StepGameSchema>

export const initialStepGame = (episode: StepEpisode, random = Math.random): StepGame => ({
  screen: 0,
  steps: episode.steps.map((step) => initialStepState(step, random)),
})

export const completionScreen = (episode: StepEpisode) => episode.steps.length + 1

/** What the child said on each screen, in order, for the personal wrap-up. */
export function spokenTurns(
  episode: StepEpisode,
  game: StepGame,
): Array<{ prompt?: string; said: string }> {
  return game.steps.flatMap((state, index) => {
    const step = episode.steps[index]
    if ((state.kind === 'reflect' || state.kind === 'choice') && state.spoken && step)
      return [{ prompt: 'prompt' in step ? step.prompt : undefined, said: state.spoken }]
    return []
  })
}

const keyFor = (id: string) => `maumlink.steps.mvp-v1.${id}`
const SavedSchema = z.object({
  packId: z.literal('mvp-v1'),
  episodeId: z.string(),
  contentVersion: z.number().int(),
  state: StepGameSchema,
})

/** Saved references and completion claims must match the current content. */
function validStepState(state: StepState, step: EpisodeStep): boolean {
  if (step.kind === 'dialogue' || step.kind === 'note') return state.kind === 'plain'
  if (state.kind === 'reflect' && step.kind === 'reflect') {
    const exists = (id: string) => step.options.some((o) => o.id === id)
    return (
      (state.selectedId === null || exists(state.selectedId)) &&
      (state.selectedIds ?? []).every(exists) &&
      new Set(state.selectedIds).size === (state.selectedIds?.length ?? 0) &&
      (!state.selectedIds?.length || Boolean(step.multiSelect))
    )
  }
  if (state.kind === 'phrase_practice' && step.kind === 'phrase_practice')
    return (
      (state.selectedId === null ||
        (step.mode === 'pick' && step.phrases.some((p) => p.id === state.selectedId))) &&
      (!(state.practiced || state.listened) || phraseReady(step, state))
    )
  if (state.kind === 'picture_pick' && step.kind === 'picture_pick')
    return (
      new Set(state.found).size === state.found.length &&
      state.found.every((id) => step.items.some((item) => item.id === id && item.target)) &&
      (state.lastId === null || step.items.some((item) => item.id === state.lastId))
    )
  if (state.kind === 'turn_plan' && step.kind === 'turn_plan')
    return Object.entries(state.picks).every(
      ([slot, option]) =>
        step.slots.some((s) => s.id === slot) && step.options.some((o) => o.id === option),
    )
  if (state.kind === 'choice' && step.kind === 'choice') {
    const exists = (id: string | null) => id === null || step.options.some((o) => o.id === id)
    return (
      exists(state.selectedId) &&
      exists(state.submittedId) &&
      (!state.solved ||
        (state.selectedId === state.submittedId &&
          step.acceptedIds.includes(state.submittedId ?? '')))
    )
  }
  if (state.kind === 'expression_choice' && step.kind === 'expression_choice') {
    const max = step.situations.length - (step.practice ? 0 : 1)
    return (
      state.situationIndex <= max &&
      state.picks.length === step.situations.length &&
      state.picks.every(
        (id, i) =>
          (id !== null || i >= state.situationIndex) &&
          (id === null || step.situations[i]!.choices.some((c) => c.id === id)),
      ) &&
      (!(state.practiced || state.listened) ||
        (Boolean(step.practice) && state.situationIndex === step.situations.length))
    )
  }
  if (state.kind === 'sequence' && step.kind === 'sequence') {
    const ids = step.cards.map((c) => c.id)
    return (
      state.pool.length === ids.length &&
      new Set(state.pool).size === ids.length &&
      state.pool.every((id) => ids.includes(id)) &&
      new Set(state.placed).size === state.placed.length &&
      state.placed.every((id) => ids.includes(id)) &&
      (state.result !== 'correct' ||
        step.acceptedOrders.some((order) => order.join('|') === state.placed.join('|')))
    )
  }
  if (state.kind === 'conversation' && step.kind === 'conversation')
    return validConversation(state, step)
  if (state.kind === 'emotion_body_match' && step.kind === 'emotion_body_match') {
    const emotionExists = (id: string | null) =>
      id === null || step.emotions.some((e) => e.id === id)
    return (
      emotionExists(state.selectedEmotionId) &&
      emotionExists(state.lastEmotionId) &&
      new Set(state.links.map((l) => l.emotionId)).size === state.links.length &&
      state.links.every(
        (l) =>
          step.emotions.some((e) => e.id === l.emotionId) &&
          step.bodies.some((b) => b.id === l.bodyId),
      )
    )
  }
  return false
}

export type LoadedStepGame = { kind: 'empty' } | { kind: 'valid'; state: StepGame }

/**
 * Restores an unfinished step session. A save from another content version, or one that no
 * longer fits the steps, is dropped silently and the story starts over: the child never sees
 * a recovery notice (2026-10-11 TODO). Completed-episode records are kept.
 */
export function inspectStepGame(episode: StepEpisode): LoadedStepGame {
  const result = checkStepGame(episode)
  if (result.kind === 'invalid') {
    clearStepGame(episode.id)
    return { kind: 'empty' }
  }
  return result
}

function checkStepGame(episode: StepEpisode): LoadedStepGame | { kind: 'invalid' } {
  try {
    const raw = localStorage.getItem(keyFor(episode.id))
    if (!raw) return { kind: 'empty' }
    const saved = SavedSchema.safeParse(JSON.parse(raw))
    if (
      !saved.success ||
      saved.data.episodeId !== episode.id ||
      saved.data.contentVersion !== episode.version ||
      saved.data.state.steps.length !== episode.steps.length ||
      saved.data.state.screen > completionScreen(episode) ||
      saved.data.state.steps.some(
        (state, index) => !validStepState(state, episode.steps[index]!),
      ) ||
      saved.data.state.steps.some((state, index) => {
        const step = episode.steps[index]
        // Past steps must be done, unless the mission could be (and was) skipped.
        const skippable = Boolean(step && 'skippable' in step && step.skippable)
        return index < saved.data.state.screen - 1 && !stepDone(state, step) && !skippable
      })
    )
      return { kind: 'invalid' }
    return { kind: 'valid', state: saved.data.state }
  } catch {
    return { kind: 'invalid' }
  }
}

export function loadStepGame(episode: StepEpisode): StepGame | null {
  const loaded = inspectStepGame(episode)
  return loaded.kind === 'valid' ? loaded.state : null
}

export function saveStepGame(episode: StepEpisode, state: StepGame): boolean {
  try {
    localStorage.setItem(
      keyFor(episode.id),
      JSON.stringify({
        packId: 'mvp-v1',
        episodeId: episode.id,
        contentVersion: episode.version,
        state,
      }),
    )
    return true
  } catch {
    return false
  }
}

export function clearStepGame(id: string) {
  try {
    localStorage.removeItem(keyFor(id))
  } catch {
    // Storage may be unavailable; a fresh in-memory start is enough.
  }
}

export type StepGameStatus = 'fresh' | 'in_progress' | 'finished'

/**
 * Where the saved session of a story stands, so the story list can ask before resuming a
 * half-done story or replaying a finished one. A save still on the situation screen counts as
 * fresh: nothing was chosen yet.
 */
export function stepGameStatus(episode: StepEpisode): StepGameStatus {
  const loaded = inspectStepGame(episode)
  if (loaded.kind !== 'valid' || loaded.state.screen === 0) return 'fresh'
  return loaded.state.screen >= completionScreen(episode) ? 'finished' : 'in_progress'
}
