import { readdirSync } from 'node:fs'
import { MemoryRouter, Route, Routes } from 'react-router'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { EpisodePlay } from '@/screens/EpisodePlay'
import { episodeIndex, episodesFor } from '@/content/episodeIndex'
import { getStepEpisode, stepEpisodes } from '@/content/episodes'
import type {
  PhrasePracticeMissionData,
  PicturePickMissionData,
  TurnPlanMissionData,
} from '@/content/stepSchema'
import {
  initialPhrase,
  initialPicture,
  initialStepState,
  initialTurnPlan,
  pictureDone,
  reduceChoice,
  reducePhrase,
  reducePicture,
  reduceTurnPlan,
  stepDone,
  turnPlanDone,
} from '@/engine/stepGame'
import { cardArt, episodeThumb, sceneArt } from '@/design/devkitAssets'
import { PROGRESS_KEY, useMvpProgress } from '@/services/mvpProgress'
import { useProfile } from '@/services/profile'
import { useSettings } from '@/services/settings'

/**
 * 사회정서 drafts (added 2026-12-08) beside the five reviewed stories, on the same map. Five more
 * drafts told the same situation as a reviewed story and were taken out on 2026-12-09.
 */
const ADDED = ['A03', 'A04', 'B03', 'C03', 'D02', 'E02', 'E04']
/** Taken out on 2026-12-09: each repeated a reviewed story's situation (A01, B01, C01, D01, E01). */
const REMOVED = ['A02', 'B02', 'C02', 'D03', 'E03']
/** The five stories that were already in the app (from the design documents). */
const REVIEWED = ['A01', 'B01', 'C01', 'D01', 'E01']
/**
 * Pictures arrive one by one (the user draws them), so what a story shows is checked against
 * the files that are really in public/img/v3, not against a fixed list.
 */
const artOnDisk = new Set(readdirSync('public/img/v3'))
const drawn = (name: string, width: number) => artOnDisk.has(`${name}-${width}.webp`)
/** A new story whose situation picture does not exist yet, if any is left. */
const withoutScene = ADDED.find((id) => !drawn(`scene-${id}`, 800))
const added = stepEpisodes.filter((episode) => ADDED.includes(episode.id))

beforeEach(() => {
  localStorage.clear()
  useSettings.setState({ started: true })
  useProfile.setState({ avatarId: 'haru' })
  useMvpProgress.setState({ completedEpisodeIds: [] })
})

function play(id: string) {
  return render(
    <MemoryRouter initialEntries={[`/episode/${id}/play`]}>
      <Routes>
        <Route path="/episode/:episodeId/play" element={<EpisodePlay />} />
        <Route path="/area/:domainId" element={<p>목록 화면</p>} />
      </Routes>
    </MemoryRouter>,
  )
}
const step = (id: string, kind: string) => getStepEpisode(id)!.steps.find((s) => s.kind === kind)!
const next = (user: ReturnType<typeof userEvent.setup>) =>
  user.click(screen.getByRole('button', { name: /다음/ }))
async function order(user: ReturnType<typeof userEvent.setup>, cards: string[]) {
  for (const text of cards) await user.click(screen.getByRole('button', { name: text }))
  await user.click(screen.getByRole('button', { name: /확인하기/ }))
}

