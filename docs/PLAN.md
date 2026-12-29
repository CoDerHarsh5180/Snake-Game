# Snake: Redesign and Design System Plan

Status: Phases 0 (engine) and 1 (design system) done; Phase 2A (solo game components + snake rendering, shown on `/design`) 2B (real solo screens, storage, settings) and Phase 3 (customization) done; Phase 4 (own Node backend + Postgres, section 11) in progress: 4A done (kept minimal on purpose), 4B done (see 9j), 4C done and the 4E web prerequisite done (see 9k), 4G friends done ahead of 4D (see 9l; its leaderboard tab waits for 4E). **Phase 5 (online multiplayer) was built before 4D, 4E, 4F and 4H**, which it does not need, and is done (see "Phase 5 stages"). 4E next. A light theme is still open. Solo only for now. This is the source of truth for the architecture,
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
   - Needs a real-time server that keeps WebSockets open: **Socket.IO** on the same Node/Express
     server (section 11). Serverless functions can't do this.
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
| `/customize` | Skins, backgrounds, fonts, themes |
| `/settings` | Controls, key bindings, sound, difficulty / rules |
| `/leaderboard` | Leaderboard (local first, global later) |
| `/signup`, `/login`, `/forgot-password` | Accounts (Phase 4) |
| `/profile/[username]`, `/friends` | Phase 4 |
| `/play/online` | Create or join a room by code, play (Phase 5) |
| `/matches` | Match history (Phase 5) |
| `/design` | Style guide |

Check `node_modules/next/dist/docs/` before writing routes (see AGENTS.md).

## 8. Phases

| Phase | Work | Visible change |
|---|---|---|
| 0 ✅ | Engine: grid units, `GameConfig`, `snakes[]`, seeded RNG, step function, input sources | None |
| 1 ✅ | Design system, in 4 sub-phases (below) | Style guide only |
| 2 | Game components + menu, play, pause, game over, settings; keyboard pause rules; D-pad | Full single-player redesign |
| 3 ✅ | Difficulty presets + Custom rules, skins, backgrounds, fonts, second theme, key remapping, swipe | Customization |
| 4 | Backend (own Node server + Postgres): accounts, global leaderboard, friends, avatars. 8 sub-phases (4A–4H) in section 11 | Yes |
| 5 ✅ | Online multiplayer on one shared board: Node game server, rooms with a code, up to 4 players | Yes |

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

## 9i. Where the code lives (Phase 4A: workspaces + server skeleton)

Kept small on purpose: Postgres is new to the person building it. Add complexity when a feature needs it.

- **Workspaces:** root `package.json` lists `web` and `server`; one `package-lock.json` and `node_modules` at the root.
  The Next.js app moved into `web/` unchanged, so every app path in sections 9–9h is now under `web/`.
  Root scripts: `npm run dev` (web + server through `concurrently`), `dev:web`, `dev:server`, `build` (web),
  `lint`, `test`, `migrate`.
- **Server (`server/src/`):** `db.ts` (the `pg` pool), `app.ts` (Express: CORS for `WEB_ORIGIN` with credentials,
  JSON bodies, `GET /health` pings the DB), `index.ts` (listen on `PORT`, default 4000). Env from `server/.env`
  (template `server/.env.example`) through Node's `--env-file` flag.
- **Responses and errors:** success is `{ success: true, data }` (`sendOk(res, data, status?)` in `response.ts`);
  failure is `{ success: false, error: { code, message } }`. Routes `throw new AppError(status, code, message)`
  (`errors.ts`); `code` is a stable snake_case id the web app checks, `message` is safe to show the player.
  `notFound` and `errorHandler` are mounted last in `app.ts`; bad JSON gives 400 `invalid_json`; any other error
  is logged and sent as a generic 500 `internal_error`, never with its details.
- **Migrations:** `server/migrations/*.sql`, run in name order by `src/migrate.ts` (`npm run migrate`). It records
  each file in `schema_migrations (name, applied_at)` and runs each file plus its record in one transaction.
  Name files `0001_create_users.sql`, `0002_...`; never edit a file after it has run, add a new one.
