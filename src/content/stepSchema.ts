import { z } from 'zod'
import { conversationIssues, conversationShape } from './conversation'

/**
 * Step-based episodes (2026-10-10, 2차 개선): a situation followed by an ordered list of
 * steps. Used by episodes whose activities do not fit the legacy choice + sorting flow.
 */
const Id = z.string().min(1)
const Option = z.object({ id: Id, text: z.string().min(1), feedback: z.string().min(1) })
const Line = z.object({ speaker: z.enum(['me', 'friend']), text: z.string().min(1) })

/** Ungraded pick (a feeling or a possible thought): every option is accepted. */
const ReflectStep = z.object({
  kind: z.literal('reflect'),
  label: z.string().min(1),
  prompt: z.string().min(1),
  /** Per-option feedback is optional when the source gives only the shared closing line. */
  options: z
    .array(
      Option.extend({
        feedback: z.string().min(1).optional(),
        /** Emotion id from the reviewed emotion set; shows the cartoon face card when present. */
        emotionId: z.string().min(1).optional(),
        /** Visible feeling name above a reason; the reason itself stays in text. */
        emotionLabel: z.string().min(1).optional(),
      }),
    )
    .min(2),
  /** Optional 도움말 (the source document's key sentence). */
  hint: z.string().min(1).optional(),
  /** Show an earlier feeling pick while the child explores its possible reasons. */
  selectionSummary: z
    .object({
      fromStep: z.number().int().nonnegative(),
      title: z.string().min(1),
      template: z.string().includes('{choice}'),
    })
    .optional(),
  closingTitle: z.string().min(1).optional(),
  closing: z.string().min(1),
  /** Pick as many as apply (e.g. 몸의 변화). Still ungraded. */
  multiSelect: z.boolean().optional(),
})
/** Graded pick: wrong options explain the outcome and the child may choose again. */
const ChoiceStep = z.object({
  kind: z.literal('choice'),
  label: z.string().min(1),
  prompt: z.string().min(1),
  options: z.array(Option).min(2),
  acceptedIds: z.array(Id).min(1),
  hint: z.string().min(1).optional(),
  /** Shown after a good choice when several choices are good (e.g. "다른 방법도 좋아요"). */
  solvedNote: z.string().min(1).optional(),
})
const DialogueStep = z.object({
  kind: z.literal('dialogue'),
  label: z.string().min(1),
  /** Question shown as the heading; defaults to the label. */
  prompt: z.string().min(1).optional(),
  lines: z.array(Line).min(1),
  message: z.string().min(1),
})
const SequenceStep = z.object({
  kind: z.literal('sequence'),
  /** 상황별 미션: the child may skip it and still finish the episode. */
  skippable: z.boolean().optional(),
  label: z.string().min(1),
  title: z.string().min(1),
  instruction: z.string().min(1),
  cards: z.array(z.object({ id: Id, text: z.string().min(1) })).min(2),
  /** The first order is the one shown as the example; every listed order is accepted. */
  acceptedOrders: z.array(z.array(Id)).min(1),
  correctFeedback: z.string().min(1),
  retryFeedback: z.string().min(1),
  hint: z.string().min(1),
  /**
   * Shown with the cards so the order is never read as a rule for danger, e.g. "위험하거나
   * 무서우면 순서와 상관없이 바로 어른에게 알려요." (사회정서 12편 요청서).
   */
  safetyCaption: z.string().min(1).optional(),
})
/**
 * 감정과 신체 반응 연결하기: tap a feeling, then a body signal. Any pair is accepted and
 * explained, because body signals differ from person to person.
 */
