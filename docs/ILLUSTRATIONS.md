# Illustration provenance

The teal/ivory redesign also replaces the displayed playground image with a matching illustration. The original remains intact. Its new paths are `public/img/generated/social-playground-v2.png`, `social-playground-v2-800.webp` and `social-playground-v2-1600.webp` in the same directory. Created with the built-in image-generation tool; inspected for the separate observer, three playing classmates, calm expressions and absence of embedded text.

**2026-10-04:** the lesson again shows the design document's inserted illustration (`public/img/social-playground.png`); the v2 file is kept but unused.

## Playground redesign prompt

Use case: illustration-story. Landscape 16:10 picture-book educational illustration for Maum:Link, a calm Korean social-emotional learning app. Korean elementary school playground at recess. A nine-year-old child in a muted purple shirt stands a little apart on the left, watching three classmates playing together with a ball on the right, wanting to join but not yet invited. Keep all four children fully within the central 80 percent so they remain visible in a 4:3 center crop. Include the observer's face in three-quarter view, subtle hesitant expression, no tears. The playing children have small friendly smiles, not exaggerated cartoon faces. Do not show exclusion or deliberate bullying. Style: refined hand-painted children's picture book, soft pencil outlines, delicate gouache texture on warm ivory paper, natural child proportions, muted sage green, buttery yellow, dusty pink and powder blue. Friendly daylight, rounded simple shapes, readable hands and faces, sparse school building and tree in background. No text, lettering, speech balloons, signage, badges, borders, UI, scores or exaggerated expressions. Single full-canvas scene, not collage.

Generated with the built-in image-generation tool on 2026-10-03; no runtime image service. The client originals are preserved. New assets are provisional illustrations for content-team review, not commissioned final art. The classroom presentation image replaces the displayed source slide; the original remains in public/img and content-source.

Assets are in `public/img/generated/`: each base name has an 800px PNG fallback and 800/1600px WebP sources. Optimized with the project's Sharp dependency. They are included in the PWA precache.

## Final prompts

### relation-pencil-prank

Use case: illustration-story. Create a finished landscape 16:10 educational story illustration for Maum:Link, a calm Korean social-emotional learning app. Elementary Korean classroom at break time. Two Korean children aged 9–10 near a pale wooden school desk: one quietly holds the other child's pencil behind their back, while that friend looks for the missing pencil on the desk, subtly unhappy, not laughing. The hidden pencil must be visible to the viewer. Calm neutral expressions, no malicious grin. One clear readable scene. Style: refined hand-painted children's picture book, soft pencil outlines, delicate gouache texture on warm ivory paper, natural child proportions, muted sage green, buttery yellow, dusty pink and powder blue. Friendly daylight, rounded simple shapes, readable hands and faces, generous quiet space. Frame all important action within the central 80% to survive responsive cropping. No text, lettering, speech balloons, signage, badges, borders, UI, scores, tears, exaggerated expressions or judgmental symbols. This is a single full-canvas illustration, not a collage.

### mind-lunch-line

Use case: illustration-story. Create a finished landscape 16:10 educational story illustration for Maum:Link, a calm Korean social-emotional learning app. Korean elementary school lunchroom. Children aged 9–10 queue toward a serving counter. One child is stepping sideways into the line ahead of another child. The child immediately behind pauses, uncertain what to say. Show the interrupted queue clearly through spacing and poses. Trays, simple school lunch counter, very spare background. Calm subtle expressions, no malicious grin. One clear readable scene. Style: refined hand-painted children's picture book, soft pencil outlines, delicate gouache texture on warm ivory paper, natural child proportions, muted sage green, buttery yellow, dusty pink and powder blue. Friendly daylight, rounded simple shapes, readable hands and faces, generous quiet space. Frame all important action within the central 80% to survive responsive cropping. No text, lettering, speech balloons, signage, badges, borders, UI, scores, tears, exaggerated expressions or judgmental symbols. This is a single full-canvas illustration, not a collage.

### self-presentation-teasing-v2

Use case: illustration-story. Landscape 16:10 picture-book educational illustration for Maum:Link, a calm Korean social-emotional learning app. A Korean elementary school classroom. A nine-year-old girl stands at the front holding her presentation paper with both hands, looking shy and a little uneasy. Two classmates at their desks behind her quietly laugh and whisper to each other about her presentation. Subtle recognizable expressions, no tears, no exaggerated laughing, no pointing or villain faces. All main action in central 80% of frame. Soft pencil outlines, refined hand-painted gouache, warm ivory paper texture, muted sage green, buttery yellow, dusty pink, powder blue. Natural child proportions. Friendly daylight, spare uncluttered background. Single scene. No text, letters, speech balloons, numbers, signage, borders, UI or scores.

