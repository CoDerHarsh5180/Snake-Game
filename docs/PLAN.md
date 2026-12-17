# Snake: Redesign and Design System Plan

Status: Phases 0 (engine) and 1 (design system) done; Phase 2A (solo game components + snake rendering, shown on `/design`) 2B (real solo screens, storage, settings) and Phase 3 (customization) done; Phase 4 (own Node backend + Postgres, section 11) next. A light theme is still open. Solo only for now. This is the source of truth for the architecture,
the design system and the build order. Update it when a decision changes.

## Goals

- Build a **design system** (tokens, themes, components) instead of styling screens one by one.
- Make the game **fully customizable**: rules, difficulty, controls, key bindings, themes,
  snake skins, board backgrounds, fonts, sound.
- Grow over time: online multiplayer on **one shared board**, a global leaderboard,
  profiles, friends.
- Every phase leaves a working app; stop after any phase.

Out of scope:
- Two-board ("race") multiplayer. Dropped because a shared board is more interesting.
- More than one player on the same device (no shared keyboard, no shared phone).
  **One device = one player.** Multiplayer is online only.

## 1. Architecture: four layers

| Layer | Folder (planned) | Does | Must not know about |
|---|---|---|---|
| Engine | `lib/engine/` | Grid rules: movement, collisions, food, scoring, win conditions | React, DOM, pixels, colors |
| Renderer | `components/game/GameCanvas` + `lib/render/` | Draws engine state on a `<canvas>` using skins and the board background | Game rules |
| Design system | `components/ui/`, `styles/` | Tokens, themes, generic UI components | The game |
| Features / screens | `app/**`, `components/features/` | Menu, play, customize, settings, leaderboard, friends | How the board is drawn |

### Engine rules

- **Grid units only.** The board is `cols x rows` cells. No pixels in the engine (today's `CELL = 10`
  and 400x400 board get removed). The renderer works out the cell size from the screen.
- **Driven by `GameConfig`.** Nothing about the rules is hard-coded.
- **Any number of snakes.** `GameState` holds `snakes[]`; each snake has `id` (`p1`, `p2`, ...),
  `body`, `dir`, `score`, `alive`. Skins are mapped to snake ids outside the engine.
- **Deterministic.** Seeded random number generator; same seed + same inputs = same game.
  Needed for the online server, replays and checking scores.
- **Pure step function.** `step(state, inputs) -> state` (or an equivalent class method),
  with no timers inside. The loop (client or server) calls it once per tick.
- **Pluggable input sources.** Keyboard, D-pad and swipe control the one local player;
  in online games the other snakes are driven by inputs arriving from the network.
  All of them produce "player X wants direction D". Turn queue (max 2) and the no-reverse
  rule live in one shared place. A device never controls more than one snake.

### `GameConfig` (everything customizable)

| Option | Values | Notes |
|---|---|---|
| `cols`, `rows` | numbers | Board size |
| `tickMs` | number | Speed |
| `speedUp` | off / per food / over time | Optional speed increase |
| `walls` | solid / wrap | Wrap = come out the other side |
| `obstacles` | none / preset layout | Later |
| `players` | 1-4 | |
| `snakeCollision` | off (ghost) / on / headOnly | Only when players > 1 |
| `headOnRule` | bothDie / longerWins | Head-to-head collisions |
| `foodCount` | number or auto | Auto grows with player count |
| `foodTypes` | normal, bonus, ... | Later |
| `startLength` | number | |
| `winCondition` | timeLimit / targetScore / lastAlive / none (solo) | |
| `spawn` | fair preset positions | Spread around the board |

**Difficulty levels are just named `GameConfig` presets** (Easy, Normal, Hard, Insane),
plus **Custom**, where the player sets each option.

The random **seed** is not part of `GameConfig`: it is passed to `createGame(config, seed)`
per match (from `newSeed()` on the client or server).

## 2. Design tokens

All tokens are CSS variables mapped into Tailwind v4 `@theme`. Components use only
semantic and game tokens, never primitives or raw Tailwind colors like `bg-amber-950`.

