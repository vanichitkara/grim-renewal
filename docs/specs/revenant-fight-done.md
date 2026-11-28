# Revenant fight: done

Add-on 3 for the Costume Contest. A returned charge bursts from its grave and opens the dispute letter.

## What it does
- On the `revenant` event only: tombstone cracks (red crack, jitter), sinks; door opens; zombie rises with red eyes (--blood) and a --spirit glow; roar; one shake (5 px); 22 dirt particles; bubble "You cancelled me? I'm back." Plan total 2480 ms at speed 1 (`src/animation/revenant-fx.ts`).
- Then a "Fight back" button sits over the slot. It opens the Cancel kit on the Dispute tab (`startTab: 'dispute'`).
- Letter holds merchant, amount, cancel date (claim, else the Reaper's finish day) and new charge date (assessment, else the event's date). Unknown dates stay out; the text never invents one.
- Slot tag reads "Came back: charged again". The revenant stays red-eyed until "I sent it" in the kit. Then it sinks back to its grave and the tag reads "Dispute sent".
- Reduced motion: 0 dirt, 0 shake, no jitter, still glow; everything else works.
- Demo: "Show a cancelled charge coming back" triggers all of it.

## Files
- New: `src/animation/revenant-fx.ts` (+ `.test.ts`), `src/kit/revenant-kit.test.ts`.
- Changed: `hallway.ts` (riseAgain, settleRevenant, setFightHandler, status `revenant`), `zombie.ts` (revenant flag look), `door.ts` (crack, flag fields), `particles.ts` (spawnDirt optional floorY), `cancel-kit.ts` (kitTabs, startTab, cancelledOn, newChargeDate, "I sent it"), `dashboard.ts` (openKit dispute option, dispute-sent label), `app.html` (wiring, Fight back style), `.kiro/steering/animation.md` (Camera Shake: "revenant burst").

## Checks
- `npm test`: 412/412. `npx tsc --noEmit --skipLibCheck`: clean. `npx vite build`: OK.
- Headless Chrome (127.0.0.1:4599, /grim-renewal/), normal and reduced motion: cancel StreamFlix, press revenant button, Fight back opens Dispute tab with filled letter, "I sent it" removes the button and sets the tag. Screenshots /tmp/rev-burst.png, rev-fight.png, rev-dispute.png (+ `-reduced` versions). I viewed the three normal ones.
- Page errors: none. One console "ERR_CONNECTION_REFUSED" (a network fetch, likely the tips API; not from this change, not traced).

## Not checked
- Sound by ear. Reduced-motion screenshots not viewed (script passed). Upper-floor door burst not run. Card button "Send the Reaper" on a revenant still does nothing in the scene while it is red-eyed (the kit button works).
- Git not run; lead commits.