## Review

Inspected all three generated outputs. Pencil is visibly hidden, lunch queue is interrupted, presentation classmates whisper while the presenter appears uneasy. No UI text, tears, or failure markers. Illustration briefs and all lesson strings are unchanged. The original playground scene is preserved as a source asset; the later teal/ivory redesign displays the new matching playground illustration described above.

## 2026-10-03 — 현재 삽화 검토

사용자의 체크리스트 후속 작업 요청에 따라 현재 네 PNG를 다시 확인했다. 연필 장면은 숨긴 연필과 찾는 친구가 보이고, 운동장 장면은 떨어진 관찰자와 함께 노는 세 아이가 보인다. 발표 장면은 발표자와 웃으며 이야기하는 두 친구가 보인다. 급식실 장면은 줄 사이로 들어오는 아이를 보여주지만 새치기라는 의미는 원문 이야기와 함께 전달된다. 포함된 UI 글자나 정오답 표시가 없다.

현재 앱에서 계속 사용할 수 있다는 개발 검토 판단이며 원문 작성자·교육 전문가 승인 또는 아동 대상 이해도 검증은 아니다. 최신 사용 지시에 따라 한국어 학습 문구는 PDF 원문으로 복원했고 기존 삽화는 유지했다. 앞선 “문구 변경 없음”은 당시 변경의 기록이다.

## 2026-10-09 — Cartoon set (v3) generated with the Codex CLI

All pictures the redesigned screens show live in `public/img/v3` and were generated once from `content-source/art/manifest.json` with `pnpm art:generate` (Codex CLI `codex exec` + its built-in image tool, 1024–1536 px, transparent PNG for sprites) and converted with `pnpm art:build` (Sharp). Raw renders land in `content-source/art/raw` (gitignored, about 39 MB; regenerate with `pnpm art:generate`); style references (the two client boards and a first boy + puppy render) are in `content-source/art/refs` and are attached to every generation so the set stays consistent.