1. **Primitives**: raw palette (built from **Radix Colors** 12-step scales, light and dark),
   spacing scale, radii, font families. Themes may also add their own custom colors.
2. **Semantic**: `surface`, `surface-raised`, `text`, `text-muted`, `accent`, `danger`,
   `success`, `border`, `focus-ring`.
3. **Game**: `board-bg`, `board-grid`, `food`, `food-special`, `hud-text`,
   `player-1` ... `player-4`, `ghost-opacity` (snakes when collision is off).

Other tokens:

- **Fonts**: `--font-display` (titles, scores), `--font-body`, `--font-mono` (numbers).
  The user font setting swaps these variables.
- **Motion**: durations, easing; respect reduced motion (OS setting and in-app setting).
- **Layers (z-index)**: board < HUD < overlay < modal < toast.
- **Shadows / glow.**

### Themes, skins, backgrounds

- **Theme** = a `[data-theme="..."]` CSS block that overrides semantic + game tokens. New theme = CSS only.
- **Snake skin** = a data object, not CSS, because each player can have a different one:
  `{ id, name, head, body (colors or pattern), tail, eyes }`. The renderer reads it.
- **Board background** = a data object: `{ id, type: solid | grid | checker | image, colors }`.
- Later: user-made themes and skins, stored per profile.

## 3. Components

### UI primitives (`components/ui/`), no game knowledge
Button (primary / secondary / ghost / danger, sizes), IconButton, Card/Panel, Modal/Dialog,
Overlay, Tabs, SegmentedControl, Toggle, Slider, Input, Select, Badge, Avatar, Tooltip, Toast,
Kbd, Spinner/Skeleton, Stack/Grid layout helpers, ColorSwatch.

### Radix

Decision: **Radix Primitives** (`radix-ui` package) for behavior and accessibility,
**Radix Colors** for the primitive palette. **Not Radix Themes**: its pre-set look and its own
token system would fight our themes and duplicate our tokens.

- Radix is only used **inside** `components/ui/` wrappers. Screens import our components
  (`components/ui/Dialog`), never `radix-ui` directly, so Radix could be swapped later
  (for example for Base UI) without touching screens.
- All styling comes from our tokens + Tailwind; Radix `data-state` / `data-*` attributes are
  used for state styling (open, checked, active).

| Our component | Radix primitive |
|---|---|
| Modal / Settings, PauseMenu, GameOverPanel | Dialog |
| Confirmations ("Leave match?", "Reset settings?") | AlertDialog |
| Settings / Customize sections | Tabs, Accordion |
| SegmentedControl (difficulty, walls, collision rule) | ToggleGroup |
| SkinPicker, BackgroundPicker (cards) | RadioGroup |
| Toggle (sound, haptics, reduced motion) | Switch |
| Slider (speed, volume, D-pad size) | Slider |
| Select (font, theme) | Select |
| Toast (friend request, new high score) | Toast |
| Profile / avatar menu | DropdownMenu, Avatar |
| Tooltip | Tooltip |
| Button `asChild` (button rendered as a link) | Slot |
| Labels, screen-reader-only text | Label, VisuallyHidden |
| Long lists (leaderboard, friends) | ScrollArea |

Built by hand (Radix adds nothing): Button, IconButton, Card/Panel, Badge, Kbd, Stack/Grid,
Spinner/Skeleton, ColorSwatch, and everything drawn on the canvas.

### Game components (`components/game/`)
GameCanvas, HUD (ScoreDisplay, HighScore, Timer, per-player scoreboard), Countdown (3-2-1),
PauseMenu, GameOverPanel (score, best, retry, share), ControlsHint, TouchControls (D-pad),
SwipeLayer, SnakePreview, SkinPicker, BackgroundPicker, DifficultyPicker, RulesForm
(every `GameConfig` option), KeyBindingEditor, PlayerSlot (with ready state).

### Multiplayer components
Lobby, RoomCode, PingIndicator, MatchSettings (collision, head-on rule, win condition, food),
EventFeed ("P2 ate P1"), MatchResults.

### Feature components (later)
LeaderboardTable/Row, ProfileCard, FriendList, FriendRequestItem, NotificationBell, ModeCard.

