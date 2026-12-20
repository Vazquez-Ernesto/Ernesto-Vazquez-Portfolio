import { describe, expect, it } from 'vitest';
import { shouldPlayHeroVideo } from '../src/features/hero-video/shouldPlayHeroVideo';

const desktop = { reducedMotion: false, wideScreen: true, saveData: false };

describe('hero background video', () => {
  it('plays on a wide screen with no restrictions', () => {
    expect(shouldPlayHeroVideo(desktop)).toBe(true);
  });

  it('does not play when the visitor asked for reduced motion', () => {
    expect(shouldPlayHeroVideo({ ...desktop, reducedMotion: true })).toBe(false);
  });

  it('does not download on narrow screens, where it would cost mobile data', () => {
    expect(shouldPlayHeroVideo({ ...desktop, wideScreen: false })).toBe(false);
  });

  it('respects the browser data saver', () => {
    expect(shouldPlayHeroVideo({ ...desktop, saveData: true })).toBe(false);
  });
});
