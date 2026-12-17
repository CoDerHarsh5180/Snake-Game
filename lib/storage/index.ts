import { browserStorage, LocalScoreRepository, LocalSettingsStore, SCORES_KEY, SETTINGS_KEY } from './local'

export * from './types'
export { DEFAULT_SETTINGS, SETTINGS_KEY } from './local'

// One store per page load. Screens use these through the hooks in hooks/useSettings.ts.
const storage = browserStorage()
export const settingsStore = new LocalSettingsStore(storage)
export const scoreRepository = new LocalScoreRepository(storage)

// Another tab changed the data: pick it up.
if (typeof window !== 'undefined') {
    window.addEventListener('storage', e => {
        if (e.key === SETTINGS_KEY) settingsStore.reload()
        if (e.key === SCORES_KEY) scoreRepository.reload()
    })
}