### Layout
AppShell, NavBar, PageHeader, ScreenCenter.

### Style guide
A `/design` route that shows every component in every theme. Used instead of Storybook.

## 4. Controls

### Keyboard
- Arrows and WASD both steer the player by default.
- **All key bindings can be remapped** (KeyBindingEditor), saved in settings.
- **Pause**: Space, Esc and P during a game. Space also starts / restarts on menu and game-over screens.
- `preventDefault` on game keys so Space and arrows don't scroll the page.
- **Auto-pause** when the window loses focus or the tab is hidden.
- **3-2-1 countdown** after resume.
- **No pause in online games.**

### Focus rule (game keys vs UI keys)
Radix components use arrows and Space themselves (Tabs, RadioGroup, Slider, Select, buttons),
and the game listens to the same keys on the window. To stop double actions
(e.g. Space pausing twice when the Pause button has focus, or arrows moving a slider and the snake):

- The game **ignores key presses while focus is inside an interactive element**
  (button, input, Radix control) **or while any dialog/menu is open**.
- When the game starts or resumes, **focus goes back to the board**.
- In-game buttons (Pause etc.) must not keep focus in a way that steals game keys.

### Touch (phones)
- **Default: arrow D-pad**; **swipe** is a setting. Later option: turn-left / turn-right buttons.
- D-pad fires on `pointerdown`, not `click` (no delay).
- Targets at least 56px, placed **below the board**, never covering it.
- Thumb can slide between arrows without lifting.
- Settings: left- / right-handed layout, D-pad size, haptics (`navigator.vibrate`, Android only).

## 5. Multiplayer (one shared board only)

Online only, one player per device.

- **Online multiplayer.**
   - The server is the authority: it runs the same engine; clients send inputs only and draw
     the state the server sends.
   - Needs a real-time server that keeps WebSockets open (Node `ws`, PartyKit, Colyseus, ...).
     Serverless functions can't do this. Decide when this phase starts.
   - Accept about one tick of input delay; smooth the drawing between ticks.
   - All the match rules from `GameConfig` apply (collision, head-on rule, food count,
     win condition, death rule, fair spawns).

## 6. Data and accounts

- Define interfaces now: `SettingsStore`, `ScoreRepository`, `ProfileRepository`.
- First implementation: `localStorage`. Later: an API implementation, with no UI changes.
- Everyone starts as a **guest** who plays locally (no account needed). Signing up (email + username + password)
  unlocks the global leaderboard, friends and rooms. Details and decisions: section 11.
- Settings saved: theme, font, skin, background, difficulty / custom rules, key bindings,
  touch control type and layout, sound, reduced motion.

## 7. Routes (planned)

| Route | Screen |
|---|---|
| `/` | Main menu |
| `/play` | Choose a mode |
| `/play/solo` | Single player |
| `/play/online` | Lobby / online match (later) |
| `/customize` | Skins, backgrounds, fonts, themes |
| `/settings` | Controls, key bindings, sound, difficulty / rules |
| `/leaderboard` | Leaderboard (local first, global later) |
| `/signup`, `/login`, `/forgot-password` | Accounts (Phase 4) |
| `/profile/[username]`, `/friends` | Phase 4 |
| `/play/online` | Create or join a room by code (Phase 5) |
| `/design` | Style guide |

Check `node_modules/next/dist/docs/` before writing routes (see AGENTS.md).

## 8. Phases

| Phase | Work | Visible change |
|---|---|---|
| 0 ✅ | Engine: grid units, `GameConfig`, `snakes[]`, seeded RNG, step function, input sources | None |
| 1 ✅ | Design system, in 4 sub-phases (below) | Style guide only |
| 2 | Game components + menu, play, pause, game over, settings; keyboard pause rules; D-pad | Full single-player redesign |
| 3 ✅ | Difficulty presets + Custom rules, skins, backgrounds, fonts, second theme, key remapping, swipe | Customization |
| 4 | Backend (own Node server + Postgres): accounts, global leaderboard, friends, avatars. Steps in section 11 | Yes |
| 5 | Online multiplayer on one shared board: Node game server, rooms with a code, up to 4 players | Yes |