| Group | Files | Used on |
|---|---|---|
| Companions | `char-haru`, `char-sora`, `char-mina`, `char-jun` | Start, character pick, Home greeting, wrap-up |
| Guide (마음이) | `guide-wave`, `guide-point`, `guide-think`, `guide-cheer`, `celebrate` | Every question bubble, hint, feedback, wrap-up |
| Village | `bg-village`, `place-self`, `place-social`, `place-relation`, `place-mind` (scene vignettes; the earlier generic buildings were replaced on 2026-10-09 at the user's request) | Start background, Home map |
| Faces | `face-<emotion id>` × 15 | Emotion cards, chosen-feeling chip, explorers, recap |
| Scenes | `scene-self-presentation-teasing`, `scene-social-playground`, `scene-relation-pencil-prank`, `scene-mind-lunch-line` | Situation screen and the small scene peek on later steps |

Prompts are the manifest entries plus the shared `style` sentence; they ask for no text, no tears in scenes, no villain faces, and keep the action inside the central 80 %. The speech-bubble positions for the presentation scene were re-tuned to the new picture (`situation.bubbles`).

Review (developer, 2026-10-09): every scene matches its brief — the presentation classmates whisper behind the presenter, the playground shows the observer apart from three players, the hidden pencil is visible behind the prankster's back, the lunch queue is visibly cut in front of the main character. Faces are distinct and readable at 72 px. No embedded text or right/wrong symbols. As with earlier sets, these are provisional illustrations for the content team's pedagogical review, not commissioned final art. To regenerate one item: `pnpm art:generate --only face-shy --force && pnpm art:build`.

## 2026-12-08 — 사회정서 12편: 사용자가 직접 그릴 그림

사회정서 12편의 새 그림은 생성하지 않는다. 사용자가 직접 그려 넣는다. 그림이 없어도 앱은 동작한다. 장면 그림이 없으면 문장만 보이고, 목록·미션 카드는 기호(이모지)를 보여 준다.

### 넣는 방법

1. 아래 이름으로 PNG를 만들어 `content-source/art/raw/`에 둔다(이 폴더는 Git에 올라가지 않으므로 없으면 만든다).
2. `pnpm art:build`(또는 `npx tsx scripts/build-art.ts`)를 실행한다. `public/img/v3/`에 WebP가 생긴다.
3. 앱을 다시 빌드한다. 코드 수정은 필요 없다. 파일 이름이 맞으면 화면에 나타난다.
4. 장면 그림을 넣은 이야기는 `content/episodes/<ID>.json`의 `situation.alt`(그림 설명)가 그림과 맞는지 확인한다.

| 종류 | 원본 파일 이름 | 권장 크기 | 배경 |
| --- | --- | --- | --- |
| 상황 장면 | `scene-<ID>.png` | 가로 1536 × 세로 1024 | 꽉 찬 그림(투명 아님) |
| 목록 그림 | `thumb-<ID>.png` | 1024 × 1024 | 투명 |
| 미션 카드 | `card-<ID>-<카드 ID>.png` | 1024 × 1024 | 투명 |

### 필요한 그림

기존 그림을 다시 쓰는 5편(같은 상황): A02(`scene-self-presentation-teasing`), B02(`scene-social-playground`), C02(`scene-relation-pencil-prank`), D03(`scene-mind-lunch-line`), E03(`scene-E01-urge`). 이 5편에 자기 그림 `scene-<ID>.png`를 넣으면 그 그림이 대신 쓰인다. B02의 문장은 "놀이터"인데 다시 쓰는 그림은 운동장이다.

| 이야기 | 상황 장면 | 미션 카드 |
| --- | --- | --- |
| A03 실수했을 때 내 마음 | `scene-A03` 식탁에서 우유를 쏟은 장면 | 없음 |
| A04 잘 안될 때 내 몸의 신호 | `scene-A04` 종이접기가 잘 안되는 장면 | 없음 |
| B03 서로 생각이 달라요 | `scene-B03` 운동장에서 나는 피구, 친구는 줄넘기를 하고 싶은 장면 | `card-B03-dodgeball` 피구, `card-B03-jumprope` 줄넘기 |
| C03 그만해 주세요 | `scene-C03` 친구가 모자를 잡아당기는 장면(다치는 모습·울음 없이) | 없음 |
| D02 잠깐 쉬고 싶어요 | `scene-D02` 수학 문제가 어려워 지친 장면 | 없음 |
| E02 내 가방을 차근차근 챙겨요 | `scene-E02` 준비물 목록을 보며 가방을 챙기는 장면 | `card-E02-notebook` 공책, `card-E02-pencilcase` 필통, `card-E02-car` 장난감 자동차, `card-E02-ball` 공, `card-E02-snack` 과자 |
| E04 놀이를 마치고 다음 활동을 준비해요 | `scene-E04` 블록 놀이 중 저녁 먹을 시간이 된 장면 | `card-E04-wash` 손 씻기, `card-E04-table` 식탁에 앉기, `card-E04-blocks` 블록 다시 꺼내기, `card-E04-tv` 텔레비전 보기 |

목록 그림은 12편 모두 필요하다: `thumb-A02`, `thumb-A03`, `thumb-A04`, `thumb-B02`, `thumb-B03`, `thumb-C02`, `thumb-C03`, `thumb-D02`, `thumb-D03`, `thumb-E02`, `thumb-E03`, `thumb-E04`.

위 표와 목록은 처음에 필요했던 30장 전체다. 받은 그림과 남은 그림은 아래 "받은 그림"에 적는다.

C03의 "싫어요." 보기에는 처음에 맞는 얼굴 그림이 없어 글자만 보였다. 2026-12-09에 감정 ID `dislike`와 `face-dislike` 그림을 넣었다(아래 "받은 그림").

### 받은 그림 — 2026-12-09 (31장)

사용자가 만들어 `Maumlink1/sel12-handoff/maumlink2-source/src/image/`에 둔 PNG를 `content-source/art/raw/`로 복사하고 `scripts/build-art.ts`로 변환했다. 세 번에 나눠 넣었다(먼저 14장, 이어서 `thumb-E04`와 얼굴 1장, 마지막으로 나머지 15장). 처음에 필요했던 30장과 얼굴 1장이 모두 들어왔다. 원본 폴더는 Git에 올라가지 않으므로 원본은 사용자 폴더에 있다.

| 종류 | 1·2차에 받은 그림 | 3차에 받은 그림 |
| --- | --- | --- |
| 상황 장면 (7) | `scene-A04`, `scene-B03`, `scene-E04` | `scene-A03`, `scene-C03`, `scene-D02`, `scene-E02` |
| 미션 카드 (11) | `card-E04-wash`, `card-E04-table`, `card-E04-blocks`, `card-E04-tv` | `card-B03-dodgeball`, `card-B03-jumprope`, `card-E02-notebook`, `card-E02-pencilcase`, `card-E02-car`, `card-E02-ball`, `card-E02-snack` |
| 목록 그림 (12) | `thumb-A03`, `thumb-A04`, `thumb-B02`, `thumb-B03`, `thumb-D03`, `thumb-E02`, `thumb-E03`, `thumb-E04` | `thumb-A02`, `thumb-C02`, `thumb-C03`, `thumb-D02` |
| 감정 얼굴 (1, 선택) | `face-dislike` | — |

**2026-12-09 변경:** 설계서 이야기와 상황이 겹치는 5편(A02·B02·C02·D03·E03)을 앱에서 뺐다(`docs/DECISIONS.md` 2026-12-09). 그래서 위 표의 `thumb-A02`, `thumb-B02`, `thumb-C02`와 앞서 받은 `thumb-D03`, `thumb-E03`은 앱에 쓰지 않으며 변환 파일도 지웠다(원본 PNG는 사용자 폴더에 있음). 선택 그림 `scene-B02`도 더는 필요 없다. 지금 앱이 쓰는 새 그림은 장면 7장(A03·A04·B03·C03·D02·E02·E04), 목록 그림 7장(같은 7편), 미션 카드 11장, 얼굴 1장이다.

**"싫어요." 얼굴.** 사용자가 준 `face-C03-no.png`를 `face-dislike.png`로 이름을 바꿔 넣었다. 얼굴 그림은 감정 ID로 찾기 때문에(`face-<감정 ID>`) 새 감정 ID `dislike`를 정하고 C03 "싫어요." 보기에 붙였다. 얼굴을 다시 그릴 때는 `face-dislike.png`로 넣는다. 얼굴 그림은 대신 보여 줄 기호가 없으므로, 이야기에 쓰인 감정 ID마다 그림 파일이 있는지 단위 테스트가 확인한다.

검토(개발자, 2026-12-09): 원본 16장과 앱 화면(390px·820px 스크린샷)을 눈으로 확인했다. 장면 3장은 이야기의 그림 설명(`situation.alt`)과 맞아 설명을 고치지 않았다. 글자·말풍선·정오답 표시가 없고, 우는 얼굴이나 못된 표정이 없다. 카드 4장은 맞는 카드와 아닌 카드가 같은 화풍이라 그림만으로 정답이 드러나지 않는다. 장면 그림체는 기존 장면보다 선이 부드럽고 색이 연하다. 목록 그림 `thumb-A03`(우유컵)은 흰색과 연한 색이 많아 작은 칸에서 흐리게 보인다. `face-dislike`는 머리만 있는 그림이라 어깨와 노란 후드티까지 보이는 기존 얼굴 17장과 모양이 다르다. 교육자 검토는 받지 않았다.

검토(개발자, 2026-12-09, 3차 15장): 원본과 앱 화면(390px 스크린샷: 장면 4장, B03·E02 미션, 목록 A·C·D·E)을 눈으로 확인했다. 깨진 그림은 없다. A03·C03·D02 장면은 그림 설명(`situation.alt`)과 맞아 고치지 않았다. **E02 장면에는 준비물 그림 목록이 없다.** 아이가 노란 공책을 가방에 넣고 있고 옆에 주황 폴더와 필통이 있다. 그림 설명은 그림에 맞게 "아이가 책상에서 노란 공책을 하늘색 가방에 넣고 있어요. 옆에 필통이 있어요."로 바꿨다(`E02.json`, 버전은 그대로 — 아직 초안). 이야기 문장은 "그림 준비물 목록을 보고"로 그대로라서, 문장과 그림이 완전히 맞으려면 목록이 보이는 장면을 다시 그려 `scene-E02.png`로 넣는다. B03 피구공(빨강·흰 줄)과 E02 공(노랑·파랑 조각)은 서로 구분된다. 미션 카드 7장은 같은 화풍이라 그림만으로 정답이 드러나지 않는다. `thumb-C02`(민트 필통·연필·하트)는 E02 필통 카드와 색이 같지만 다른 이야기 화면이라 헷갈릴 일은 적다. 교육자 검토는 받지 않았다.