const EmotionBodyMatchStep = z.object({
  kind: z.literal('emotion_body_match'),
  /** 상황별 미션: the child may skip it and still finish the episode. */
  skippable: z.boolean().optional(),
  label: z.string().min(1),
  title: z.string().min(1),
  instruction: z.string().min(1),
  /** `when` completes "{when} {who} 사람이 있어요." e.g. "화가 날 때". */
  emotions: z.array(z.object({ id: Id, text: z.string().min(1), when: z.string().min(1) })).min(2),
  /** `who` is the adnominal form, e.g. "얼굴이 뜨거워지는". */
  bodies: z.array(z.object({ id: Id, text: z.string().min(1), who: z.string().min(1) })).min(2),
  feedbackTail: z.string().min(1),
  hint: z.string().min(1),
})
/** 상황에 맞는 말 고르기 → 도움 요청하기 → 말하기 연습, as one mission. */
const ExpressionChoiceStep = z.object({
  kind: z.literal('expression_choice'),
  /** 상황별 미션: the child may skip it and still finish the episode. */
  skippable: z.boolean().optional(),
  label: z.string().min(1),
  title: z.string().min(1),
  situations: z
    .array(
      z.object({
        id: Id,
        story: z.array(z.string().min(1)).min(1),
        question: z.string().min(1),
        hint: z.string().min(1).optional(),
        choices: z
          .array(
            z.object({
              id: Id,
              text: z.string().min(1),
              feedback: z.string().min(1),
              recommended: z.boolean().optional(),
            }),
          )
          .min(2),
      }),
    )
    .min(1),
  practice: z
    .object({
      title: z.string().min(1),
      sentence: z.string().min(1),
      listener: z.string().min(1),
      enableAudio: z.boolean(),
      completionMessage: z.string().min(1),
    })
    .optional(),
})
/** 친구와 대화하기: my line → the friend's answer, turn by turn (see conversation.ts). */
const ConversationStep = z.object({
  kind: z.literal('conversation'),
  label: z.string().min(1),
  skippable: z.boolean().optional(),
  ...conversationShape,
})
/**
 * 말 고르기·따라 말하기 (사회정서 12편 상황별 미션). `pick`: choose one phrase — every phrase
 * is accepted — then practise it. `say`: practise all phrases. Listening is optional and
 * reading is enough to finish; nothing is recorded or graded.
 */
const PhrasePracticeStep = z.object({
  kind: z.literal('phrase_practice'),
  skippable: z.boolean().optional(),
  label: z.string().min(1),
  title: z.string().min(1),
  instruction: z.string().min(1),
  mode: z.enum(['pick', 'say']),
  phrases: z
    .array(
      z.object({
        id: Id,
        /** The choice text (and the sentence to say, unless `say` or `guide` is given). */
        text: z.string().min(1),
        /** Sentence to say aloud when it differs from the choice text. */
        say: z.string().min(1).optional(),
        /** What to do, for practices that are not sentences (e.g. 숨 고르기). */
        guide: z.string().min(1).optional(),
        feedback: z.string().min(1).optional(),
        /** Overrides the mission's listener for this phrase. */
        listener: z.string().min(1).optional(),
      }),
    )
    .min(1),
  /** Who would hear it, shown beside the sentence ("친구에게", "선생님께"). */
  listener: z.string().min(1).optional(),
  enableAudio: z.boolean(),
  completionMessage: z.string().min(1),
})
/**
 * 그림 카드 고르기: tap the cards that fit (e.g. 준비물 찾기). Other cards explain why they are
 * not needed now and stay unselected. A card shows `card-<episode>-<id>` art once that file
 * exists (see devkitAssets), otherwise its `symbol`.
 */
const PicturePickStep = z.object({
  kind: z.literal('picture_pick'),
  skippable: z.boolean().optional(),
  label: z.string().min(1),
  title: z.string().min(1),
  instruction: z.string().min(1),
  items: z
    .array(
      z.object({
        id: Id,
        text: z.string().min(1),
        symbol: z.string().min(1),
        target: z.boolean(),
        feedback: z.string().min(1),
      }),
    )
    .min(2),
  completionMessage: z.string().min(1),
})
/**
 * 번갈아 정하기: pick an option for each slot (오늘 / 다음 놀이 시간). Using every option once
 * shows the completion message; otherwise a gentle retry message.
 */
const TurnPlanStep = z.object({
  kind: z.literal('turn_plan'),
  skippable: z.boolean().optional(),
  label: z.string().min(1),
  title: z.string().min(1),
  instruction: z.string().min(1),
  slots: z.array(z.object({ id: Id, label: z.string().min(1) })).min(2),
  options: z.array(z.object({ id: Id, text: z.string().min(1), symbol: z.string().min(1) })).min(2),
  completionMessage: z.string().min(1),
  retryMessage: z.string().min(1),
})
const NoteStep = z.object({
  kind: z.literal('note'),
  label: z.string().min(1),
  title: z.string().min(1),
  lines: z.array(z.string().min(1)).min(1),
})

export const EpisodeStepSchema = z.discriminatedUnion('kind', [
  ReflectStep,
  ChoiceStep,
  DialogueStep,
  SequenceStep,
  NoteStep,
  EmotionBodyMatchStep,
  ExpressionChoiceStep,
  ConversationStep,
  PhrasePracticeStep,
  PicturePickStep,
  TurnPlanStep,
])
export type EpisodeStep = z.infer<typeof EpisodeStepSchema>
export type ReflectStepData = z.infer<typeof ReflectStep>
export type SequenceMissionData = z.infer<typeof SequenceStep>
export type ConversationStepData = z.infer<typeof ConversationStep>
export type EmotionBodyMissionData = z.infer<typeof EmotionBodyMatchStep>
export type ExpressionChoiceMissionData = z.infer<typeof ExpressionChoiceStep>
export type PhrasePracticeMissionData = z.infer<typeof PhrasePracticeStep>
export type PicturePickMissionData = z.infer<typeof PicturePickStep>
export type TurnPlanMissionData = z.infer<typeof TurnPlanStep>

