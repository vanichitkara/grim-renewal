# Rot meter: done

Zombies and doors show how forgotten a subscription is, in four levels.

## Levels (`src/animation/rot.ts`)

`rotLevel(sub, now?)` uses `forgottenScore` (0..1). A missing or non-finite score is level 0.

| Level | Word | Score at or above |
|---|---|---|
| 0 | Fresh | 0 |
| 1 | Fading | 0.35 |
| 2 | Forgotten | 0.60 |
| 3 | Long dead | 0.85 |

Tie-break (months since `lastChargeDate`), only within 0.05 of a threshold: just below one and 6+ months old moves up a level. Just above one and under 1 month old moves down a level. A bad date changes nothing. Exported: `ROT_THRESHOLDS`, `ROT_LABELS`, `ROT_TIE_*`, `rotLabel`, `monthsSince`, `mixHex`.

## What each level looks like (all drawn by script, no image files)

| Level | Zombie | Door |
|---|---|---|
| 0 | Pale, near-human skin | Clean |
| 1 | Plain zombie green | Dust specks on the lintel, drift on the floor |
| 2 | Darker skin, torn hem, stitched patches | + cobweb in the top-left corner |
| 3 | Grey-green skin, ribs showing, bare cheekbone, lower arm gone (bone stump), 3 flies circling the head | + two crossed boards, deeper web, extra webs in the other corners |

- Boards are drawn only while the door is shut. The first frame with `door.open > 0.02` starts a 0.45 s fall (`ease.in`, drop 40 px and fade). They never come back. Dust and webs stay until a tombstone appears.
- Flies are 1 px dots and are not drawn under `prefers-reduced-motion`.
- All colours are the nine palette colours or mixes of them.
- The level is set in `makeSlot` as `slot.rot`.

## Accessibility

- Each slot tag shows the level word, coloured, with `aria-label` "StreamFlix Premium, Long dead".
- Status announcements (`setStatus`) now read "StreamFlix Premium, Long dead: Knock, knock…". The canvas `aria-label` is set from the same text, so it stays accurate.

## Files

- New: `src/animation/rot.ts`, `src/animation/rot.test.ts`
- Edited: `src/animation/zombie.ts` (level skin tints, baked overlays, flies), `src/animation/door.ts` (`rot` on `DoorSlotState`, `drawRot`, boards), `src/animation/hallway.ts` (import, `rot` in `makeSlot`, tag word, `name()` in the status announcement)
- Not touched: `layout.ts`, `src/ui/**`, `src/kit/**`, `src/savings/**`, graveyard, revenant, `demo-data.ts`.

## Checks

- `npm test`: 381/381 (rot.test.ts covers the edges, clamping, missing score, tie-break, labels).
- `npx tsc --noEmit --skipLibCheck`: clean. `npx vite build`: OK.
- Headless Chrome (`playwright-core`, `127.0.0.1`, dist under `/grim-renewal/`): 0 page errors in 5 runs.
- Screenshots: `/tmp/rot-demo.png`, `/tmp/rot-many.png`, `/tmp/rot-many-canvas.png`, `/tmp/rot-reduced.png` (reduced motion), and `/tmp/rot-open-0..5.png`, `/tmp/rot-openred-0..5.png` (a cancel in progress: boards fall, the level 3 zombie shows ribs).
- The "Failed to load resource: ERR_CONNECTION_REFUSED" console line is the local bridge not running. It is not from this change.

## Demo data (for the lead; `demo-data.ts` is not mine)

- `?demo` gives levels 1, 2, 3, 3 (Fading, Forgotten, Long dead, Long dead). There is no level 0 there.
- `?demo&many` adds Fresh (VaultPass, 0.3), so all four show.
- To show all four with plain `?demo`, one of the four scores would need to be below 0.35 (for example CloudBox 0.45 to 0.25).

## Not done or not checked

- Flies were not seen in a screenshot. The reduced-motion check is by code (the draw is skipped) and no page errors.
- Levels 1 and 2 zombies were not looked at up close. Only level 3 was seen open.
- Palette guard hook was not run by hand. New lines use only palette hex values.
- Sprite overlays assume the 24x40 zombie frame in `make-sprites.ts`.
- The rot word in the tag uses inline style for its colour and spacing, since CSS in `src/ui` is not mine.
