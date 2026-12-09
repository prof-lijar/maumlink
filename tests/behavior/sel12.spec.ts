import { existsSync, readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

/**
 * 사회정서 drafts (2026-12-08; seven since 2026-12-09): every new story is played through on the
 * same map as the five older stories, driven by its own JSON so a wording change needs no edit
 * here.
 */
type Step = Record<string, any> & { kind: string }
interface Story {
  id: string
  title: string
  situation: { sentences: string[] }
  steps: Step[]
}
interface IndexEntry {
  id: string
  domainId: string
  title: string
}
const root = new URL('../../content/', import.meta.url)
const index = JSON.parse(readFileSync(new URL('episode-index.json', root), 'utf8')) as {
  episodes: IndexEntry[]
}
const story = (id: string) =>
  JSON.parse(readFileSync(new URL(`episodes/${id}.json`, root), 'utf8')) as Story
const OLDER = ['A01', 'B01', 'C01', 'D01', 'E01']
const added = index.episodes.filter((entry) => !OLDER.includes(entry.id))
/** A new story shows a picture only once its own `scene-<ID>` file exists (the user draws them). */
const hasScene = (id: string) =>
  existsSync(new URL(`../../public/img/v3/scene-${id}-800.webp`, import.meta.url))

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('maumlink.settings.v1')) {
      localStorage.setItem(
        'maumlink.settings.v1',
        JSON.stringify({
          state: { started: true, voiceEnabled: false, autoRead: false },
          version: 0,
        }),
      )
      localStorage.setItem(
        'maumlink.profile.mvp-v1',
        JSON.stringify({ state: { avatarId: 'sora' }, version: 0 }),
      )
    }
  })
})

/** No sideways scroll, no accessibility violation, and never a broken picture. */
async function checkScreen(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  const axe = await new AxeBuilder({ page })
    .include('main')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze()
  expect(
    axe.violations.flatMap((v) => v.nodes.map((n) => `${v.id} ${n.target.join(' ')}`)),
  ).toEqual([])
  await noBrokenImages(page)
}
async function noBrokenImages(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(() =>
        [...document.images]
          .filter((img) => !img.complete || img.naturalWidth === 0)
          .map((img) => img.getAttribute('src')),
      ),
    )
    .toEqual([])
}
const cta = (page: Page, last: boolean) =>
  page.getByRole('button', { name: last ? '마무리하기' : '다음', exact: true }).click()
const main = (page: Page) => page.locator('main')

