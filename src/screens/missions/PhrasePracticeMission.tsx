import type { RefObject } from 'react'
import type { PhrasePracticeMissionData } from '@/content/stepSchema'
import type { OptionId } from '@/content/schema'
import { ChoiceCard } from '@/design/ChoiceCard'
import { phraseReady, type PhraseEvent, type PhraseState } from '@/engine/stepGame'
import { usePracticeVoice } from '@/services/practiceVoice'
import type { SpeakerArt } from './DialogueLines'

const letters = ['A', 'B', 'C', 'D', 'E', 'F'] as const

type Phrase = PhrasePracticeMissionData['phrases'][number]
/** A sentence to say, unless the practice is an action described by `guide` (숨 고르기). */
const sentenceOf = (phrase: Phrase) => phrase.say ?? (phrase.guide ? null : phrase.text)

/** What 문장 듣기 plays for the phrases on screen: the sentence, or the guide for an action. */
const phraseSpokenText = (phrases: Phrase[]) =>
  phrases
    .map((phrase) => sentenceOf(phrase) ?? phrase.guide)
    .filter(Boolean)
    .join(' ')

/**
 * 말 고르기·따라 말하기 (사회정서 12편 상황별 미션). In `pick` mode every phrase is accepted;
 * the chosen one is then practised. Listening is optional and reading is enough to finish —
 * nothing is recorded or graded, and the child never has to prove they did it in real life.
 */
export function PhrasePracticeMission({
  mission,
  state,
  dispatch,
  headingRef,
  art,
}: {
  mission: PhrasePracticeMissionData
  state: PhraseState
  dispatch: (event: PhraseEvent) => void
  headingRef: RefObject<HTMLHeadingElement | null>
  art: SpeakerArt
}) {
  const voice = usePracticeVoice(true)
  const picked = mission.phrases.find((phrase) => phrase.id === state.selectedId)
  const shown = mission.mode === 'say' ? mission.phrases : picked ? [picked] : []
  const ready = phraseReady(mission, state)
  const spoken = phraseSpokenText(shown)
  const hasSentence = shown.some((phrase) => sentenceOf(phrase))

  return (
    <>
      <div className="garden-card garden-guide garden-sort-guide">
        <h1 ref={headingRef} tabIndex={-1}>
          {mission.title}
        </h1>
        <p>{mission.instruction}</p>
      </div>

      {mission.mode === 'pick' && (
        <div role="radiogroup" aria-label={mission.title} className="garden-choices">
          {mission.phrases.map((phrase, i) => (
            <ChoiceCard
              key={phrase.id}
              variant="garden"
              id={letters[i] as OptionId}
              text={phrase.text}
              selected={state.selectedId === phrase.id}
              onSelect={() => dispatch({ type: 'pick', id: phrase.id })}
            />
          ))}
        </div>
      )}
      {picked?.feedback && (
        <p role="status" className="garden-card garden-message">
          {picked.feedback}
        </p>
      )}

      {ready && (
        <>
          <div className="garden-practice">
            {shown.map((phrase) => {
              const sentence = sentenceOf(phrase)
              const listener = phrase.listener ?? mission.listener
              return (
                <div key={phrase.id} className="garden-phrase">
                  {phrase.guide && <p className="garden-note">{phrase.guide}</p>}
                  {sentence && (
                    <div className="garden-dialogue__line" data-speaker="me">
                      <span className="garden-face">
                        <img src={art.me} alt="" />
                      </span>
                      <p>
                        <span className="sr-only">나: </span>
                        {sentence}
                      </p>
                    </div>
                  )}
                  {sentence && listener && (
                    <p className="garden-phrase__to">
                      <span aria-hidden="true">💬 </span>
                      {listener} 말해요
                    </p>
                  )}
                </div>
              )
            })}
          </div>
          <p className="garden-sort-status">
            {hasSentence
              ? '소리 내어 따라 말해 보아요. 읽어 보기만 해도 괜찮아요.'
              : '천천히 따라 해 보아요.'}
          </p>
          {mission.enableAudio && spoken && (
            <div className="garden-help">
              <button
                type="button"
                disabled={voice.speaking}
                onClick={() => {
                  voice.play(spoken)
                  dispatch({ type: 'listened' })
                }}
              >
                <span aria-hidden="true">🔊 </span>
                {hasSentence ? '문장 듣기' : '안내 듣기'}
              </button>
              <button
                type="button"
                disabled={!state.listened || voice.speaking}
                onClick={() => voice.play(spoken)}
              >
                다시 듣기
              </button>
            </div>
          )}
          {voice.unavailable && (
            <p role="status" className="garden-note">
              이 기기에서는 소리를 들을 수 없어요. 글을 읽어 보아요.
            </p>
          )}
          {state.practiced ? (
            <p role="status" className="garden-card garden-message">
              {mission.completionMessage}
            </p>
          ) : (
            <button
              type="button"
              className="garden-cta garden-cta--soft"
              onClick={() => dispatch({ type: 'practiced' })}
            >
              연습했어요
              <span aria-hidden="true">✓</span>
            </button>
          )}
        </>
      )}

      {(state.selectedId || state.practiced) && (
        <button
          type="button"
          className="garden-finish__again garden-retry"
          onClick={() => dispatch({ type: 'reset' })}
        >
          처음부터 다시 해보기
        </button>
      )}
    </>
  )
}
