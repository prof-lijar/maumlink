import type { RefObject } from 'react'
import type { PicturePickMissionData } from '@/content/stepSchema'
import { pictureDone, type PictureEvent, type PictureState } from '@/engine/stepGame'
import { sound } from '@/services/sound'

/**
 * 그림 카드 고르기: tap the cards that fit. Fitting cards stay marked; other cards explain why
 * they are not needed now. A card shows its illustration once one exists, otherwise a symbol.
 */
export function PicturePickMission({
  mission,
  state,
  dispatch,
  headingRef,
  pictureFor,
}: {
  mission: PicturePickMissionData
  state: PictureState
  dispatch: (event: PictureEvent) => void
  headingRef: RefObject<HTMLHeadingElement | null>
  /** The card's illustration, when its file exists (devkitAssets `cardArt`). */
  pictureFor: (itemId: string) => string | undefined
}) {
  const targets = mission.items.filter((item) => item.target)
  const done = pictureDone(mission, state)
  const last = mission.items.find((item) => item.id === state.lastId)

  return (
    <>
      <div className="garden-card garden-guide garden-sort-guide">
        <h1 ref={headingRef} tabIndex={-1}>
          {mission.title}
        </h1>
        <p>{mission.instruction}</p>
      </div>
      <div className="garden-pick-grid" role="group" aria-label={mission.title}>
        {mission.items.map((item) => {
          const found = state.found.includes(item.id)
          const image = pictureFor(item.id)
          return (
            <button
              key={item.id}
              type="button"
              className="garden-pick-tile"
              aria-pressed={found}
              data-found={found || undefined}
              onClick={() => {
                sound.play('tick')
                dispatch({ type: 'tap', id: item.id })
              }}
            >
              {image ? (
                <img className="garden-pick-tile__image" src={image} alt="" />
              ) : (
                <span className="garden-pick-tile__symbol" aria-hidden="true">
                  {item.symbol}
                </span>
              )}
              <span className="garden-pick-tile__text">{item.text}</span>
              {found && (
                <span className="garden-pick-tile__check" aria-hidden="true">
                  ✓
                </span>
              )}
            </button>
          )
        })}
      </div>
      <p className="garden-sort-status" role="status">
        {done ? '모두 찾았어요!' : `찾은 카드 ${state.found.length} / ${targets.length}`}
      </p>
      {last && !done && (
        <p className={last.target ? 'garden-card garden-message' : 'garden-note'}>
          {last.feedback}
        </p>
      )}
      {done && (
        <p role="status" className="garden-card garden-message">
          {mission.completionMessage}
        </p>
      )}
      {state.found.length > 0 && (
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
