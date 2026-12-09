import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'

/**
 * 사회정서 상황별 미션 (2026-12-08): what the play-through in sel12.spec.ts does not cover —
 * keyboard-only use, a reload in the middle of a mission, 처음부터 다시 해보기, and the 1280px
 * layout. The Next button is not shown until the step is done.
 */
type Step = Record<string, any> & { kind: string }
const story = (id: string) =>
  JSON.parse(
    readFileSync(new URL(`../../content/episodes/${id}.json`, import.meta.url), 'utf8'),
  ) as { title: string; steps: Step[] }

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

const main = (page: Page) => page.locator('main')
const next = (page: Page) => page.getByRole('button', { name: '다음', exact: true }).click()
const noSideScroll = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)

/** Plays every step before the last (the mission) with the mouse. */
async function toMission(page: Page, id: string) {
  const data = story(id)
  await page.goto(`/episode/${id}/play`)
  await expect(page.getByRole('heading', { name: '상황을 살펴봐요' })).toBeVisible()
  await next(page)
  for (const step of data.steps.slice(0, -1)) {
    if (step.kind === 'reflect') {
      const role = step.multiSelect ? 'checkbox' : 'radio'
      await page.getByRole(role, { name: step.options[0].text, exact: true }).click()
    } else if (step.kind === 'choice') {
      const good = step.options.find((o: any) => o.id === step.acceptedIds[0])
      await page.getByRole('radio', { name: good.text, exact: true }).click()
      await page.getByRole('button', { name: '선택 확인하기' }).click()
    } else if (step.kind === 'sequence') {
      const text = (cid: string) => step.cards.find((c: any) => c.id === cid).text
      for (const cid of step.acceptedOrders[0])
        await page.getByRole('button', { name: text(cid), exact: true }).click()
      await page.getByRole('button', { name: '확인하기', exact: true }).click()
    }
    await next(page)
  }
  return data.steps.at(-1)!
}

async function finish(page: Page) {
  await page.getByRole('button', { name: '마무리하기', exact: true }).click()
  await expect(
    page.getByRole('heading', { name: '멋져요! 오늘도 새로운 방법을 배웠어요.' }),
  ).toBeVisible()
}

test('phrase pick: keyboard only, survives reloads', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  const step = await toMission(page, 'D02')
  const first = page.getByRole('radio', { name: step.phrases[0].text, exact: true })
  await first.focus()
  await page.keyboard.press('ArrowDown')
  const second = page.getByRole('radio', { name: step.phrases[1].text, exact: true })
  await expect(second).toBeChecked()
  await noSideScroll(page)
  await page.reload()
  await expect(page.getByRole('heading', { name: step.title })).toBeVisible()
  await expect(second).toBeChecked()
  const done = page.getByRole('button', { name: /연습했어요/ })
  await done.focus()
  await page.keyboard.press('Enter')
  await expect(main(page).getByText(step.completionMessage)).toBeVisible()
  await page.reload()
  await expect(main(page).getByText(step.completionMessage)).toBeVisible()
  // 처음부터 다시 해보기 clears the pick.
  await page.getByRole('button', { name: '처음부터 다시 해보기' }).click()
  await expect(page.getByRole('radio', { checked: true })).toHaveCount(0)
  await expect(page.getByRole('button', { name: '마무리하기', exact: true })).toHaveCount(0)
  await first.click()
  await page.getByRole('button', { name: /연습했어요/ }).click()
  await finish(page)
  expect(errors).toEqual([])
})

test('phrase say (A04): read-only finish at 1280px', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  const step = await toMission(page, 'A04')
  await expect(page.getByRole('heading', { name: step.title })).toBeVisible()
  await expect(page.getByRole('button', { name: '마무리하기', exact: true })).toHaveCount(0)
  await noSideScroll(page)
  await page.getByRole('button', { name: /연습했어요/ }).click()
  await expect(main(page).getByText(step.completionMessage)).toBeVisible()
  await finish(page)
})

test('multi-select reflection (A04) keeps both picks after a reload and can untick', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const data = story('A04')
  const at = data.steps.findIndex((s) => s.multiSelect)
  expect(at).toBeGreaterThanOrEqual(0)
  await page.goto('/episode/A04/play')
  await next(page)
  for (const step of data.steps.slice(0, at)) {
    if (step.kind === 'reflect')
      await page.getByRole('radio', { name: step.options[0].text, exact: true }).click()
    await next(page)
  }
  const step = data.steps[at]!
  const boxes = step.options.map((o: any) =>
    page.getByRole('checkbox', { name: o.text, exact: true }),
  )
  await boxes[0].focus()
  await page.keyboard.press('Space')
  await boxes[1].click()
  await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(2)
  await page.reload()
  await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(2)
  await boxes[0].click()
  await boxes[1].click()
  await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(0)
  await expect(page.getByRole('button', { name: '다음', exact: true })).toHaveCount(0)
})

test('picture pick (E02, E04): keyboard, reload, reset', async ({ page }) => {
  test.setTimeout(180_000)
  await page.setViewportSize({ width: 1280, height: 800 })
  for (const id of ['E02', 'E04']) {
    const step = await toMission(page, id)
    const targets = step.items.filter((i: any) => i.target)
    const tile = (item: any) => page.getByRole('button', { name: item.text, exact: true })
    await tile(targets[0]).focus()
    await page.keyboard.press('Enter')
    await expect(tile(targets[0])).toHaveAttribute('aria-pressed', 'true')
    await expect(main(page).getByText(`찾은 카드 1 / ${targets.length}`)).toBeVisible()
    await noSideScroll(page)
    await page.reload()
    await expect(tile(targets[0])).toHaveAttribute('aria-pressed', 'true')
    await page.getByRole('button', { name: '처음부터 다시 해보기' }).click()
    await expect(main(page).getByText(`찾은 카드 0 / ${targets.length}`)).toBeVisible()
    for (const item of targets) await tile(item).click()
    await expect(main(page).getByText(step.completionMessage)).toBeVisible()
    await page.reload()
    await expect(main(page).getByText(step.completionMessage)).toBeVisible()
    await finish(page)
  }
})

test('turn plan (B03): keyboard, reload, either order', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  const step = await toMission(page, 'B03')
  const radio = (slot: number, option: number) =>
    page
      .getByRole('radiogroup', { name: step.slots[slot].label })
      .getByRole('radio', { name: step.options[option].text })
  // The other way round from the main test: second game today, first game next time.
  await radio(0, 1).focus()
  await page.keyboard.press('Space')
  await expect(radio(0, 1)).toBeChecked()
  await expect(page.getByRole('button', { name: '마무리하기', exact: true })).toHaveCount(0)
  await page.reload()
  await expect(radio(0, 1)).toBeChecked()
  await radio(1, 0).click()
  await expect(main(page).getByText(step.completionMessage)).toBeVisible()
  await noSideScroll(page)
  await finish(page)
})

test('a new story half-played asks before resuming from the list', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const data = story('D02')
  await page.goto('/episode/D02/play')
  await next(page)
  await page.goto('/area/D')
  await page
    .locator('.garden-episode')
    .filter({ has: page.getByText(data.title, { exact: true }) })
    .click()
  await expect(page.getByRole('dialog')).toBeVisible()
  // The dialog shows the story symbol, never a broken picture.
  expect(
    await page.evaluate(
      () => [...document.images].filter((img) => img.complete && img.naturalWidth === 0).length,
    ),
  ).toBe(0)
  await page.screenshot({ path: '.tmp/sel12/recheck-resume-dialog.png' })
})