describe('사회정서 drafts: data', () => {
  it('adds 7 drafts to the five reviewed stories: 3·2·2·2·3 per area', () => {
    expect(added.map((episode) => episode.id)).toEqual(ADDED)
    expect((['A', 'B', 'C', 'D', 'E'] as const).map((d) => episodesFor(d).length)).toEqual([
      3, 2, 2, 2, 3,
    ])
    for (const episode of added) {
      expect(episode.version, episode.id).toBe(1)
      expect(episode.review.state, episode.id).toBe('draft')
      expect(episode.review.source, episode.id).toMatch(/^요청서 [A-D]0[1-3]/)
      expect(episode.id[0], episode.id).toBe(episode.domainId)
    }
    // The five older stories come from the design documents, not from the 요청서.
    for (const id of REVIEWED)
      expect(getStepEpisode(id)!.review.source ?? '', id).not.toMatch(/요청서/)
    expect(getStepEpisode('B03')!.title).toBe('서로 생각이 달라요')
  })

  it('keeps one story per situation: the drafts that repeated a reviewed story are out', () => {
    const ids = episodeIndex.episodes.map((e) => e.id)
    for (const id of REMOVED) {
      expect(ids, id).not.toContain(id)
      expect(getStepEpisode(id), id).toBeUndefined()
    }
    const situations = stepEpisodes.map((e) => e.situation.sentences.join(' '))
    expect(new Set(situations).size).toBe(situations.length)
  })

  it('every new story: exploration → choice → sequence → one skippable mission at the end', () => {
    for (const episode of added) {
      const kinds = episode.steps.map((s) => s.kind)
      const choiceAt = kinds.indexOf('choice')
      const sequenceAt = kinds.indexOf('sequence')
      expect(choiceAt, episode.id).toBeGreaterThan(0)
      for (const kind of kinds.slice(0, choiceAt))
        expect(['reflect', 'dialogue'], episode.id).toContain(kind)
      expect(sequenceAt, episode.id).toBe(choiceAt + 1)
      const sequence = episode.steps[sequenceAt]!
      expect('skippable' in sequence && sequence.skippable, episode.id).toBeFalsy()
      expect(sequence.kind === 'sequence' && sequence.cards.length, episode.id).toBe(3)
      const mission = episode.steps.at(-1)!
      expect(['phrase_practice', 'picture_pick', 'turn_plan'], episode.id).toContain(mission.kind)
      expect('skippable' in mission && mission.skippable, episode.id).toBe(true)
      expect(kinds.length, episode.id).toBe(sequenceAt + 2)
      const choice = episode.steps[choiceAt]!
      expect(choice.kind === 'choice' && choice.options.length, episode.id).toBe(3)
    }
  })

  // No story has two good answers since 2026-12-09, but the engine still supports it.
  it('a choice with several good answers accepts each of them', () => {
    const one = step('D02', 'choice')
    if (one.kind !== 'choice') throw new Error('D02 has a choice step')
    const both = { ...one, acceptedIds: ['A', 'B'] }
    const start = initialStepState(both)
    if (start.kind !== 'choice') throw new Error('choice state')
    for (const [id, solved] of [
      ['A', true],
      ['B', true],
      ['C', false],
    ] as const) {
      const picked = reduceChoice(start, { type: 'select', id }, both)
      expect(reduceChoice(picked, { type: 'submit' }, both).solved, id).toBe(solved)
    }
  })

  it('sequences that touch danger say the order is not a rule when it is unsafe', () => {
    for (const id of ['C03']) {
      const s = step(id, 'sequence')
      expect(s.kind === 'sequence' && s.safetyCaption, id).toMatch(/어른/)
    }
  })

  it('pictures: a story shows its own picture once drawn, else none', () => {
    for (const id of REVIEWED) expect(sceneArt[id], id).toMatch(/\.webp$/)
    for (const id of REVIEWED) expect(episodeThumb[id], id).toMatch(/\.webp$/)
    for (const id of ADDED) {
      // No stand-in picture from another story.
      if (drawn(`scene-${id}`, 800)) expect(sceneArt[id], id).toContain(`/scene-${id}-800.webp`)
      else expect(sceneArt[id], id).toBeUndefined()
      // The list shows the story's symbol until its thumbnail exists.
      if (drawn(`thumb-${id}`, 400)) expect(episodeThumb[id], id).toContain(`/thumb-${id}-`)
      else expect(episodeThumb[id], id).toBeUndefined()
    }
    // A feeling face has no fallback, so every `emotionId` in the stories needs its file.
    for (const episode of stepEpisodes)
      for (const step of episode.steps)
        if (step.kind === 'reflect')
          for (const option of step.options)
            if (option.emotionId)
              expect(drawn(`face-${option.emotionId}`, 400), `${episode.id} ${option.text}`).toBe(
                true,
              )
    // Mission cards likewise: a picture only when its file is there.
    for (const episode of added)
      for (const item of episode.steps.flatMap((s) =>
        s.kind === 'picture_pick' ? s.items : s.kind === 'turn_plan' ? s.options : [],
      )) {
        const name = `card-${episode.id}-${item.id}`
        if (drawn(name, 400)) expect(cardArt(episode.id, item.id), name).toContain(`/${name}-`)
        else expect(cardArt(episode.id, item.id), name).toBeUndefined()
      }
  })
})