export const StepEpisodeSchema = z
  .object({
    format: z.literal('steps'),
    id: z.string().regex(/^[ABCDE]\d{2}$/),
    version: z.number().int().positive(),
    domainId: z.enum(['A', 'B', 'C', 'D', 'E']),
    title: z.string().min(1),
    /** Shown one sentence per line on the first screen. */
    situation: z.object({
      sentences: z.array(z.string().min(1)).min(1),
      /** Short speech bubbles drawn over the scene picture (from the source document). */
      bubbles: z.array(z.string().min(1)).optional(),
      /** Number of scene pictures (`scene-<ID>-1…`), when the source asks for several cuts. */
      panels: z.number().int().min(2).max(4).optional(),
      alt: z.string().min(1),
    }),
    steps: z.array(EpisodeStepSchema).min(1),
    takeaway: z.string().min(1),
    safetyNote: z.string().min(1),
    review: z.object({
      state: z.enum(['draft', 'reviewed', 'published', 'retired']),
      educatorSafetyNote: z.string().min(1).optional(),
      source: z.string().min(1).optional(),
    }),
  })
  .superRefine((episode, ctx) => {
    episode.steps.forEach((step, index) => {
      const issue = (message: string) =>
        ctx.addIssue({ code: 'custom', path: ['steps', index], message })
      if (step.kind === 'reflect' || step.kind === 'choice') {
        const ids = step.options.map((option) => option.id)
        if (new Set(ids).size !== ids.length) issue('Option IDs must be unique')
        if (step.kind === 'choice' && step.acceptedIds.some((id) => !ids.includes(id)))
          issue('Accepted option is missing')
      }
      if (step.kind === 'reflect' && step.selectionSummary) {
        const source = step.selectionSummary.fromStep
        const from = episode.steps[source]
        if (source >= index || from?.kind !== 'reflect')
          issue('Selection summary must reference an earlier reflection step')
        // The summary sentence names one pick, so neither end may be a pick-several step.
        else if (from.multiSelect || step.multiSelect)
          issue('Selection summary cannot be used with a multi-select step')
      }
      if (step.kind === 'phrase_practice') {
        const ids = step.phrases.map((phrase) => phrase.id)
        if (new Set(ids).size !== ids.length) issue('Phrase IDs must be unique')
        if (step.mode === 'pick' && ids.length < 2) issue('A pick needs at least two phrases')
      }
      if (step.kind === 'picture_pick') {
        const ids = step.items.map((item) => item.id)
        if (new Set(ids).size !== ids.length) issue('Picture IDs must be unique')
        if (!step.items.some((item) => item.target)) issue('Mark at least one picture as a target')
      }
      if (step.kind === 'turn_plan') {
        if (new Set(step.slots.map((s) => s.id)).size !== step.slots.length)
          issue('Slot IDs must be unique')
        if (new Set(step.options.map((o) => o.id)).size !== step.options.length)
          issue('Option IDs must be unique')
        if (step.slots.length !== step.options.length)
          issue('Each option is used once, so slots and options must match in number')
      }
      if (step.kind === 'conversation') conversationIssues(step).forEach(issue)
      if (
        step.kind === 'expression_choice' &&
        step.situations.some((situation) => !situation.choices.some((c) => c.recommended))
      )
        issue('Every situation needs a recommended choice')
      if (step.kind === 'expression_choice') {
        if (new Set(step.situations.map((s) => s.id)).size !== step.situations.length)
          issue('Situation IDs must be unique')
        for (const situation of step.situations)
          if (new Set(situation.choices.map((c) => c.id)).size !== situation.choices.length)
            issue('Expression choice IDs must be unique within a situation')
      }
      if (step.kind === 'sequence') {
        const ids = step.cards.map((card) => card.id)
        if (new Set(ids).size !== ids.length) issue('Card IDs must be unique')
        for (const order of step.acceptedOrders)
          if (
            order.length !== ids.length ||
            new Set(order).size !== ids.length ||
            order.some((id) => !ids.includes(id))
          )
            issue('Every order must use every card exactly once')
      }
    })
  })

export type StepEpisode = z.infer<typeof StepEpisodeSchema>