### Phase 1 sub-phases

- **1A Foundations (done):** install `radix-ui`, `@radix-ui/colors`, `motion`, `class-variance-authority`, `clsx`,
  `tailwind-merge`; tokens in `styles/` (primitives, semantic, game, motion, z-index) mapped via `@theme`;
  fonts; first theme; `lib/themes.ts`; `lib/motion.ts` + root `MotionConfig`; ESLint rule limiting `radix-ui`
  to `components/ui/**`; test against raw palette colors.
- **1B Static primitives (done):** `cn()`, Button, IconButton, Card, Badge, Kbd, Stack/Grid, Spinner, Skeleton,
  ColorSwatch, Input, Label, VisuallyHidden; `/design` skeleton with token sections.
- **1C Radix wrappers + animation (done):** Dialog, AlertDialog, Tooltip, DropdownMenu, Select, Toast, Tabs,
  Accordion, SegmentedControl, RadioCards, Toggle, Slider, Avatar, ScrollArea; check portaled content
  against the focus rule in `lib/input/keyboard.ts`.
- **1D Polish and verification (done):** layout components, finish `/design`, reduced-motion and AA contrast checks,
  mobile width, lint/test/build, update this doc.

### Animation (Motion)

- Package `motion` (formerly Framer Motion), imported from `motion/react`.
- Shared presets in `lib/motion.ts`, mirroring the CSS motion tokens.
- One root `MotionConfig`: `reducedMotion="user"`; `"always"` when the in-app setting is on.
- Used only in `components/ui/` and screen transitions. Radix overlays use `AnimatePresence` + `forceMount`.
- Never in the engine or canvas renderer.

## 9. Where the code lives (Phase 0)

- `lib/engine/`: `types.ts`, `config.ts` (defaults + validation), `presets.ts`, `rng.ts`,
  `create.ts`, `step.ts` (tick order documented at the top), `rules/` (movement, collision,
  food, spawn, speed, win, turns). Tests in `lib/engine/__tests__/`.
- `lib/input/`: `directionQueue.ts` (turn queue + no-reverse), `keyboard.ts` (bindings, focus rule).
- `hooks/`: `useGameLoop.ts` (timer), `useSoloGame.ts` (engine + loop + keys + pause rules).
- Run tests with `npm test` (Vitest).

## 9b. Where the code lives (Phase 1A)

- `styles/`: `primitives.css` (Radix Colors dark scales), `fonts.css`, `motion.css`, `layers.css`,
  `themes/arcade.css` (semantic + game tokens, scoped to `:root, [data-theme="arcade"]`).
  `themes/neon-synthwave.css` (second theme: purple night, pink/cyan neon, blurred glows instead of pixel shadows;
  scoped to `[data-theme="neon-synthwave"]`, registered in `lib/themes.ts`, shown via the `/design` switcher).
  `app/globals.css` imports them and maps tokens to Tailwind in `@theme inline`.
- Tailwind names: text colors are `text-fg` / `text-fg-muted`; surfaces `bg-surface` / `bg-surface-raised`;
  shadows `shadow-pixel`, `shadow-glow`; layers `z-board|hud|overlay|modal|toast`; fonts `font-display|body|mono`.
- Runtime CSS variables that Tailwind re-exports use distinct names (`--ff-*`, `--elev-*`) to avoid
  self-referencing variables.
- Radix Colors scopes dark scales to `.dark-theme`, so `<html>` carries it for dark themes
  (`themeClassName()` in `lib/themes.ts`). A light theme later needs the light scale imports too.
- Fonts (`next/font/google`): Press Start 2P (display), Pixelify Sans (body), VT323 (mono).
- `lib/themes.ts` (registry), `lib/motion.ts` (Motion presets), `components/providers/MotionProvider.tsx`.
- Guardrails: ESLint blocks `radix-ui` / `@radix-ui/*` outside `components/ui/**`;
  `lib/__tests__/designRules.test.ts` fails on raw palette classes or hex colors in `components/` and `app/`
  (`app/game/page.tsx` is allow-listed until the Phase 2 rebuild; remove it from `LEGACY` then).

