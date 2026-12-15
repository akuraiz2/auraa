# Aura VFX audit

Date: 15 Dec 2026  
Branch: `vfx-pass`  
Scope: visual and motion only. Daily Spin motion in `src/js/aura/04-daily-spin.js` is locked and was not changed.

## Progress log (Claude in chat, 15 Dec)
- Fixed: the screenshot runner works in the cloud harness (`node tests/audit/visual-audit.cjs full|reduced|off`): 13 screens per mode, no errors. On Reaksa's PC it timed out waiting for `#chat-fab`: likely a stale `dist/` or a Windows-only harness issue; run `npm run build` first.
- Batch 1 done (v5.68): items 1, 3, 4 (partly), 5, 2 (toast tint). Motion kit tokens in `aurafx.css` (`--mk-tap/ui/panel`, `--mk-ease/spring`), helpers in `AuraFX` (`logged`, `bought`, particle cap 30). Bug fixed: the old "logged" check never showed.
- Next: batch 2 = items 6-10 (reveals for Epic+, achievements claim, page/tab switch, settings drawer, feed posts/reactions).

## Status

- **Done:** Read `CLAUDE.md`, project rules, data model, code map, design system, changelog, and `docs/art-ref/README.md`.
- **Done:** Opened all seven visual references in `docs/art-ref/`.
- **Done:** Reviewed the motion, state, Shop, Settings, feed, chat, game, and notification code paths.
- **Done:** Created branch `vfx-pass`.
- **Done:** Existing fake-Firebase smoke regression `p1t.cjs` passed with no errors.
- **Skipped:** New full-page screenshot walkthrough. The temporary audit runner timed out in the harness readiness wait for `#chat-fab:not([hidden])` in both headed and headless modes. No new screenshots were produced by that runner.
- **Untested:** Real Firebase, real sign-in, phones, slow office PCs, and the requested headed end-to-end video.
- **No source changes made in this audit phase.**

## Reference target

The references set a clear target: dark navy surfaces, restrained neon/rarity edges, readable state changes, and reward moments that resolve visibly. Motion should use transform and opacity only, stay short, and become calmer in Office PC and Minimal modes. The visual language must work in both Classic and HUD skins and in Light and Dark themes.

## Page and panel audit

| Area | Current evidence / issue | Priority |
|---|---|---:|
| Capture / queue | Core task interaction has many state changes but no consistent shared enter, success, or removal language. Task cards and controls use several older transitions. | P1 |
| Log / Dashboard | Dashboard charts and history are information-dense; updates do not share a clear result cue with task logging. Some transitions use broad `all` properties. | P1 |
| Team Feed | Feed cards, replies, reactions, thanks, and moments have separate visual treatments. New content lacks one consistent arrival cue and reaction pop. | P1 |
| Chat | Messages and media use their own layout/motion rules. New message, reaction, upload, and viewer states do not share a motion kit. | P1 |
| Shop shell | Shop is a major game surface but its tabs, filters, cards, selection, purchase, and owned states are not governed by one shared timing system. | P0 |
| Shop cards | Existing hover lift and rarity styling are useful, but rarity glow, selected state, loading, success, and owned state do not form one clear sequence. | P0 |
| Buy flow | Purchase is a high-value moment. It needs button loading, confirmed success, reward arrival, and balance feedback as one sequence. Do not alter transaction logic. | P0 |
| Equip / preview | Preview and equip state changes are functional but lack a consistent handoff from selected item to equipped look. | P1 |
| Loadouts | Loadout selection and save state need stronger selected/saved feedback without moving layout. | P2 |
| Daily Spin / reveals | Locked. Existing spin motion must not be edited. Reveal and result feedback may be audited separately, but the spin planner and tween remain frozen. | P0 locked |
| Achievements | Unlock and claim are reward moments, but the visual hierarchy should match the reveal language and show a clear claimed result. | P1 |
| Reason Match | Game start, correct, wrong, round end, and score are separate states with no shared countdown/result kit. | P1 |
| Type Sprint | Start, twist, correct/wrong, and score states need consistent feedback and calmer low-end behavior. | P1 |
| Daily Word | Guess feedback, win/loss, streak, and share result need one state language. | P1 |
| Notifications / toasts | Toasts exist, but the visual reference calls for four clear states, a progress bar, and predictable enter/exit. | P0 |
| Settings | Settings is a full-screen HUD surface, but drawer/page changes and controls use mixed transitions and no shared panel enter/exit behavior. | P1 |
| Control Center | Admin tabs and panels have many dense controls. State changes need feedback while preserving the existing admin-only behavior. | P2 |
| Login / tour | Login and tour are separate onboarding surfaces; they need calmer entrance/exit and clearer loading/error states. | P2 |
| Empty states | Empty-state treatments are inconsistent; the reference calls for a soft floating icon, disabled/empty clarity, and no endless loop outside Full mode. | P1 |
| Background / ambient effects | Existing decorative animations include continuous loops and broad CSS transitions. Full-mode aurora drift can be added only if paused when hidden and absent in calmer modes. | P2 |

