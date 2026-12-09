/**
 * Stories without recorded clips yet (사회정서 drafts, 2026-12-08). The app reads them with the
 * device voice (speechSynthesis) until clips are generated, which is a separate, user-requested
 * job (external voice generation). The sentences are listed in docs/NARRATION_PENDING.md.
 * Remove an ID here once its clips are imported; the tests fail if a listed story is already
 * fully recorded or no longer exists.
 */
export const PENDING_NARRATION = ['A03', 'A04', 'B03', 'C03', 'D02', 'E02', 'E04']

/** Screen lines only the pending stories use (the pick-several guide in A04). */
const PENDING_SCREEN_SOURCES = ['screen.multiSelect']

/** True when an inventory source (`A03.steps.0.prompt`, `screen.retry`) has no recording yet. */
export const isPendingSource = (source: string) =>
  PENDING_NARRATION.includes(source.slice(0, 3)) || PENDING_SCREEN_SOURCES.includes(source)