## 9c. Where the code lives (Phase 1B)

- `components/ui/`: `cn.ts` (class merge, knows our token names), Button (Motion `whileTap`; `asChild` uses
  Radix Slot), IconButton (requires `aria-label`), Card, Badge, Kbd, Stack/Grid, Spinner, Skeleton,
  ColorSwatch, Input, Label and VisuallyHidden (Radix). Variants use `class-variance-authority`.
- Added `--success-contrast` and `--warning-contrast` tokens for Badge text.
- `/design` (`app/design/`): `DesignShell` (page-local theme switcher + reduced-motion toggle),
  `TokenSections` (colors, type, radii, shadows, motion demo, layers), `PrimitiveSections`.
  New UI components get a section in `PrimitiveSections` (or a new file next to it).

## 9d. Where the code lives (Phase 1C)

- `components/ui/`: Dialog, AlertDialog, Tooltip, DropdownMenu, Toast (`ToastProvider` is mounted in
  `app/layout.tsx`; call `useToast().toast({ title })`), Select, Tabs, Accordion, SegmentedControl,
  RadioCards, Toggle, Slider, Avatar, ScrollArea, Reveal. Shared: `useControllable.ts`, `surface.ts`.
- **Animation pattern:** Radix unmounts closed content at once, so Dialog, AlertDialog, DropdownMenu and
  Tooltip track `open` themselves and render content with `forceMount` inside `AnimatePresence` (Motion
  exit animations). Toast uses `AnimatePresence` too. Tabs and SegmentedControl use a shared `layoutId`
  indicator; Toggle uses `layout`.
- **Exception:** Select and Accordion animate with CSS keyframes (`styles/animations.css`, utilities
  `animate-pop-in|pop-out|accordion-down|up`). Radix Select has no `forceMount`, and Accordion height comes
  from a Radix CSS variable. Durations still use the motion tokens, so reduced motion applies.
- **Focus rule:** portaled content carries `role="dialog" | "alertdialog" | "menu" | "listbox"`, so
  `isGameInputBlocked` ignores game keys while open. Dialog/menu content stays in the DOM during its short
  exit animation, so the key that closes it (Esc) is not also read as a game key.
- `/design` page: `InteractiveSections.tsx`. `DesignShell` now sets `data-theme` / `data-reduced-motion`
  on `<html>` so portaled overlays follow the preview.
- Known dev quirk: when `app/globals.css` or `styles/*` gains new tokens or utilities, a running
  `next dev` can serve stale CSS; touch `globals.css` or restart the server.

## 9e. Where the code lives (Phase 1D)

- `components/ui/`: AppShell, NavBar (`next/link`, highlights the current path or `activeHref`),
  PageHeader, ScreenCenter. `/design` shows them in `LayoutSections.tsx`.
- **Checked on `/design`:** all 20 text / UI / board color pairs meet WCAG AA (text 4.5:1, UI 3:1);
  every focusable control shows a focus ring; reduced motion (OS or in-app toggle) drops scale/slide
  movement and keeps opacity fades; no horizontal overflow at 375px and no tap target under 28px.
- **Phase 2 to-dos carried over:** wire the in-app reduced-motion setting to `MotionProvider` through
  `SettingsStore`; persist the theme and set it before first paint (no flash); rebuild `app/game/page.tsx`
  with these components and remove it from `LEGACY` in `lib/__tests__/designRules.test.ts`;
  touch targets for the D-pad must be at least 56px (the current `lg` Button is 56px tall).

## 9f. Where the code lives (Phase 2A: game components, solo only)

Scope decision: **solo only for now.** The engine still uses `snakes[]`, but no multiplayer UI is built
until it is asked for. All of this is shown on `/design` (`app/design/GameSections.tsx`).

- `lib/render/`: `skins.ts` (skin and background data), `geometry.ts` (pure maths, tested),
  `environment.ts` (resolves CSS colors for the canvas, reads theme tokens, watches theme changes),
  `draw.ts` (draws one frame), `preview.ts` (hand-made boards for style guides).