## Cross-cutting findings

1. `transition: all` appears in base and app CSS. It can animate layout, colour, and other properties unintentionally, contrary to the transform/opacity rule.
2. Existing loading and decorative animations include infinite loops. They need explicit graphics-mode and visibility gating.
3. Button states are not centralized. Idle, hover, pressed, disabled, and loading behavior is spread across CSS, inline styles, and feature modules.
4. Panel/modal/drawer entry and exit are inconsistent; some use opacity only, some use broad transitions, and some change visibility without a shared motion contract.
5. Shop card motion and reward motion are separate systems even though Shop is the app’s strongest game-like surface.
6. Toasts do not consistently expose the reference’s progress and state hierarchy.
7. Reward count-up and glow behavior is not consistently reused for all Aura gains.
8. Rarity chips are not yet a single reusable visual component across Shop, Spin, reveals, feed moments, and game results.
9. List insertion/removal has no shared stagger limit, increasing the risk of too many simultaneous effects.
10. Error feedback is inconsistent; a shared short shake would improve form and game error states.
11. Reduced and Minimal modes exist, but new effects need one explicit gate rather than feature-by-feature guesses.
12. Office PC needs a defined no-particle/no-blur contract for any new VFX.
13. Hidden-tab behavior must be explicit for any ambient or particle effect; no background loops should continue while hidden.
14. Layout reads during animation are a risk in measured reveal/highlight code; new helpers must measure before animation starts.
15. The current app has enough legacy CSS that generic class names can clash; any kit needs a unique prefix and one bounded stylesheet block.
16. Classic and HUD skins need the same motion semantics but different visual surfaces; effects must not force one skin’s geometry onto the other.
17. Light and Dark themes need contrast checks for rarity glow, toasts, disabled controls, and success/error states.
18. The current fake harness readiness selector is brittle for a broad visual walkthrough; the audit runner needs a stable app-ready condition before the next phase.
19. Screenshots at 1366 and 1920 are required by the project rules; the new visual test must include both widths.
20. The user-facing app must remain beginner-friendly: short labels, no animation that delays action, and no feedback that depends on hover alone.

## Ranked top 20 moments to improve

1. Shop purchase confirmation: loading → success → owned → balance feedback.
2. Toast enter/hold/progress/exit states.
3. Task logged: check pop, counter tick, and small bounded sparkle.
4. Aura gained: count-up, glow, and optional capped coin burst.
5. Shop card hover, selected, rarity, and owned states.
6. Reveal sequence for Epic, Legendary, and Mythic without touching Daily Spin motion.
7. Achievement unlock and claim result.
8. Page/tab switch without layout jump.
9. Settings drawer/page enter and exit.
10. Team Feed new post, thanks, and reaction feedback.
11. Chat new message and reaction feedback.
12. Empty queue, empty feed, and empty owned-item states.
13. Game round countdown and start cue.
14. Correct/wrong answer feedback across all mini games.
15. Mini-game end screen score count-up.
16. Shop equip and preview handoff.
17. Loadout selected/saved feedback.
18. Form validation error shake and inline error state.
19. Loading skeleton/shimmer with explicit stop conditions.
20. Full-mode ambient background drift, paused when hidden and absent in calmer modes.

## Proposed audit follow-up

Before implementing the kit, fix the visual test runner’s readiness condition to wait for the signed-in app shell rather than `#chat-fab:not([hidden])`, then capture:

- Capture, Dashboard, Team Feed, Chat, Shop categories, Settings panels, Control Center, login/tour, notifications, and game states.
- 1366×768 and 1920-wide screenshots.
- Full, Office PC/reduced, and Minimal modes.
- Light and Dark themes.
- A headed walk-through video only after the screenshot baseline is stable.

The next implementation phase should add the shared motion kit in one bounded module and CSS block, then apply it in batches of five moments. Keep `wBezier`, `wMotionPlan`, and `wTween` unchanged.
