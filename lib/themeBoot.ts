import { SETTINGS_KEY } from './storage/local'
import { THEMES } from './themes'

/**
 * Inline script for <head>: applies the saved theme, font and reduced-motion setting before the first
 * paint, so a returning player never sees a flash of the default theme. Must stay plain ES5-ish
 * JavaScript with no imports; it runs before React.
 */
export const THEME_BOOT_SCRIPT = `(function(){try{var t=${JSON.stringify(
    Object.fromEntries(THEMES.map(t => [t.id, t.colorScheme])),
)};var s=JSON.parse(localStorage.getItem(${JSON.stringify(SETTINGS_KEY)})||"{}");var r=document.documentElement;if(s.theme&&t[s.theme]){r.dataset.theme=s.theme;r.classList.toggle("dark-theme",t[s.theme]==="dark")}if(s.reducedMotion===true)r.dataset.reducedMotion="true";if(s.font==="clean"||s.font==="mono")r.dataset.font=s.font}catch(e){}})()`