- `components/game/`: GameCanvas, HUD, Countdown, ControlsHint, TouchControls (D-pad), PauseMenu,
  GameOverPanel, DifficultyPicker, SnakePreview. `hooks/useCountdown.ts` drives the 3-2-1.

### Snake design

- **Skin = data** (`SnakeSkin`): colors and parts. `head`, `body` (`solid` | `repeat` | `gradient`),
  optional `tail` color, `eyes`, `taper` (how many tail segments shrink). Colors are CSS expressions
  (`var(--player-1)`, `color-mix(...)`), so they follow the theme; `{base}` = the snake's own
  `--player-N` color, so one skin fits every player slot.
- **Theme = shape and movement** (tokens, per theme): `--snake-corner` (0 square to 0.5 round),
  `--snake-gap`, `--snake-connected` (bridges, one solid tube), `--snake-glide` (smooth movement),
  `--snake-glow` (blur px). Arcade: square, gapped, stepping, no glow. Neon: round, connected,
  gliding, glowing.
- **Head:** its own color, drawn last. Two eyes on the front half facing the direction of travel
  (square eyes in sharp themes, round in rounded ones). Dead: crossed-out eyes, faded.
- **Tail:** the last `taper` segments shrink to a point; the tip can have its own color.
- **Movement:** the engine moves one cell per tick. `GameCanvas` keeps the previous state and the
  progress `t` (0-1) into the tick. Glide: every segment slides from its old cell to its new one
  (`snakePlacements`), the head forward and the tail following; growth keeps the tail still;
  wrap-around snaps. Step: segments sit on cells. Reduced motion (OS or in-app) forces step and
  stops the food pulse. The `motion` prop (`auto | step | glide`) overrides the theme.
- **Backgrounds** are data too: `solid | grid | checker`, colors from tokens.
- Canvas details: whole-pixel cell size from the available width (`fitCell`), devicePixelRatio
  scaling, redraw only when something changed (or every frame while running with glide or food pulse).

## 9g. Where the code lives (Phase 2B: real solo screens)

- **Routes** (`app/(site)/`, one layout with AppShell + NavBar; `/design` stays outside it):
  `/` menu, `/play/solo`, `/leaderboard` (local top 10 per difficulty), `/settings`. The old `/game`
  page is gone and `designRules.test.ts` no longer has a LEGACY list.
- **Storage** (`lib/storage/`): interfaces in `types.ts` (`SettingsStore`, `ScoreRepository`,
  `ProfileRepository` as interface only), `localStorage` versions in `local.ts` (validated on load,
  in-memory fallback, other-tab sync), singletons in `index.ts`. Keys `snake:settings:v1`, `snake:scores:v1`.
  Settings today: theme, reducedMotion, difficulty, skin, background, touchControls.
  Hooks in `hooks/useSettings.ts` (`useSettings`, `useBestScore`, `useTopScores`, `useCoarsePointer`),
  built on `useSyncExternalStore`, so server render and hydration use the defaults.
- **Theme without flash:** `lib/themeBoot.ts` is an inline `<head>` script that applies the saved
  theme and reduced motion before first paint. `SettingsSync` keeps `<html>` in step afterwards (it
  waits until hydration is done and skips `/design`). `MotionProvider` reads reduced motion from settings.
- **`useSoloGame`** now has phases `ready | countdown | running | paused | over`, a 3-2-1 countdown on
  start / resume / restart, `steer(dir)` for the D-pad, and an `onGameOver` callback. Auto-pause when the
  tab is hidden or the window loses focus.
- **`components/features/SoloGame.tsx`:** HUD, board, Ready card (difficulty + Start), Pause button,
  PauseMenu, GameOverPanel, D-pad (touch screens, or the setting), controls hint. The difficulty
  setting keys the board, so changing it starts a new game. Scores of 0 are not saved.
- **Focus rule in practice:** the board holder (`tabIndex=-1`) gets focus when a game starts or resumes;
  PauseMenu focuses Resume and GameOverPanel focuses Play again, so Space does the expected thing
  while a dialog is open (game keys are ignored there).

## 9h. Where the code lives (Phase 3: customization, solo)

