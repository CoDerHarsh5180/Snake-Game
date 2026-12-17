@AGENTS.md

# Project plan

The full redesign and design-system plan is in `docs/PLAN.md`. Read it before starting work,
and keep it up to date when a decision changes.

# Architecture rules

- **Four layers, kept separate:** engine (`lib/engine/`), renderer (canvas), design system
  (`components/ui/`, tokens), features/screens (`app/**`). The engine never imports React,
  touches the DOM, or knows about pixels or colors.
- **Engine works in grid cells, never pixels.** The renderer works out the cell size.
- **No hard-coded rules.** Speed, board size, walls, collisions, food, win conditions,
  death rules and so on come from `GameConfig`. Difficulty levels are just presets of it.
- **Multiple snakes always.** Write engine code for `snakes[]`, even in single player.
- **Deterministic engine:** seeded RNG, pure step per tick, no timers inside the engine.
- **Input goes through input sources** (keyboard, D-pad, swipe, network). The turn queue
  and no-reverse rule live in one shared place.
- Multiplayer is **online only, on one shared board**. Do not build two-board / race modes.
- **One device = one player.** Never build same-device multiplayer (shared keyboard or
  shared phone). Other snakes in a match are driven by network input.

# Design system rules

- Components use **semantic and game tokens only** (CSS variables through Tailwind `@theme`).
  No raw palette colors such as `bg-amber-950` in components.
- Themes are `[data-theme]` CSS blocks. Snake skins and board backgrounds are **data objects**
  read by the renderer, not CSS.
- **Radix:** use Radix Primitives (`radix-ui`) for behavior/accessibility and Radix Colors for
  the primitive palette. Do **not** use Radix Themes. Import `radix-ui` only inside
  `components/ui/` wrappers; screens import our wrappers, never Radix directly. Style with our
  tokens + Tailwind, using Radix `data-state` attributes for states.
- `components/ui/` must not know about the game. New UI components get shown on the `/design` page.
- Everything the player can change (theme, font, skin, background, rules, key bindings,
  touch controls, sound, reduced motion) goes through `SettingsStore`.
- Persistence goes through repository interfaces (`SettingsStore`, `ScoreRepository`,
  `ProfileRepository`); use `localStorage` for now, an API later.

# Controls rules

- Pause with Space, Esc or P. Space also starts / restarts outside a game.
  Call `preventDefault` on game keys. Auto-pause when the tab is hidden or loses focus.
  Show a 3-2-1 countdown after resume. No pause in online games.
- **Focus rule:** game key handling ignores key presses while focus is in an interactive element
  (button, input, Radix control) or while a dialog/menu is open. Focus returns to the board when
  the game starts or resumes. This prevents double actions (Space pausing twice, arrows moving
  a slider and the snake).
- All key bindings can be remapped. Defaults: arrows and WASD both steer the player.
- Touch: D-pad by default (fires on `pointerdown`, targets at least 56px, below the board,
  thumb can slide between arrows); swipe is a setting.
