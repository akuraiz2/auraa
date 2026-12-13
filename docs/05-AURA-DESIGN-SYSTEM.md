# Aura design system (v5.40)

Two styles exist: **Classic** (rounded, soft) and **HUD** (game-menu look). Settings and Shop share one layout with two skins: the HUD rules are the base, the Classic skin overrides them under `html:not([data-hud])` in `#aura530-css` (rounded 12-22px, sentence case, filled accent buttons, pill filters). Keep both skins in mind for any new Settings/Shop part. Glass and Neo were removed. Light and dark mode both apply to each style.

## Shared tokens (CSS variables on `:root` / `html`)
- `--accent`, `--on-accent`: palette accent. It can be overridden by a custom accent (`aura.accent`) or by background match (`AuraBgMatch` sets `--accent`, `--on-accent`, `--amb-1`, `--amb-2`). Custom accent wins.
- `--panel-a` (panel opacity 0.6-1, default 0.88), `--pg-user` (background blur 0-24 px), `--pg-dim` (background dim).
- `--surface`, `--error`, text and line colours come from the theme and palette.
- Fonts: Inter (UI), Outfit (titles, numbers, uppercase labels), Kantumruy Pro (Khmer).

## Rarity colours (shop cards, spin, reveal)
| Tier | Class | Colour |
|---|---|---|
| Common | `t-com` | grey `hsl(220 10% 55%)` |
| Uncommon | `t-unc` | teal `hsl(172 55% 42%)` |
| Rare | `t-rar` | blue `hsl(205 80% 58%)` |
| Epic | `t-epi` | purple `hsl(270 68% 64%)` |
| Legendary | `t-leg` | gold `hsl(38 92% 55%)` |
| Mythic | `t-myt` | teal/violet/gold gradient `#2dd4bf #8b5cf6 #f5b942` |

## Motion (AuraFX, v5.20)
- One-shot effects only: rarity reveal (Epic and up), burst (Rare/Uncommon, achievements, daily goal), "+X" float, balance count-up (750 ms), card slide-in on Shop tab/filter change, sheen on Legendary/Mythic hover, button press scale 0.97.
- Durations: entrances 0.35-0.7 s, reveal auto-close 4.5 s (6.5 s Legendary/Mythic).
- Levels: `AuraFX.level()` 2 = full, 1 = Office PC (a third of the particles, static rays), 0 = Minimal or reduced motion (no animation).
- Use `AuraFX.reveal({tier, label, name, sub, icon})`, `AuraFX.burst(el, n, kind)`, `AuraFX.plus(el, text)` for new reward moments instead of writing new effects.

## Spin (v5.40)
- Wheel A "Neon ring" (`.wn`): flat dark disc, segments outlined in the tier colour with a glowing edge arc, 72 ticks + orbit rings (static), hex hub, chevron pointer that ticks while spinning, win wedge in the tier colour.
- Reel C "Prize reel" (`.wr`): CS-style strip of 150x194 cards, 5.2 s ease-out, centre marker, winner frame.
- Reveal: Decrypt (`.fxd-*`: scan beam, DROP_#### / DECRYPTED, hex orb, glitch name) for Epic/Legendary; Holo card (`.fxh-*`: card flip, rainbow edge, MYTHIC PULL) for Mythic.
- Mythic cursors draw on one canvas only while the mouse moves or an effect plays; off on Minimal, reduced on Office PC.

## Aura moment "Overdrive" (v5.40)
Dark grid, colour band sweeps in (skewed), huge title (solid + white outline with a glitch), count-up, message, 20-segment next-level bar, hex avatar. Effect styles are variants: flame, storm (striped band), gold (sheen), galaxy (star band), petal (soft band); the canvas particles still run behind at 55%.

## Team Feed "Together" (v5.40)
Night-sky card on top (always dark, in both themes): stars light up with the team's tasks, the moon fills from the bottom. Thank-you cards are warm gold; moments have a coloured left edge per kind. Side cards use the feed tokens (`--fd-card`, `--fd-line`). Profiles and the chest are always dark. No rankings anywhere.

## Component habits
- Buttons: `.btn`, `.btn.primary`. Confirm dialogs: `AuraConfirm`. Notices: `toast(text, kind, ms)` and `AuraNotify`.
- Icons: Lucide paths inline, `viewBox="0 0 24 24"`, `stroke="currentColor"`, no fill.
- Cards and lists: solid surfaces, one hover lift, no blur.
- Admin pages: same HUD look, `cc-*` classes for Control Center.

---

# HUD style reference (game settings look)
Reference picture: UI-Inspiration-HUD.jpg (in this project). Use this for Settings, Shop, the Spin page and any new full page.

## Feel
Calm game menu over a soft blurred scene. Thin lines, sharp corners, lots of air, one warm accent. Nothing shouts.

## Rules
- Page titles: Outfit, UPPERCASE, letter-spacing .08em, large (28-34px), with a dotted rule running to the right edge and a thin X close at the end.
- Breadcrumb above each title: SETTINGS // APPEARANCE // LOOK. 11px uppercase, muted, last part in the accent colour. Separator is "//".
- Section labels: 11-12px uppercase, letter-spacing .1em, muted white. No icons needed.
- Sections are split by thin 1px vertical or horizontal lines (about 12% white), not by boxed cards.
- Corners: 0-2px. No pill shapes, no big rounded cards.
- Left menu: plain uppercase rows with a 1px underline. Active row = soft tinted bar + 4px accent bar on the left edge.
- Checkbox: small square, 1px accent border, accent X when on. Radio: thin ring, filled accent dot when on.
- Dropdown / input: rectangle, 1px border (about 35% white), uppercase value, small caret on the right.
- Buttons: rectangles with 1px border, uppercase, letter-spacing .1em. Primary = accent border + accent text + very faint accent fill. Secondary = white border at 40%, muted text.
- Footer hint row (bottom left): small circled key letters + label, for example (Esc) Back.
- Edge ticks: short thin lines down the left and right edge of the page (decoration only, optional, CSS only).
- Header status: time and session length in thin, small uppercase text with a 1px divider between them.

## Colours (dark first)
- Accent: warm amber (about #E0A23A). Used only for the active state, the checked state, the primary button and the breadcrumb's last part.
- Text: #E8EAED. Muted text: about 55% white. Lines: about 12% white. Input borders: about 35% white.
- Panel fill: none or a very light dark tint over the background (no glass blur on lists or cards).
- Light mode: same layout, dark text, lines at 12% black, accent a little darker (#B87A14).

## Performance
Pure CSS borders and text. No backdrop-filter on panels, no JS animation. The only blur is the single page background.

## Where it is used now
Settings (full-screen, all users), Shop page, Daily spin, Achievements, Control Center. Turned on everywhere by the HUD style (`html[data-hud]`).