async function playStep(page: Page, step: Step, last: boolean, skipMission: boolean) {
  switch (step.kind) {
    case 'reflect': {
      const role = step.multiSelect ? 'checkbox' : 'radio'
      const picks = step.multiSelect ? step.options.slice(0, 2) : [step.options.at(-1)]
      for (const option of picks)
        await page.getByRole(role, { name: option.text, exact: true }).click()
      if (step.multiSelect)
        await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(2)
      // Feelings, thoughts and body signals are never graded.
      await expect(main(page).getByText('다시 한 번 생각해 볼까요?')).toHaveCount(0)
      await expect(main(page).getByText(step.closing)).toBeVisible()
      return cta(page, last)
    }
    case 'dialogue':
      await expect(page.getByRole('heading', { name: step.prompt ?? step.label })).toBeVisible()
      await expect(main(page).getByText(step.message)).toBeVisible()
      return cta(page, last)
    case 'choice': {
      const wrong = step.options.find((o: any) => !step.acceptedIds.includes(o.id))
      if (wrong) {
        await page.getByRole('radio', { name: wrong.text, exact: true }).click()
        await page.getByRole('button', { name: '선택 확인하기' }).click()
        await expect(main(page).getByText('다시 한 번 생각해 볼까요?')).toBeVisible()
        await expect(main(page).getByText(wrong.feedback)).toBeVisible()
      }
      // The last accepted option, so multi-answer stories accept a non-first answer too.
      const good = step.options.find((o: any) => o.id === step.acceptedIds.at(-1))
      await page.getByRole('radio', { name: good.text, exact: true }).click()
      await page.getByRole('button', { name: '선택 확인하기' }).click()
      await expect(main(page).getByText(good.feedback)).toBeVisible()
      await expect(main(page).getByText('다시 한 번 생각해 볼까요?')).toHaveCount(0)
      if (step.solvedNote) await expect(main(page).getByText(step.solvedNote)).toBeVisible()
      return cta(page, last)
    }
    case 'sequence': {
      await expect(page.getByRole('button', { name: '이 미션 건너뛰기' })).toHaveCount(0)
      if (step.safetyCaption) await expect(main(page).getByText(step.safetyCaption)).toBeVisible()
      const text = (id: string) => step.cards.find((c: any) => c.id === id).text
      for (const id of step.acceptedOrders.at(-1))
        await page.getByRole('button', { name: text(id), exact: true }).click()
      await page.getByRole('button', { name: '확인하기', exact: true }).click()
      await expect(main(page).getByText(step.correctFeedback)).toBeVisible()
      return cta(page, last)
    }
  }
  // 상황별 미션
  await expect(page.getByRole('button', { name: '이 미션 건너뛰기' })).toBeVisible()
  if (skipMission) return page.getByRole('button', { name: '이 미션 건너뛰기' }).click()
  if (step.kind === 'phrase_practice') {
    if (step.mode === 'pick')
      await page.getByRole('radio', { name: step.phrases.at(-1).text, exact: true }).click()
    await page.getByRole('button', { name: /연습했어요/ }).click()
  } else if (step.kind === 'picture_pick') {
    // A card that does not belong explains itself and stays unpicked.
    const other = step.items.find((item: any) => !item.target)
    await page.getByRole('button', { name: other.text, exact: true }).click()
    await expect(main(page).getByText(other.feedback)).toBeVisible()
    await expect(page.getByRole('button', { name: other.text, exact: true })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
    for (const item of step.items.filter((i: any) => i.target))
      await page.getByRole('button', { name: item.text, exact: true }).click()
  } else if (step.kind === 'turn_plan') {
    // The same game twice is answered with a gentle second try, then one of each.
    for (const slot of step.slots)
      await page
        .getByRole('radiogroup', { name: slot.label })
        .getByRole('radio', { name: step.options[0].text })
        .click()
    await expect(main(page).getByText(step.retryMessage)).toBeVisible()
    await page
      .getByRole('radiogroup', { name: step.slots.at(-1).label })
      .getByRole('radio', { name: step.options.at(-1).text })
      .click()
  }
  await expect(main(page).getByText(step.completionMessage)).toBeVisible()
  await checkScreen(page)
  return cta(page, last)
}

for (const [width, height] of [
  [390, 844],
  [820, 1180],
]) {
  test(`the ${added.length} new stories play through on the shared map at ${width}px`, async ({
    page,
  }) => {
    test.setTimeout(420_000)
    await page.setViewportSize({ width, height })
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    const shot = (name: string) =>
      page.screenshot({ path: `.tmp/sel12/${width}/${name}.png`, fullPage: true })

    // One map, 12 stories.
    await page.goto('/')
    await expect(page.getByRole('status', { name: /전체 12개 중 0퍼센트/ })).toBeVisible()
    await noBrokenImages(page)
    await shot('map-start')

    // Each area lists its older story first, then the new ones; none shows a broken picture.
    for (const domainId of ['A', 'B', 'C', 'D', 'E']) {
      await page.goto(`/area/${domainId}`)
      const titles = index.episodes.filter((e) => e.domainId === domainId).map((e) => e.title)
      await expect(page.locator('.garden-episode__title')).toHaveText(titles)
      await checkScreen(page)
      await shot(`list-${domainId}`)
    }

    for (const [n, entry] of added.entries()) {
      const data = story(entry.id)
      await page.goto(`/area/${entry.domainId}`)
      await page
        .locator('.garden-episode')
        .filter({ has: page.getByText(data.title, { exact: true }) })
        .click()
      await expect(page.getByRole('heading', { name: '상황을 살펴봐요' })).toBeFocused()
      await expect(main(page).getByText(data.situation.sentences[0]!)).toBeVisible()
      // A story without its own picture shows the sentences alone: no frame, no stand-in.
      await expect(page.locator('.garden-scene__frame')).toHaveCount(hasScene(entry.id) ? 1 : 0)
      await shot(`${entry.id}-0-situation`)
      await checkScreen(page)
      await page.getByRole('button', { name: '다음', exact: true }).click()
      for (const [i, step] of data.steps.entries()) {
        const last = i === data.steps.length - 1
        if (last) {
          await expect(page.getByRole('button', { name: '이 미션 건너뛰기' })).toBeVisible()
          await noBrokenImages(page)
          await shot(`${entry.id}-${i + 1}-${step.kind}-start`)
        }
        await playStep(page, step, last, n % 4 === 3)
        if (!last) await shot(`${entry.id}-${i + 1}-${step.kind}`)
      }
      await expect(
        page.getByRole('heading', { name: '멋져요! 오늘도 새로운 방법을 배웠어요.' }),
      ).toBeVisible()
      await expect(main(page).getByText(`완료한 이야기 ${n + 1} / 12`)).toBeVisible()
      await noBrokenImages(page)
    }

    // Replaying a finished story does not count twice.
    await page.goto('/episode/B03/play')
    await expect(main(page).getByText(`완료한 이야기 ${added.length} / 12`)).toBeVisible()
    await page.getByRole('button', { name: '다시 연습하기' }).click()
    await expect(page.getByRole('heading', { name: '상황을 살펴봐요' })).toBeVisible()

    // The older five are untouched and still unplayed; the map counts both kinds together.
    await page.goto('/')
    await expect(page.getByRole('status', { name: /전체 12개 중 58퍼센트/ })).toBeVisible()
    for (const [area, total] of [
      ['자기 인식', 3],
      ['관계 인식', 2],
      ['관계 관리', 2],
      ['마음건강관리', 2],
      ['자기관리', 3],
    ] as const)
      await expect(
        page.getByRole('button', {
          name: new RegExp(`^${area}, .*${total}개 중 ${total - 1}개 완료`),
        }),
      ).toBeVisible()
    await shot('map-new-done')
    await page.goto('/area/A')
    await expect(page.locator('.garden-episode__done')).toHaveCount(2)
    await shot('list-A-done')
    expect(errors).toEqual([])
  })
}

test('an older record of the five stories is kept and counted with the new ones', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.addInitScript(() => {
    if (!localStorage.getItem('maumlink.progress.mvp-v2'))
      localStorage.setItem(
        'maumlink.progress.mvp-v2',
        JSON.stringify({ state: { completedEpisodeIds: ['A01', 'D01'] }, version: 0 }),
      )
  })
  await page.goto('/')
  await expect(
    page.getByRole('status', { name: /완료한 에피소드 2개, 전체 12개 중/ }),
  ).toBeVisible()
  await page.goto('/area/D')
  await expect(page.locator('.garden-episode__done')).toHaveCount(1)
  // The new story in the same area starts fresh, beside the finished older one.
  await page
    .locator('.garden-episode')
    .filter({ has: page.getByText(story('D02').title, { exact: true }) })
    .click()
  await expect(page.getByRole('heading', { name: '상황을 살펴봐요' })).toBeFocused()
})