- **Custom rules:** `lib/engine/custom.ts` (`CustomRules`, `sanitizeCustomRules`, `customToConfig`; every value is clamped,
  start length limited by board size, time in seconds becomes ms). `RulesForm` edits them; difficulty `custom` uses them.
  Custom games keep **no best score** (rules aren't comparable); presets do. `soloOutcome()` (`lib/engine/outcome.ts`) gives
  won / timeUp / lost for the game-over panel. HUD shows Goal (`score/target`) or Time (`m:ss`).
- **Skins and backgrounds:** 6 skins (classic, stripes, fade, candy, ember, mono), 5 backgrounds (grid, checker, dots, rows, plain),
  all data in `lib/render/skins.ts`. `SkinPicker` and `BackgroundPicker` (Radix RadioGroup via `RadioCards`) preview each option with the
  other one applied, in the current theme. An image background is not built (needs assets).
- **Fonts:** setting `font = theme | clean | mono`. `html[data-font]` re-points `--ff-display/body/mono` (`styles/fonts.css`), beating
  the theme blocks. Clean = Inter + JetBrains Mono; Mono = JetBrains Mono. Applied before first paint by the boot script.
- **Key remapping:** `lib/input/bindings.ts` (bindKey moves a key between actions, every action keeps one key, Tab / modifiers / F-keys
  are refused, `sanitizeBindings`, `keyLabel`). `KeyBindingEditor` captures the next key. `useSoloGame` and `ControlsHint` read the bindings.
- **Touch:** `controlScheme = dpad | swipe`. `SwipeLayer` (touch and pen only, 24px threshold, one drag can chain turns, logic in
  `lib/input/swipe.ts`). D-pad size sm / md / lg (56 / 64 / 80px), left- or right-handed layout, vibration on turns and game over.
- **Sound:** `lib/audio/sounds.ts` synthesizes six effects with Web Audio (no files); the context starts on the first play (after a
  gesture). `useFeedback()` gives `sound(id)` and `vibrate(ms)` following the settings (`soundOn`, `volume`, `haptics`).
  Played on countdown ticks, go, eating, turning, game over and win.
- **Settings screen:** tabs Look, Game, Controls, Sound, Data (`components/features/settings/panels.tsx`).
  New settings fields are sanitized in `lib/storage/local.ts`, so old saved data still loads.
- Shown on `/design` under "Customization components".

## 10. Open decisions

- [x] Visual style for the first theme: **retro pixel arcade** (pixel display font, dark surfaces, bright green accent, board glow)
- [x] Animation: Motion (`motion/react`)
- [x] Renderer: Canvas
- [x] UI library: Radix Primitives + Radix Colors (not Radix Themes), wrapped in `components/ui/`
- [x] Style guide: `/design` page
- [x] Mobile support from the start, D-pad default
- [x] Multiplayer: shared board only, online only, one player per device
- [x] Backend: **our own Node server + Postgres** (Supabase dropped: its local stack needs ~9 GB of Docker images, and building auth ourselves is part of the learning)
- [x] Server: a **separate Node server** (REST now, WebSockets + game loop in Phase 5), not Next.js route handlers
- [x] Database access: **raw SQL** with a driver (`postgres` or `pg`) and plain `.sql` migration files, no ORM
- [x] Auth tokens: **JWT**
- [x] Server framework: **Express**
- [ ] JWT details (recommended: short-lived access token + rotating refresh token in an httpOnly cookie, stored hashed in Postgres)
- [ ] Where Postgres runs in development (native install on D:, Docker moved to D:, or a hosted free tier). C: has no free space.
- [x] Accounts: **email + username + password**, guests play locally (section 11)
- [ ] Login with email only, or also by username (recommended: email only first)
- [ ] Email verification on signup (recommended: on)
- [ ] Scores: trust-based first, or replay-verified from day one (recommended: payload shaped for replay from day one)
- [ ] Real-time server technology (decide in phase 5; plain Node `ws`, PartyKit or Colyseus)

## 11. Backend (Phase 4 and 5)

Decisions from the backend discussion. Open items are in section 10.

### Stack and approach

- **Our own Node server** (TypeScript, **Express**) with **Postgres**. No Supabase or other backend-as-a-service.
- **Raw SQL** through a Postgres driver, schema changes as numbered `.sql` migration files in the repo.
- Authorization lives in **server code**: every route checks who the caller is and what they may touch.
  (There is no Row Level Security layer doing it for us.)
- The same server becomes the **game server** in Phase 5 (WebSockets + engine loop), so the web app and the
  server share `lib/engine/`. That means npm workspaces (a small monorepo). Two deployables: the Next.js web
  app and the Node server.
- **Local-first.** The game works offline and as a guest. The existing `SettingsStore`, `ScoreRepository` and
  `ProfileRepository` stay as the instant local cache (they are synchronous, which `useSyncExternalStore` needs).
  A **sync layer** behind them talks to the API in the background, so screens do not change.

### Environments and deployment

- **Development:** a local Postgres on this machine. Its data is throwaway test data.
- **Production:** a separate, hosted Postgres (managed service or a VPS). The same migration files build its
  schema; local data is never copied to it.
- The server reads the database from a `DATABASE_URL` environment variable, so the code does not change between
  environments. Secrets (database URL, JWT secret) live in environment variables, never in the repo.
- The Express server must be a **long-running process** (it keeps WebSockets open in Phase 5), so it goes on a
  host that runs Node continuously, not on serverless functions. The Next.js web app can go on Vercel.

### Accounts

- **Email + username + password.** Passwords hashed with **argon2id** (never stored or logged in plain text).
- **JWT** for logged-in requests. Recommended shape (open, section 10): access token valid ~15 minutes, kept in
  memory by the web app; refresh token in an httpOnly cookie, stored **hashed** in a `refresh_tokens` table and
  rotated on each use, so logout and "log out everywhere" work.
- The **username** is the public identity: unique ignoring case, shown on leaderboards, used to find friends.
  The **email is private**: never in a public response or another player's query.
- Forgot password and email verification: single-use, expiring tokens stored hashed in Postgres, sent by email.
  In development the email is printed to the server log; before real users, connect a sender (for example Resend).
- Guests play locally only. Signing up unlocks the global leaderboard, friends and rooms, and uploads the
  guest's local scores and settings so progress is not lost.
- Rate-limit login, signup and reset routes.

### Features

| Feature | Design |
|---|---|
| Friends | `friendships` table: requester, addressee, status (`pending` / `accepted`). Find by exact username, send a request, the other user sees pending requests on load or refresh. No real-time. |
| Leaderboard | One page, two tabs: Global, and Friends (accepted friends plus yourself). Per difficulty. Custom rules get no board (same as local). |
| Avatars | `avatar_id` points to a fixed list of images we ship (data object, like skins). One placeholder for everyone for now. Users cannot upload their own. |
| Rooms | Host creates a room and gets a short code; others join with it; max 4 players. Rooms are live state in the **game server's memory**, not the database. Only finished match results go to Postgres. |

### Scores and cheating

The engine is deterministic, so the server can **replay** a game from `{config, seed, input log}` and compute the
score itself. Recommended: shape the submit payload for replay from day one, even if the first version trusts
the score. Upgrading to verification then needs no payload change.

### Real-time (Phase 5)

The Node server runs the engine on a loop and keeps WebSockets open; it checks the player's JWT when the socket
connects.

### Build order (Phase 4)

1. Postgres running locally, the server skeleton (health route, DB connection, migration runner), workspaces.
2. Schema: `users`, then `refresh_tokens`, `scores`.
3. Sign up, log in, refresh, log out; claim the username at signup.
4. Email verification and forgot password.
5. Score submission and global leaderboard; the web app's sync layer.
6. Avatar column and placeholder image.
7. Friends: find, request, accept, friends leaderboard.
8. Settings sync across devices.
Then Phase 5: WebSockets, game loop and rooms on the same server.

### How we work on it

Learning project: the person building it writes the parts worth learning (schema, SQL, auth flow, routes,
friend queries). The assistant explains the concept first, sets a small task, then reviews. The assistant writes
the repetitive plumbing and explains it. No deadline.
