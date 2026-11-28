# Tombstone card: done

Add-on 2 of 3 (Costume Contest). Each cancel gets a grave picture (600x340 PNG) with an epitaph and the yearly saving.

## Files
- `src/kit/epitaph.ts` (+ `epitaph.test.ts`): pure `epitaph(sub, assessment, rotLevel, seed)` -> `{title, line, saved}`. Also `money`, `yearlySaving`.
- `src/ui/tombstone-card.ts` (+ `tombstone-card.test.ts`): `buildTombstone` (pure model), `drawTombstone` (canvas art), `openTombstoneDialog` (preview, Download, Share).
- `src/ui/dashboard.ts`: "See its tombstone" button on a card and a List row once the status is Verified or Waiting to verify; `dashboard.openTombstone(id)`; remembers the day the Reaper finished.
- `src/ui/app.html`: demo only, opens the dialog once, 3.5 s after a `cancel_ok` (never over another dialog).
- Imports `rotLevel`, `rotLabel`, `mixHex` from `src/animation/rot.ts`; that file is not edited.

## Epitaph rules
- Seed is `sub.id`; FNV-1a hash picks from the lines allowed for that rot level and charge count. Same input, same words.
- Every line is at most 9 words (tested for all levels, counts 0-120, both cycles, 40 seeds).
- Uses only: charge count (needs 2 or more), billing cycle, rot label. Never claims usage (no "watched", "opened"); tested.
- Saved line: assessment level `verified` -> "Saved $X a year". Anything else -> "Will save about $X a year". X is `assessment.projected12m`, else 12 x monthly price. Currency from the assessment.
- Card holds only: merchant, saving, cancel date, rot word. No email, card digits or message text (tested: no "@").

Lines (`{n}` charges, `{cycle}` monthly/yearly, `{label}` rot word):
1. Charged {n} times. Missed by no one. (Long dead, Forgotten)
2. Billed {n} times. Buried in one.
3. It billed {cycle}. Now it rests.
4. Billed {cycle}. Buried for good.
5. Rot level: {label}. Rest in peace.
6. Forgotten, yet charged {n} times. (Forgotten, Long dead)
7. Long dead. Still billing. Not anymore. (Long dead)
8. Gone, but not forgotten. Well, forgotten. (Fading and up)
9. Fading away, then cut down. (Fading)
10. Cut down while still fresh. (Fresh)
11. Taken by one tap. It had it coming.
12. Paid {n} times. Paid no more.

"Watched once in March." is not used: the app has no usage data.

## Card and dialog
- Offscreen 600x340 canvas, pixel grid of 4 px, no smoothing. Night sky, stars, crescent moon, arched stone with a cross, grass, a small spirit. Palette colours only (shades via `mixHex`).
- Font: the page's `--display` if set, else system-ui. Long names shrink to fit.
- Dialog: `role=dialog`, `aria-modal`, labelled; image alt text is the epitaph in words; focus starts on Download; Tab and Shift+Tab loop inside; Escape, Close or backdrop closes and focus returns; Share only when `navigator.canShare({files})` is true; focus ring 2 px `--coin`. Result is announced in `#ariaLive`. No animation, so reduced motion needs no change.

## Checks run
- `npm test`: 400/400 (new: 13 epitaph, 6 tombstone). `npx tsc --noEmit --skipLibCheck`: clean. `npx vite build`: OK.
- Headless Chrome (playwright-core, `channel: 'chrome'`, dist served at `http://127.0.0.1:<port>/grim-renewal/app.html?demo`), script `/tmp/tomb-check.mjs`:
  - MealCrate card has the button; dialog opens; focus lands inside.
  - Download saved a 600x340 PNG named `tombstone-mealcrate.png`.
  - Tab x6 and Shift+Tab x3 stay inside; Escape closes; focus returns to the button.
  - Reaper on StreamFlix: dialog auto-opened after the kill ("Will save about $275.88 a year", Long dead).
  - Page errors: none. One console error, `ERR_CONNECTION_REFUSED`, is the local bridge (127.0.0.1:8787) that is not running.
- Screenshots: `/tmp/tomb-dialog.png`, `/tmp/tomb-card.png` (both looked at), `/tmp/tomb-auto.png`.

## Not done / not checked
- Real Share sheet (Chrome shows the button; not clicked). Mobile width not screenshotted. Palette hook not run by the editor, only by hand on the script (no output).
- "I cancelled it" in the Cancel kit shows the button through the same status path; checked by the demo MealCrate claim, not by clicking the kit.
- The lower half of the stone is empty. Git not run; the lead commits.