describe('사회정서 drafts: mission engines', () => {
  it('phrase pick: every phrase is accepted; practising finishes; listening is optional', () => {
    const mission = step('D02', 'phrase_practice') as PhrasePracticeMissionData
    expect(reducePhrase(initialPhrase(), { type: 'practiced' }, mission).practiced).toBe(false)
    for (const phrase of mission.phrases) {
      let state = reducePhrase(initialPhrase(), { type: 'pick', id: phrase.id }, mission)
      state = reducePhrase(state, { type: 'practiced' }, mission)
      expect(stepDone(state, mission)).toBe(true)
    }
  })

  it('phrase say: ready at once', () => {
    const mission = step('A04', 'phrase_practice') as PhrasePracticeMissionData
    expect(reducePhrase(initialPhrase(), { type: 'practiced' }, mission).practiced).toBe(true)
  })

  it('picture pick: other cards explain and stay unselected; done when all targets are found', () => {
    const mission = step('E02', 'picture_pick') as PicturePickMissionData
    let state = reducePicture(initialPicture(), { type: 'tap', id: 'car' }, mission)
    expect(state.found).toEqual([])
    expect(state.lastId).toBe('car')
    state = reducePicture(state, { type: 'tap', id: 'notebook' }, mission)
    expect(pictureDone(mission, state)).toBe(false)
    state = reducePicture(state, { type: 'tap', id: 'pencilcase' }, mission)
    expect(pictureDone(mission, state)).toBe(true)
  })

  it('turn plan: the same game twice is not done; one of each (either order) is done', () => {
    const mission = step('B03', 'turn_plan') as TurnPlanMissionData
    let state = initialTurnPlan()
    state = reduceTurnPlan(state, { type: 'pick', slotId: 'today', optionId: 'dodgeball' }, mission)
    state = reduceTurnPlan(state, { type: 'pick', slotId: 'next', optionId: 'dodgeball' }, mission)
    expect(turnPlanDone(mission, state)).toBe(false)
    state = reduceTurnPlan(state, { type: 'pick', slotId: 'today', optionId: 'jumprope' }, mission)
    expect(turnPlanDone(mission, state)).toBe(true)
  })
})

