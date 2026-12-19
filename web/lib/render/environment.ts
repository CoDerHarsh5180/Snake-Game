// Bridge between the CSS design system and the canvas. A canvas can't read `var(--x)`, so this
// resolves color expressions to real colors, reads the theme's snake-look tokens, and tells the
// renderer when the theme or reduced-motion setting changes.

/** Shape and movement of the snake in the current theme (tokens `--snake-*`). */
export interface SnakeLook {
    /** Corner rounding, 0 (square) to 0.5 (circle), as a fraction of the segment size. */
    corner: number
    /** Inset per segment as a fraction of a cell (space between blocks). */
    gap: number
    /** Draw bridges between segments so the snake looks like one tube. */
    connected: boolean
    /** Slide smoothly between ticks (otherwise jump one cell per tick). */
    glide: boolean
    /** Glow blur in px at a 16px cell. 0 = none. */
    glow: number
}

const num = (raw: string, fallback: number) => {
    const n = parseFloat(raw)
    return Number.isFinite(n) ? n : fallback
}

export function readSnakeLook(root: HTMLElement = document.documentElement): SnakeLook {
    const cs = getComputedStyle(root)
    const get = (name: string) => cs.getPropertyValue(name).trim()
    return {
        corner: Math.min(0.5, Math.max(0, num(get('--snake-corner'), 0))),
        gap: Math.min(0.4, Math.max(0, num(get('--snake-gap'), 0.08))),
        connected: num(get('--snake-connected'), 0) >= 0.5,
        glide: num(get('--snake-glide'), 0) >= 0.5,
        glow: Math.max(0, num(get('--snake-glow'), 0)),
    }
}

/**
 * Turns CSS color expressions (`var(--food)`, `color-mix(...)`) into colors the canvas accepts,
 * by letting the browser compute them on a hidden element. Results are cached until `clear()`
 * (called when the theme changes).
 */
export class ColorResolver {
    private probe: HTMLElement | null = null
    private cache = new Map<string, string>()

    resolve(expr: string): string {
        const hit = this.cache.get(expr)
        if (hit !== undefined) return hit
        const probe = this.ensureProbe()
        probe.style.color = ''
        probe.style.color = expr
        const out = getComputedStyle(probe).color || 'transparent'
        this.cache.set(expr, out)
        return out
    }

    clear(): void {
        this.cache.clear()
    }

    dispose(): void {
        this.probe?.remove()
        this.probe = null
        this.cache.clear()
    }

    private ensureProbe(): HTMLElement {
        if (!this.probe) {
            const el = document.createElement('span')
            el.setAttribute('aria-hidden', 'true')
            el.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;visibility:hidden;pointer-events:none'
            document.body.appendChild(el)
            this.probe = el
        }
        return this.probe
    }
}

/**
 * Everything the renderer reads from the page. Call `refresh()` after anything may have changed;
 * `subscribe` fires when the theme (data-theme / class on <html>) or reduced motion changes.
 */
export class RenderEnvironment {
    readonly colors = new ColorResolver()
    look: SnakeLook = { corner: 0, gap: 0.08, connected: false, glide: false, glow: 0 }
    reducedMotion = false

    private observer: MutationObserver | null = null
    private media: MediaQueryList | null = null
    private listeners = new Set<() => void>()

    constructor() {
        this.refresh()
    }

    refresh(): void {
        const root = document.documentElement
        this.colors.clear()
        this.look = readSnakeLook(root)
        this.media ??= window.matchMedia('(prefers-reduced-motion: reduce)')
        this.reducedMotion = root.dataset.reducedMotion === 'true' || this.media.matches
    }

    subscribe(listener: () => void): () => void {
        this.listeners.add(listener)
        if (!this.observer) this.start()
        return () => {
            this.listeners.delete(listener)
            if (this.listeners.size === 0) this.stop()
        }
    }

    dispose(): void {
        this.stop()
        this.colors.dispose()
    }

    private start() {
        const onChange = () => {
            this.refresh()
            this.listeners.forEach((l) => l())
        }
        this.observer = new MutationObserver(onChange)
        this.observer.observe(document.documentElement, {
            attributes: true,
            attributeFilter: ['data-theme', 'class', 'data-reduced-motion'],
        })
        this.media ??= window.matchMedia('(prefers-reduced-motion: reduce)')
        this.media.addEventListener('change', onChange)
        this.onMedia = onChange
    }

    private onMedia: (() => void) | null = null

    private stop() {
        this.observer?.disconnect()
        this.observer = null
        if (this.media && this.onMedia) this.media.removeEventListener('change', this.onMedia)
        this.onMedia = null
    }
}
