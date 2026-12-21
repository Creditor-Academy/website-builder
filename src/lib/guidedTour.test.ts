import { beforeEach, describe, expect, it } from 'vitest';
import { guidedTourStorageKey, isGuidedTourDone, LEGACY_TOUR_STORAGE_KEY, markGuidedTourDone } from './guidedTour';

describe('WS-016 guided tour shows once per user', () => {
  beforeEach(() => window.localStorage.clear());

  it('keys the done flag by user', () => {
    expect(guidedTourStorageKey('u1')).toBe('athena_guided_tour_done:u1');
    expect(guidedTourStorageKey(null)).toBe(LEGACY_TOUR_STORAGE_KEY);
  });

  it('a second user on the same browser still gets the tour once', () => {
    markGuidedTourDone('u1');
    expect(isGuidedTourDone('u1')).toBe(true);
    expect(isGuidedTourDone('u2')).toBe(false);
  });

  it('the first signed-in user inherits the old browser-wide flag, then it is cleared', () => {
    window.localStorage.setItem(LEGACY_TOUR_STORAGE_KEY, '1');
    expect(isGuidedTourDone('u1')).toBe(true);
    expect(window.localStorage.getItem('athena_guided_tour_done:u1')).toBe('1');
    expect(window.localStorage.getItem(LEGACY_TOUR_STORAGE_KEY)).toBeNull();
    expect(isGuidedTourDone('u2')).toBe(false);
  });

  it('signed out, the legacy key still works', () => {
    markGuidedTourDone(null);
    expect(isGuidedTourDone(null)).toBe(true);
  });
});
