# Review: costume add-ons, doors row, new logo

Branch `feature/costume-addons` (031fa82, 322e03b, daf34bb, 087a447, 705e419). Read-only review. Screenshots in `/tmp/rc/`.

**Result: 0 BLOCKER, 4 SHOULD, 5 NIT.**

## Checks run
| Check | Result |
|---|---|
| `npm test` | 412/412 pass |
| `npx tsc --noEmit --skipLibCheck` | clean |
| `npx vite build` | OK |
| `npm run extension:check` | all checks passed (1 INFO, as before) |
| Palette on every changed src file (added lines of whole branch, `check()` from `palette-guard.mjs`) | 0 problems |
| Headless Chrome, `dist/` on 127.0.0.1:4731 under `/grim-renewal/` | see below |

Browser run (`?demo` and `?demo&many`, 1280 and 390 wide, plus reduced motion):
- **Four doors in one row** at 1280 and 390 in `?demo` (`/tmp/rc/_demo-1280-no-preference-0.png`). `?demo&many` shows 4 + 4 on page 1 of 2 (`_demo_many-390-no-preference-0.png`). Page width never overflows (scrollWidth = viewport).
- **Rot levels readable** at 1280: tags "Long dead / Fading / Forgotten / Long dead", boards and cobwebs visible. At 390 the tags are tiny but legible.
- **Send the Reaper on StreamFlix**: approval dialog -> states `opening > cancelling > reaping > idle`, boards fall, tombstone dialog opens by itself. Same at 390 and with reduced motion.
- **Download**: `tombstone-streamflix-premium.png`, 26,881 bytes.
- **Revenant**: "Show a cancelled charge coming back" -> door opens, zombie rises, bubble, one "Fight back" button. Fight back (Enter) opens the kit on the **Dispute** tab with a filled letter. "I sent it" removes the button; live region says "dispute sent. Back in the grave."
- **Keyboard only**: focus starts on Download, Tab cycles Share > Close > Download (trapped), Escape closes. Fight back and "I sent it" worked with Enter.
- **Reduced motion**: no flies (`zombie.ts:132`), dirt 0 and shake 0 (`revenant-fx.ts:36`), still glow (`zombie.ts:146`).
- **Console**: no page errors. Only `127.0.0.1:8787/health` refused (bridge noise).

## BLOCKER
None.

## SHOULD
1. **Dates are UTC, so they are off by one near midnight.** `src/ui/dashboard.ts:263` sets the finish day with `now().toISOString().slice(0,10)`. In my run (local day Nov 29, IST) the tombstone read "Cancelled 28 Nov 2026" and the dispute letter said 2026-11-28, while the page said "Sun, Nov 29 / Today" and the kit's date box said 29/11/2026. Fix: build the day from local year/month/day. Same pattern is used for the card fallback in `tombstone-card.ts` (`dayText(now.toISOString())`).
2. **Demo letter is confusing on camera.** Charge date and cancel date are the same day ("charge of $22.99 ... on 2026-11-28. I cancelled this subscription on 2026-11-28"). A reader asks how it can be a charge after cancelling. In the demo, make the new charge one day or one cycle later than the cancel date. Item 1 makes this look worse (dates also disagree with "Today").
3. **Letter states things the user did not say.** `cancel-kit.ts` dispute text includes "I asked the merchant to stop charging me and they did not." The app does not know that. The tab text does say "Ask the company to refund it first", so a short note above the box ("Edit this line if you have not asked yet") or a bracketed line would keep it honest.
4. **Revenant bubble is cut off at 390 px.** "You cancelled me? I'm back." is clipped on the left edge (`/tmp/rc/rev-390-reduce-1800.png`). Clamp the bubble x to the canvas.

## NIT
1. After the tombstone auto-opens, closing it leaves focus on `<body>` (the Approve button that opened the flow was removed). Move focus to the card's "See its tombstone" button.
2. The tombstone shows "Will save about $275.88 a year" while the card says "Waiting to verify". Wording is honest (it says "Saved ... a year" only when the assessment is `verified`, `epitaph.ts`). No usage claims in any epitaph line. Good. The title "Taken by one tap. It had it coming." is fine.
3. Favicon at 16 px: the tombstone and gold `$` read, the scythe blurs (`/tmp/rc/fav.png`). At 32 px it is clear. Acceptable.
4. `scripts/hooks/palette-guard.mjs` only checks lines changed against HEAD, so after a commit it reports "0 new lines checked". I ran its `check()` over the whole branch diff instead (clean). Worth a one-line note in the hook docs.
5. The "Send the Reaper" card button on a red-eyed revenant still does nothing in the scene (builder's own note). Upper-floor revenant burst was not run by builder or by me.

## Honesty check
- Tombstone: yearly saving uses the assessment's 12-month projection, else 12 x monthly price (`epitaph.ts` `yearlySaving`). Wording switches between "Saved" (verified) and "Will save about". Pass.
- Epitaphs: charge count, cycle and rot word only. No "watched" or "opened". Pass.
- Card note says it holds only company name, saving, date and rot word. Matches the drawn card.
- Rot tags: "Long dead" is a score label, not a claim about usage. Pass.
- Dispute letter dates: see SHOULD 1 and 2.

## Logo
- G in the wordmark is unmistakable in Metal Mania (`land-nav.png`, `app-head.png`). Font comes from Google Fonts (`index.html:11`, `app.html:11`) like the previous font; offline it falls back to Atkinson, where the G is also clear.
- Mark shows on landing nav, landing footer, app header, app footer, and README line 1. All checked in screenshots except README (read in source).

## Animation rules
- Palette: clean (0 problems over all added lines).
- Easings: new tweens use `ease.out`, `ease.in`, `ease.back` or the default (`hallway.ts:895-940`). No cubic-bezier.
- dt cap and interruptible tweens: new steps go through the same `tw()` and `waitMs()` helpers as the existing sequence. I did not run an interrupt test on the revenant.
- Shake max 5 px (`revenant-fx.ts` `SHAKE`), one hit. Reduced motion sets it to 0.

## Not checked
Sound by ear; real Gmail; upper-floor revenant; page 2 of `?demo&many` end to end; README render on GitHub; interrupting a revenant mid-burst.