describe('사회정서 drafts: screens and records', () => {
  it('D02: ungraded feeling, a second try on the choice, mission skipped, counted out of 12', async () => {
    const user = userEvent.setup()
    play('D02')
    await next(user)

    await user.click(screen.getByRole('radio', { name: /잘 모르겠어요/ }))
    expect(screen.queryByText('다시 한 번 생각해 볼까요?')).not.toBeInTheDocument()
    await next(user)

    await user.click(screen.getByRole('radio', { name: /책상에 엎드려/ }))
    await user.click(screen.getByRole('button', { name: '선택 확인하기' }))
    expect(screen.getByText('다시 한 번 생각해 볼까요?')).toBeInTheDocument()
    await user.click(screen.getByRole('radio', { name: /잠깐 쉬어도 돼요/ }))
    await user.click(screen.getByRole('button', { name: '선택 확인하기' }))
    expect(screen.getByText(/쉬고 싶은 마음을 솔직하게/)).toBeInTheDocument()
    await next(user)

    // The sequence cannot be skipped.
    expect(screen.queryByRole('button', { name: '이 미션 건너뛰기' })).not.toBeInTheDocument()
    await order(user, [
      '선생님에게 “잠깐 쉬어도 돼요?”라고 여쭤봐요.',
      '선생님과 이야기한 뒤 정해진 곳에서 잠깐 쉬어요.',
      '휴식을 마치고 다시 해봐요.',
    ])
    await next(user)

    // The 상황별 미션 can be skipped and the story still completes.
    await user.click(screen.getByRole('button', { name: '이 미션 건너뛰기' }))
    expect(
      await screen.findByRole('heading', { name: '멋져요! 오늘도 새로운 방법을 배웠어요.' }),
    ).toBeInTheDocument()
    expect(screen.getByText('완료한 이야기 1 / 12')).toBeInTheDocument()
    // Same record as the five older stories: nothing is migrated or reset.
    expect(PROGRESS_KEY).toBe('maumlink.progress.mvp-v2')
    expect(JSON.parse(localStorage.getItem(PROGRESS_KEY)!).state.completedEpisodeIds).toEqual([
      'D02',
    ])
  })

  it('A04: its picture carries the description; body changes are pick-several', async () => {
    const user = userEvent.setup()
    const { container } = play('A04')
    const picture = container.querySelector('.garden-scene__frame img')
    if (drawn('scene-A04', 800))
      expect(picture).toHaveAttribute('alt', getStepEpisode('A04')!.situation.alt)
    else expect(picture).toBeNull()
    await next(user)
    await user.click(screen.getByRole('radio', { name: /답답해요/ }))
    await next(user)

    const body = screen.getByRole('group', { name: '몸의 변화 살펴보기' })
    expect(screen.getByText('해당하는 것을 모두 골라요.')).toBeInTheDocument()
    await user.click(within(body).getByRole('checkbox', { name: /주먹에 힘이/ }))
    await user.click(within(body).getByRole('checkbox', { name: /얼굴이 뜨거워져요/ }))
    expect(within(body).getAllByRole('checkbox', { checked: true })).toHaveLength(2)
    await user.click(within(body).getByRole('checkbox', { name: /주먹에 힘이/ }))
    expect(within(body).getAllByRole('checkbox', { checked: true })).toHaveLength(1)
    await next(user)

    await user.click(screen.getByRole('radio', { name: /도움을 요청해요/ }))
    await user.click(screen.getByRole('button', { name: '선택 확인하기' }))
    expect(screen.getByText(/포기하지 않고 도움을 요청했군요/)).toBeInTheDocument()
  })

  // Not run once every story has a picture: there is then no such screen to show.
  it.skipIf(!withoutScene)('a story whose picture is not drawn yet shows its text alone', () => {
    const { container } = play(withoutScene!)
    // The sentences stand alone, with no frame and no image.
    expect(container.querySelector('.garden-scene__frame')).toBeNull()
    expect(container.querySelector('.garden-scene img')).toBeNull()
    expect(
      screen.getByText(getStepEpisode(withoutScene!)!.situation.sentences[0]!),
    ).toBeInTheDocument()
  })

  it('B03: its picture carries the description; both thoughts shown; the turn plan takes one of each game', async () => {
    const user = userEvent.setup()
    const { container } = play('B03')
    // Shown with the story's description once `scene-B03` exists; text alone before that.
    const picture = container.querySelector('.garden-scene__frame img')
    if (drawn('scene-B03', 800))
      expect(picture).toHaveAttribute('alt', getStepEpisode('B03')!.situation.alt)
    else expect(picture).toBeNull()
    expect(screen.getByText(getStepEpisode('B03')!.situation.sentences[0]!)).toBeInTheDocument()
    await next(user)
    expect(
      screen.getByRole('heading', { name: '나와 친구가 하고 싶은 놀이는 어떤가요?' }),
    ).toBeInTheDocument()
    await next(user)
    await user.click(screen.getByRole('radio', { name: /항상 같은 놀이/ }))
    await user.click(screen.getByRole('button', { name: '선택 확인하기' }))
    expect(screen.getByText('다시 한 번 생각해 볼까요?')).toBeInTheDocument()
    await user.click(screen.getByRole('radio', { name: /서로 다른 놀이를 좋아할 수/ }))
    await user.click(screen.getByRole('button', { name: '선택 확인하기' }))
    await next(user)
    await order(user, [
      '친구가 하고 싶은 놀이를 들어요.',
      '두 사람이 원하는 놀이를 모두 할 방법을 생각해요.',
      '친구와 이야기하고 함께 정해요.',
    ])
    await next(user)

    const today = screen.getByRole('radiogroup', { name: '오늘' })
    const later = screen.getByRole('radiogroup', { name: '다음 놀이 시간' })
    await user.click(within(today).getByRole('radio', { name: /피구/ }))
    await user.click(within(later).getByRole('radio', { name: /피구/ }))
    expect(screen.getByText(/두 놀이를 한 번씩 골라 볼까요/)).toBeInTheDocument()
    await user.click(within(later).getByRole('radio', { name: /줄넘기/ }))
    expect(screen.getByText(/이제 친구에게 이 방법이 좋은지 물어봐요/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '마무리하기' }))
    expect(await screen.findByText('완료한 이야기 1 / 12')).toBeInTheDocument()
  })

  it('A03: any helpful phrase is accepted and practising needs no audio', async () => {
    const user = userEvent.setup()
    play('A03')
    await next(user)
    await user.click(screen.getByRole('radio', { name: /짜증나요/ }))
    await next(user)
    await user.click(screen.getByRole('radio', { name: /잠깐 마음을 가라앉히고/ }))
    await user.click(screen.getByRole('button', { name: '선택 확인하기' }))
    await next(user)
    await order(user, [
      '잠깐 멈추고 내 마음을 알아차려요.',
      '우유를 쏟았다고 가족에게 알려요.',
      '닦을 도구를 준비해 안전하게 닦아요.',
    ])
    await next(user)

    await user.click(screen.getByRole('radio', { name: /당황스럽지만 해결할 수 있어/ }))
    await user.click(screen.getByRole('button', { name: /연습했어요/ }))
    expect(screen.getByText(/나에게 도움이 되는 말을 해줄 수 있어요/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '마무리하기' }))
    expect(await screen.findByText(/누구나 실수할 수 있어요/)).toBeInTheDocument()
  })

  it('E02: a card shows its symbol until its art exists; other cards explain, not scold', async () => {
    const user = userEvent.setup()
    play('E02')
    await next(user)
    await user.click(screen.getByRole('radio', { name: /준비물 그림 목록/ }))
    await next(user)
    await user.click(screen.getByRole('radio', { name: /그림 목록에서 챙길 물건을 확인해요/ }))
    await user.click(screen.getByRole('button', { name: '선택 확인하기' }))
    await next(user)
    await order(user, [
      '그림 준비물 목록을 봐요.',
      '목록에 있는 물건을 가방에 넣어요.',
      '목록과 가방 속 물건을 확인해요.',
    ])
    await next(user)

    const mission = step('E02', 'picture_pick') as PicturePickMissionData
    const cards = screen.getByRole('group', { name: mission.title })
    // A drawn card is decorative (its name is the button text); the rest show a symbol.
    expect(within(cards).queryByRole('img')).toBeNull()
    expect(cards.querySelectorAll('img')).toHaveLength(
      mission.items.filter((item) => drawn(`card-E02-${item.id}`, 400)).length,
    )
    const car = mission.items.find((item) => item.id === 'car')!
    await user.click(within(cards).getByRole('button', { name: /장난감 자동차/ }))
    expect(screen.getByText(car.feedback)).toBeInTheDocument()
    expect(within(cards).getByRole('button', { name: /장난감 자동차/ })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
    await user.click(within(cards).getByRole('button', { name: /공책/ }))
    expect(screen.getByText('찾은 카드 1 / 2')).toBeInTheDocument()
    await user.click(within(cards).getByRole('button', { name: /필통/ }))
    expect(screen.getByText(mission.completionMessage)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '마무리하기' }))
    expect(await screen.findByText('완료한 이야기 1 / 12')).toBeInTheDocument()
  })
})
