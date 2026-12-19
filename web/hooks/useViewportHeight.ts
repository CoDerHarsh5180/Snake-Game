import { useSyncExternalStore } from 'react'

const subscribe = (l: () => void) => {
    window.addEventListener('resize', l)
    return () => window.removeEventListener('resize', l)
}

/** Height of the visible window in px (0 on the server). Updates on resize / rotation. */
export function useViewportHeight(): number {
    return useSyncExternalStore(
        subscribe,
        () => window.innerHeight,
        () => 0,
    )
}
