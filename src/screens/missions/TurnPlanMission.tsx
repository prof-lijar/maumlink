import type { RefObject } from 'react'
import type { TurnPlanMissionData } from '@/content/stepSchema'
import {
  turnPlanDone,
  turnPlanFilled,
  type TurnPlanEvent,
  type TurnPlanState,
} from '@/engine/stepGame'
import { sound } from '@/services/sound'

/**
 * 번갈아 정하기: choose an option for each slot (오늘 / 다음 놀이 시간). Using every option once
 * shows the completion message; any order works. Otherwise a gentle note asks to try again.
 */
export function TurnPlanMission({
  mission,
  state,
  dispatch,
  headingRef,
  pictureFor,
}: {
  mission: TurnPlanMissionData
  state: TurnPlanState
  dispatch: (event: TurnPlanEvent) => void
  headingRef: RefObject<HTMLHeadingElement | null>
  /** The option's illustration, when its file exists (devkitAssets `cardArt`). */
  pictureFor: (optionId: string) => string | undefined
}) {
  const filled = turnPlanFilled(mission, state)
  const done = turnPlanDone(mission, state)

  return (
    <>
      <div className="garden-card garden-guide garden-sort-guide">
        <h1 ref={headingRef} tabIndex={-1}>
          {mission.title}
        </h1>
        <p>{mission.instruction}</p>
      </div>
      {mission.slots.map((slot) => (
        <section key={slot.id} className="garden-plan-slot" aria-labelledby={`plan-${slot.id}`}>
          <h2 id={`plan-${slot.id}`} className="garden-plan-slot__label">
            {slot.label}
          </h2>
          <div
            role="radiogroup"
            aria-labelledby={`plan-${slot.id}`}
            className="garden-plan-options"
          >
            {mission.options.map((option) => {
              const on = state.picks[slot.id] === option.id
              const image = pictureFor(option.id)
              return (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  className="garden-pick-tile garden-pick-tile--row"
                  data-found={on || undefined}
                  onClick={() => {
                    sound.play('tick')
                    dispatch({ type: 'pick', slotId: slot.id, optionId: option.id })
                  }}
                >
                  {image ? (
                    <img className="garden-pick-tile__image" src={image} alt="" />
                  ) : (
                    <span className="garden-pick-tile__symbol" aria-hidden="true">
                      {option.symbol}
                    </span>
                  )}
                  <span className="garden-pick-tile__text">{option.text}</span>
                </button>
              )
            })}
          </div>
        </section>
      ))}
      {done && (
        <p role="status" className="garden-card garden-message">
          {mission.completionMessage}
        </p>
      )}
      {filled && !done && (
        <p role="status" className="garden-note">
          {mission.retryMessage}
        </p>
      )}
      {Object.keys(state.picks).length > 0 && (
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