- **Tests:** Vitest + Supertest, `server/src/__tests__/`, against `snake_test` (see 9j).
- **Shared engine guard:** `web/eslint.config.mjs` forbids React / Next / Motion / Radix / `@/` imports and browser
  globals in `web/lib/engine/`, because the server will import it.
- **Added later, when needed:** (done in 4B: the `snake_test` database, zod request checks, `JWT_SECRET`); the `@web/lib`
  path alias for the engine (done in Phase 5 stage 3); a production build of the server and rate limits (hosting).

## 9j. Where the code lives (Phase 4B: accounts core)

- **Migrations:** `0001_create_users.sql` (username 3–20 chars without `@`, unique on `lower(username)`; email unique
  on `lower(email)`; nullable `password_hash`; `email_verified`), `0002_create_refresh_tokens.sql` (sha256 of the
  token, `expires_at`, cascade delete with the user).
- **Server:** `routes/auth.ts` (`POST /auth/signup` logs the new user in, `/login`, `/refresh`, `/logout`,
  `/logout-all`, `GET /auth/me`), `utils/tokens.ts` (JWT access token, random refresh token stored hashed, cookie
  options, `logIn` / `clearAuthCookies`), `middleware/requireAuth.ts` (puts the user id in `res.locals.userId`),
  `Schema/authSchemas.ts` (zod). `JWT_SECRET` lives in `server/.env`.
- **Tests:** `src/__tests__/auth.test.ts`. `vitest.config.ts` swaps `DATABASE_URL` for `TEST_DATABASE_URL`
  (`snake_test`) and refuses to run without it; `__tests__/setup.ts` migrates it first (the runner is now
  `src/migrations.ts`, shared with `npm run migrate`); each auth test truncates the tables; files run one at a time.
