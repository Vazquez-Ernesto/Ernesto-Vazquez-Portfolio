export interface HeroVideoContext {
  /** prefers-reduced-motion: reduce */
  reducedMotion: boolean;
  /** Viewport at least as wide as Tailwind's md breakpoint (768px). */
  wideScreen: boolean;
  /** Browser data saver (navigator.connection.saveData). */
  saveData: boolean;
}

/**
 * The hero video is decoration: it only downloads when nobody pays for it,
 * neither with motion sickness nor with mobile data.
 */
export function shouldPlayHeroVideo({ reducedMotion, wideScreen, saveData }: HeroVideoContext): boolean {
  return wideScreen && !reducedMotion && !saveData;
}
