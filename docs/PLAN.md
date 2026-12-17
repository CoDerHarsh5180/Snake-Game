# Snake: Redesign and Design System Plan

Status: planning, no code written yet. This is the source of truth for the architecture,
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
- **Any number of snakes.** `Board` holds `snakes[]`; each snake has `id`, `score`, `skinId`,
  `alive`, `inputSourceId`.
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
| `onDeath` | eliminated / respawn (with penalty) | |
| `spawn` | fair preset positions | Spread around the board |
| `seed` | number | Deterministic food |

**Difficulty levels are just named `GameConfig` presets** (Easy, Normal, Hard, Insane),
plus **Custom**, where the player sets each option.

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
- Everyone starts as a **guest profile** (id, name, avatar, chosen skin). Sign-in later links it to an account.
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
| `/profile/[id]`, `/friends` | Later |
| `/design` | Style guide |

Check `node_modules/next/dist/docs/` before writing routes (see AGENTS.md).

## 8. Phases

| Phase | Work | Visible change |
|---|---|---|
| 0 | Engine: grid units, `GameConfig`, `snakes[]`, seeded RNG, step function, input sources | None |
| 1 | Install Radix Primitives + Radix Colors, tokens, first theme, UI primitives (Radix wrappers), `/design` page | Style guide only |
| 2 | Game components + menu, play, pause, game over, settings; keyboard pause rules; D-pad | Full single-player redesign |
| 3 | Difficulty presets + Custom rules, skins, backgrounds, fonts, second theme, key remapping, swipe | Customization |
| 4 | Backend: accounts, global leaderboard, friends | Yes |
| 5 | Online multiplayer on one shared board (real-time server) | Yes |

## 9. Open decisions

- [ ] Visual style for the first theme: retro pixel arcade (recommended), neon synthwave, clean minimal, other
- [x] Renderer: Canvas
- [x] UI library: Radix Primitives + Radix Colors (not Radix Themes), wrapped in `components/ui/`
- [x] Style guide: `/design` page
- [x] Mobile support from the start, D-pad default
- [x] Multiplayer: shared board only, online only, one player per device
- [ ] Database / auth provider (decide in phase 4)
- [ ] Real-time server technology (decide in phase 5)