- **Web:** `lib/api/client.ts` (one **axios** instance with `withCredentials: true`; `api()` returns `data` from the
  standard success shape; a response interceptor turns failures into `ApiError` and, on a 401, makes one shared
  `/auth/refresh` call and retries the request once; server URL from `NEXT_PUBLIC_API_URL`, default `http://localhost:4000`),
  `lib/api/auth.ts` (typed calls), `lib/api/session.ts` (`sessionStore`: loading / guest / user, asks `/auth/me`
  once per page load), `hooks/useSession.ts`. Screens `/login` and `/signup` (`components/features/AuthScreens.tsx`;
  light HTML checks, the server's message is shown on error; logged-in visitors go back to `/`). Header:
  `components/features/AccountMenu.tsx` ("Log in" for guests; username menu with Log out / Log out everywhere).
- **Preview:** `.claude/launch.json` starts web (`snake-web`, 3000) and server (`snake-server`, 4000) separately,
  because the preview tool sets `PORT` for the whole process.
- The refresh-and-retry path was checked by hand in the browser with an access token the server no longer accepts
  (Phase 5 stage 1); there is no automated web test for it.

## 9k. Where the code lives (Phase 4C: email codes, and the 4E web prerequisite)

- **Migration `0003_create_email_otps.sql`:** `user_id`, `purpose` (`verify_email` | `reset_password`), `code_hash`
  (sha256), `attempts`, `expires_at`, `created_at`; `unique (user_id, purpose)`, so a new code replaces the old one.
- **`utils/otp.ts`:** `createOtp` (one upsert; its `WHERE created_at < now() - 60 s` makes the resend cooldown, and no
  row back means "too soon"), `emailOtp` (create + send), `checkOtp` (counts the try in the same `UPDATE` that reads the
  code, then: missing → `invalid_code`, more than 5 tries → `too_many_attempts`, expired → `code_expired`, wrong →
  `invalid_code`; right → row deleted, so single use). Codes live 10 minutes.
- **`mailer.ts`:** a `Mailer` interface, sent with **nodemailer** over SMTP (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`,
  `SMTP_PASS`, `MAIL_FROM` in `.env`); without `SMTP_HOST` it prints the email to the server log. Tests replace `send` with a
  mock (`__tests__/mockMailer.ts`, a Vitest `setupFiles` entry) and read the code from its calls.
- **Verified before login (decision):** signup does **not** log in; it only emails the first code. Login with the
  right password but an unverified email answers 403 `email_not_verified` (and emails a fresh code, cooldown
  permitting). Checking the code is what logs a new account in. So every logged-in user is verified.
- **Routes (`routes/emailCodes.ts`, under `/auth`, none needs login: the email + code prove who it is):**
  `POST /verify/send { email }` and `POST /forgot-password { email }` (always the same answer: unknown email, already
  verified, or cooldown), `POST /verify { email, code }` (marks verified, logs in), `POST /reset-password
  { email, code, password }` (sets the password, marks the email verified, deletes every refresh token, logs this
  device in). An unknown email gives the same `invalid_code` as a wrong code. Tests: `__tests__/emailCodes.test.ts`.
- **Web:** signup goes to `/verify?email=...` (the page reads `searchParams` and fills the email in). A login refused with
  `email_not_verified` goes there too (email filled in only if the player typed an email). `/verify` has email + code,
  a resend button, and logs in on success. `/forgot-password` (email step, then code + new password), "Forgot password?"
  on `/login`. All in `components/features/AuthScreens.tsx`; `AuthCard`'s `onSubmit` returns the path to go to.
  Signup isn't in `sessionStore` (it doesn't change the session).
- **4E web prerequisite:** `GameRecording = { seed, inputs: [{ tick, dir }] }` (engine `types.ts`). `useSoloGame`
  keeps one per game (the tick is the state's tick when the turn is passed to `step`) and hands it to `onGameOver`.
  `SoloGame` saves `clientId` (`crypto.randomUUID()`) and `recording` with each preset score; `local.ts` keeps them on
  load and drops a malformed recording. `lib/engine/replay.ts` plays a recording again (`maxTicks` cap);
  `replay.test.ts` checks a replay gives the same final state for every preset. Scores saved before this have no
  recording, so they stay local.

## 9l. Where the code lives (Phase 4G: friends)

- **Migration `0004_create_friends.sql`:** `friendships` (`requester_id`, `addressee_id`, `status` `pending` |
  `accepted`, `accepted_at`). A unique index on `least` / `greatest` of the two ids allows one row per pair, whoever
  asked. Decline, cancel and remove delete the row, so a new request can be sent later.
- **Routes (`routes/friends.ts`, under `/friends`, all behind `requireAuth`; `:id` is always the other user's id):**
  `POST /friend-req { username }` (exact, any letter case), `GET /requests` (`received`, `sent`),
  `PATCH /change-status/:id/accepted|rejected` (receiver only), `DELETE /friend-req/:id` (cancel, sender only),
  `DELETE /remove-friend/:id` (either side), `GET /get-friends?page=` (10 per page with usernames, newest first;
  reads one extra row to set `has_next`). Emails are never returned. Tests: `__tests__/friends.test.ts`.
- **Web:** `lib/api/friends.ts`, `hooks/useFriends.ts` (loads a page and the requests, reloads after each action),
  `components/features/FriendsScreen.tsx` at `/friends`, linked from the account menu. Guests are asked to log in.
- **Not done:** the Friends tab on `/leaderboard` (needs scores, 4E).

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
- [x] JWT details: **both tokens in httpOnly cookies** (changed from "access token in memory": simpler, no token
  handling in the web app). Access token ~15 min (JWT, `Path=/`); refresh token ~30 days (random string, `Path=/auth`),
  stored hashed in Postgres and rotated on each use
- [x] Postgres in development: **native install on C:** (local, throwaway data). Production: a hosted Postgres,
  same migrations, switched by `DATABASE_URL`
- [x] Accounts: **email + username + password**, guests play locally (section 11)
- [x] Login with **email or username** (one "email or username" field)
- [x] Email verification on signup: **on, with a 6-digit OTP** by email; **no login until verified**
- [x] OAuth login as well, and an OAuth user **must pick a username** before the account is usable
- [x] OAuth provider: **Google**
- [x] Scores: **replay-verified** from day one (the server replays the game and stores its own score)
- [x] Workspaces: **two**, `web` (the Next.js app) and `server`. No separate packages. The server imports the
  engine and the shared schemas/event types from `web/lib/` through a path alias and bundles them at build time,
  so those folders must stay free of React, DOM and Next imports.
- [x] Request/event validation: **zod** schemas, shared by web and server (types come from the schemas)
- [x] Postgres driver: **`pg`** (node-postgres) with parameterized SQL; a small migration runner we write
- [x] Cookies: the **Express server sets and reads the refresh cookie**; **CORS** allows only the web app's
  origin, with credentials
- [ ] Production domain for web + server (needed so the cookie is first-party; recommended `example.com` +
  `api.example.com`; decide with hosting)
- [x] Socket auth: JWT checked **once at connect**, not per input
- [x] Tick payload: **full state snapshot** every tick; no client-side prediction
- [x] Disconnect mid-match: snake keeps going straight for a **5 s grace period**; rejoining in time resumes
  control, otherwise the snake dies
- [x] Server instances: **one** (rooms live in its memory; no Redis adapter)
- [x] Settings sync conflicts: **most recent write wins**
- [x] Score uploads carry a client-generated id so retries are never counted twice
- [x] Server tests: **Vitest + Supertest** against a separate test database
- [ ] Server hosting (discuss later; first make the game work)
- [x] Online match defaults: **last snake alive** wins; a **moderate fixed speed** (network delay shows more on fast boards)
- [x] Lobby: **no ready button** at first; the host starts with 2 or more players
- [x] After dying, a player **keeps watching** until the match ends
- [x] Same account in two tabs: **the newest tab takes over**
- [x] Real-time server technology: **Socket.IO** on the same Express server. Built-in rooms, reconnect,
  heartbeats, auth middleware and typed events. Plain `ws` rejected (we'd rebuild rooms/reconnect ourselves),
  Colyseus rejected (its own state-sync model overlaps our deterministic engine), PartyKit rejected (runs on
  Cloudflare, not our server).

## 11. Backend (Phase 4 and 5)

Decisions from the backend discussion. Open items are in section 10.

### Stack and approach

- **Our own Node server** (TypeScript, **Express**) with **Postgres**. No Supabase or other backend-as-a-service.
- **Raw SQL** through **`pg`**, always with `$1`-style parameters (never string-built SQL). Schema changes are
  numbered `.sql` files in `server/migrations/`; our runner applies new ones in a transaction and records them
  in a `schema_migrations` table.
- **zod** schemas describe every REST body and socket event. The server rejects anything that fails `safeParse`
  (400 `validation_failed` in the standard error shape for REST, ignored for socket inputs); TypeScript types are inferred from the same schemas.
- **Workspaces:** `web` and `server`. Shared code (engine, zod schemas, socket event types) lives in `web/lib/`
  and the server imports it through a path alias; it must stay free of React, DOM and Next imports.
- Authorization lives in **server code**: every route checks who the caller is and what they may touch.
  (There is no Row Level Security layer doing it for us.)
- The same server becomes the **game server** in Phase 5 (WebSockets + engine loop), so the web app and the
  server share `lib/engine/` (npm workspaces). Two deployables: the Next.js web app and the Node server.
- **One server instance.** Rooms live in its memory, so a second copy could not see them. One Node process
  handles far more players than we need; scaling out (Redis adapter, sticky sessions) is not planned.
- **Testing:** Vitest + Supertest send real requests to the Express app and check the responses, against a
  separate `snake_test` database (migrated before the run, emptied between tests). Socket tests use
  `socket.io-client`. Postman/Bruno stay for manual poking.
- **Local-first.** The game works offline and as a guest. The existing `SettingsStore`, `ScoreRepository` and
  `ProfileRepository` stay as the instant local cache (they are synchronous, which `useSyncExternalStore` needs).
  A **sync layer** behind them talks to the API in the background, so screens do not change.

### Environments and deployment

- **Development:** a native Postgres install on C:. Its data is throwaway test data.
- **Production:** a separate, hosted Postgres (managed service or a VPS). The same migration files build its
  schema; local data is never copied to it.
- The server reads the database from a `DATABASE_URL` environment variable, so the code does not change between
  environments. Secrets (database URL, JWT secret) live in environment variables, never in the repo.
- The Express server must be a **long-running process** (it keeps WebSockets open in Phase 5), so it goes on a
  host that runs Node continuously, not on serverless functions. The Next.js web app can go on Vercel.
  Which host: decided later.
- **Cookie and CORS setup.** Express sets two cookies, both `httpOnly`, `Secure` in production, `SameSite=Lax`:
  `access_token` (`Path=/`, read by the auth middleware on every protected route) and `refresh_token`
  (`Path=/auth`, read only on `/auth/refresh` and `/auth/logout`). `SameSite=Lax` stops other sites' forms from
  sending them (CSRF). The `cors` middleware allows
  only the web app's origin (from an env variable) with `credentials: true`; the web app calls those routes
  with `credentials: "include"`. Socket.IO gets the same origin allowlist.
- **Cookies across sites.** CORS decides whether the browser may *read* a cross-origin response; it does not
  stop the browser blocking third-party cookies. So the refresh cookie also needs web and server on the same
  site. Development: `localhost:3000` and `localhost:4000` already are (ports don't count). Production
  (recommended): our own domain, web on `example.com`, server on `api.example.com`. Two unrelated hosts
  (`*.vercel.app` + `*.onrender.com`) would make it a blocked third-party cookie.

### Accounts

- **Email + username + password.** Passwords hashed with **argon2id** (never stored or logged in plain text).
- **Login with email or username** in one field: contains `@` → look up by email, else by username (so usernames
  may not contain `@`). One generic "wrong login or password" error, never which part was wrong.
- **OAuth with Google** (authorization code flow run by the Express server, with PKCE and a `state` check): an
  `oauth_accounts` table (provider, provider user id, user id);
  `password_hash` is nullable for OAuth-only users. A first OAuth login must **choose a username** before the
  account is usable. Link to an existing account by email only when the provider says that email is verified.
- **JWT** for logged-in requests: access token valid ~15 minutes, in an httpOnly cookie (the web app never
  touches it); refresh token in another httpOnly cookie, stored **hashed** in a `refresh_tokens` table and
  rotated on each use, so logout and "log out everywhere" work.
- The **username** is the public identity: unique ignoring case, shown on leaderboards, used to find friends.
  The **email is private**: never in a public response or another player's query.
- Email verification and forgot password: a **6-digit OTP** sent by email, stored hashed, valid 10 minutes,
  single use, at most 5 wrong tries, with a cooldown on resending.
  Sent with nodemailer over SMTP; with no SMTP settings (local dev) the email is printed to the server log.
- Guests play locally only. Signing up unlocks the global leaderboard, friends and rooms, and uploads the
  guest's local scores and settings so progress is not lost.
- Rate-limit login, signup and reset routes **before hosting** (`express-rate-limit`). Not needed while the
  server only runs locally; argon2 already makes each login attempt slow.

### Features

| Feature | Design |
|---|---|
| Friends | `friendships` table: requester, addressee, status (`pending` / `accepted`). Find by exact username, send a request, the other user sees pending requests on load or refresh. No real-time. |
| Leaderboard | One page, two tabs: Global, and Friends (accepted friends plus yourself). Per difficulty. Custom rules get no board (same as local). |
| Avatars | `avatar_id` points to a fixed list of images we ship (data object, like skins). One placeholder for everyone for now. Users cannot upload their own. |
| Rooms | Logged-in players only (no guests online). Host creates a room and gets a short code; others join with it; max 4 players. Only the **host picks the rules**. No joining a match in progress (wait in the lobby). If the host leaves, host passes to the **next player by join order**. **Rematch** after a match ends. An empty room expires after ~5 minutes. Rooms are live state in the **game server's memory**, not the database. |
| Room codes | 6 characters, uppercase letters and digits without look-alikes (`0 O 1 I L`), e.g. `K7QX9M`; typed case-insensitively; unique among live rooms. |
| Match history | Finished matches go to Postgres (`matches`, `match_players`: who played, placing, score, length). Shown to the player as their match history. No rating for now. |
| Settings sync | Settings stored per user with an `updated_at`; the most recent write wins. |

### Scores and cheating

The engine is deterministic, so the server can **replay** a game from `{config, seed, input log}` and compute the
score itself. **Decided: replay-verified from day one.**

- The submit payload is `{client_id, preset, seed, inputs: [{tick, dir}], claimed score}`. The config comes from
  the named preset on the server, never from the client (custom rules have no board anyway).
- The server runs the same engine with no rendering until the game ends, and stores **its own** score, length
  and duration. If the claimed score differs, the submission is rejected (and logged).
- Limits so replay stays cheap: a cap on input count and ticks per game, and payload size checked by zod.
  A whole game replays in milliseconds.
- The engine must stay exactly deterministic: same seed + inputs → same result on web and server. A shared test
  replays recorded games to catch drift. Changing engine rules later needs an engine version on each score.
- The solo game must **record its seed and input log** with each local score. Local scores saved before that
  (no input log) cannot be verified, so they stay local and are not uploaded at signup.

Each score carries a `client_id` (`crypto.randomUUID()` made when the game ends and saved with the local score).
`scores.client_id` is unique and inserts use `ON CONFLICT (client_id) DO NOTHING`, so a retried upload (lost
response, guest scores uploaded at signup twice) is saved only once.

### Real-time (Phase 5)

The Node server runs the engine on a loop and keeps WebSockets open through **Socket.IO**, attached to the same
HTTP server as Express.

- **Auth:** `io.use()` middleware checks the player's JWT (access token cookie, sent with the handshake) **once, when the socket connects**,
  and stores the user id on the socket. Inputs are not re-checked, and a token expiring mid-match does not
  matter. Before reconnecting, the client refreshes its access token. Logout or a ban disconnects the user's sockets.
- **Rooms:** a match room is a Socket.IO room named by its short code (`socket.join(code)`,
  `io.to(code).emit(...)`). Room and match state stay in server memory.
- **Typed events:** client→server and server→client event maps (zod schemas) live in `web/lib/`, imported
  by the server through its path alias.
- **Flow:** clients emit inputs only; the server queues them, calls the engine's `step()` once per tick and
  broadcasts the **full state snapshot** to the room every tick (a few KB at most). Clients draw the newest
  snapshot and smooth between ticks; no client-side prediction (about one tick of input delay is accepted).
- **Disconnects:** the snake keeps going straight for a 5 s grace period. Reconnecting in time (same user id)
  resumes control; otherwise the snake dies. The match goes on for the others.
- The client uses `socket.io-client` (a plain browser `WebSocket` cannot talk to a Socket.IO server).

### Phase 4 sub-phases

Each sub-phase ends with something that works and is tested, and is finished before the next one starts.
"Done when" is the check that closes it. The game keeps working as a guest throughout.

- **4A Foundations (done, minimal on purpose; see 9i).** `web` + `server` npm workspaces, native Postgres
  (`snake_dev`), Express with CORS, JSON bodies and `GET /health`, a ~40-line migration runner, one Supertest test.
  Extras are added only when a later sub-phase needs them (list in 9i).
  *Done when:* `npm run dev` starts web and server together, `/health` reports the DB is up, `npm run migrate`
  is idempotent, and one Supertest test passes.
- **4B Accounts core.** Migrations for `users` (username unique ignoring case, no `@`; email unique; nullable
  `password_hash`) and `refresh_tokens`. argon2id hashing. Routes: signup, login (email or username),
  refresh (rotation: the old token is deleted, so it works once), logout, logout everywhere
  (`POST /auth/logout-all`), `GET /me`. (Since 4C, signup does not log in: see 9k.) Reuse detection (an old token revoking the
  whole family) is **left out to keep it simple**; add it later as a new migration if needed.
  Auth middleware for protected routes (rate limits moved to "before hosting"). Web: an auth client (every call with
  `credentials: "include"`; on 401 call `/auth/refresh` once and retry), `/signup` and `/login` screens,
  logged-in state in the header.
  *Done when:* tests cover wrong password, taken username/email, refresh rotation (an old token is refused), logout; the email
  never appears in a public response; reloading the page keeps you logged in.
- **4C Email OTP.** `email_otps` table (hashed code, purpose, expiry, tries). Send/resend with cooldown, verify
  email, forgot password, reset password (reset also revokes refresh tokens). Emails go through nodemailer (SMTP)
  behind a `Mailer` interface; with no SMTP settings they are printed to the server log. **Unverified accounts cannot log in**; verifying
  logs them in. Web: `/verify` step after signup, `/forgot-password`.
  *Done when:* tests cover expiry, single use, 5 wrong tries, resend cooldown, and reset revoking sessions.
- **4D Google OAuth.** `oauth_accounts` table. Authorization code flow with PKCE and `state` on the server;
  link by email only when Google says it is verified; a new OAuth user gets a pending account and must
  **choose a username** before any other route works. Web: "Continue with Google" button and the username step.
  *Done when:* a new Google user, a returning one and an email-linked one all end up logged in; a pending user
  is blocked from everything except choosing a username.
- **4E Scores and global leaderboard.** *Web prerequisite (done, see 9k):* the solo
  game records `seed` + input log + `client_id` with each local score. Server: `scores` migration (with engine
  version, `client_id` unique), submit route that **replays** the game and stores its own score, input/tick
  caps, global leaderboard per preset. A shared determinism test replays recorded games on both sides.
  Web: the **sync layer** behind `ScoreRepository` (upload in background, retry, `ON CONFLICT` makes retries
  safe), Global tab on `/leaderboard`, upload of verifiable guest scores at signup/login.
  *Done when:* a tampered claim is rejected, a retried upload is stored once, offline play still saves locally.
- **4F Profiles and avatars.** `avatar_id` column, the avatar list as a data object with one placeholder,
  public profile route (username, avatar, best scores; never email), `/profile/[username]`.
  *Done when:* a profile loads by username in any letter case and an unknown username gives a proper 404.
- **4G Friends.** `friendships` migration. Find by exact username, send, accept, decline, cancel, remove; no
  duplicate or self requests; friends leaderboard query. Web: `/friends` (search, pending in/out, list) and the
  Friends tab on `/leaderboard`.
  *Done when:* tests cover both sides of each request state, and the friends board shows only accepted friends
  plus yourself.
- **4H Settings sync.** `user_settings` table (JSON + `updated_at`), get/put routes, most recent write wins.
  Web: sync layer behind `SettingsStore`; guest settings uploaded at signup.
  *Done when:* a change on one device shows on another after reload, and a stale write does not overwrite a
  newer one.

### Phase 5 stages

The user writes the server part of stages 1-4 and the match history SQL; the assistant explains, reviews, and
does the screens, canvas changes and the engine change for removing a disconnected player.

1. **Connect (done).** `server/src/sockets.ts` (`startSockets(httpServer)`, called from `index.ts`) attaches
   Socket.IO to the Express HTTP server with the same CORS rule. `io.use()` reads the `access_token` cookie, puts the
   user id in `socket.data.userId`, or refuses with `not_logged_in` / `invalid_token`. Tests: `__tests__/sockets.test.ts`.
   Web: `lib/api/socket.ts` (one `gameSocket`), `hooks/useGameSocket.ts` (connects while the screen is open; when the
   login is refused it renews it once through `/auth/me` and connects again), `components/features/OnlineScreen.tsx` at
   `/play/online`.
   *Done when:* a logged-in browser connects and a guest is refused.
2. **Rooms (done).** `server/src/rooms.ts` keeps rooms in a `Map` (code -> `{ code, hostId, players }`, players in join
   order): `createRoom`, `joinRoom`, `leaveRoom` (passes the host on, deletes an empty room at once until stage 4).
   Events in `sockets.ts`: `room:create`, `room:join` (code), `room:leave`, each answered in the REST shape
   (`{ success, data | error }`); `room:update` sends the whole room to everyone in it. A dropped connection leaves the
   room after a grace period (stage 4). A failed join keeps the player in the room they were in. The connect check also loads the username.
   Web: `lib/api/rooms.ts` (`roomsApi`), `hooks/useRoom.ts`, `components/features/Lobby.tsx`.
3. **Match (done).** Countdown, server game loop, turns in, state out. *Done when:* two browsers play on one board.
   Done: `match:start` (checks `not_in_room`, `not_host`, `not_enough_players`, `match_running`), the Start button,
   `Room.status` (`lobby` | `playing`; nobody can join while playing), the countdown (`server/src/match.ts`,
   `startMatch`: `match:countdown` 3, 2, 1; shown in `Lobby.tsx`), the game loop (`playMatch`: `step()` once per tick,
   `match:state` with the full state, `match:over` with the winning snake ids, then back to the lobby; tests in
   `__tests__/match.test.ts` with a fake clock), the match screen (`hooks/useMatch.ts`, `features/OnlineMatch.tsx`: scores,
   shared board, result, keyboard / D-pad / swipe send `match:turn`; linked from the main menu), and
   the `@web/lib` alias on the server (`server/tsconfig.json` `paths` and `vitest.config.ts`; `tsx` reads the tsconfig),
   checked by `__tests__/engine.test.ts`. `match:turn`
   (zod-checked, no reply) goes through `addTurn` into that player's `DirectionQueue`; the loop uses one turn per tick.
   Player N of the room gets snake N; the server copies the player list when the match begins, and the web app copies it
   at tick 0 (a rejoining player in stage 4 needs it from the server).
4. **Problems (done).**
   - Leaving mid-match: `removePlayer` (`match.ts`, called by `leave()`) uses the engine's `eliminate(state, snakeId)`.
   - Reconnect: a 5 s grace period after a disconnect (`startSockets(httpServer, graceMs)`, a timer per user id). Coming
     back cancels it, enters the old room (`findRoom`) and sends `match:players`.
   - Newest tab takes over: it disconnects the player's older sockets first, so a late disconnect can't remove a player
     who is back. The old tab shows "You are playing in another tab" with a "Play here" button.
   - Empty rooms wait 5 minutes (`EMPTY_ROOM_MS`), at most one per player; the first one back is the host.
   - Logout: `endGameConnection(userId)` (logout, logout everywhere, password reset) sends `session:ended` and
     disconnects. The browser then renews its login: a device that is still logged in reconnects by itself, any other
     becomes a guest.
   *Done when:* refreshing the page mid-match does not lose your snake.
5. **Finish (done; written by the assistant on request).**
   - Host rules: `OnlineRules` (`web/lib/engine/online.ts`) = the custom rules plus `snakeCollision` and `headOnRule`;
     `win: 'none'` means last snake alive. `room:rules` (host, lobby only) is zod-checked (`Schema/matchSchemas.ts`) and
     sanitized. `OnlineRulesForm` in a lobby dialog; everyone sees `describeRules()`.
   - Skins: `player:skin` puts the player's skin in the room; `matchSkin()` keeps the head in the player color, since some
     skins ignore it. The lobby has a skin dialog (it changes the normal skin setting).
   - Results: `match:over` now sends `{ userId, username, place, score, length }[]`, best first (`rankSnakes` in
     `outcome.ts`: by survival for last alive, else by score; ties share a place). The host has a Rematch button.
   - Match history: migration `0005_create_matches.sql` (`matches`, `match_players`), `matchHistory.ts` (`saveMatch`, one
     statement; a failure is logged and never stops the room), `GET /matches?page=` (own matches, 10 per page), page
     `/matches`, linked from the account menu and the online screen.
   *Done when:* a full match can be played, replayed and seen in the history.

### How we work on it

Learning project: the person building it writes the parts worth learning (schema, SQL, auth flow, routes,
friend queries). The assistant explains the concept first, sets a small task, then reviews. The assistant writes
the repetitive plumbing and explains it. No deadline.
