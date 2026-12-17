import { getStoredUserId } from '@/lib/builderStorage';

/**
 * WS-016: the guided tour shows once per signed-in user and, once dismissed or
 * finished, never comes back on its own (Start Tour still opens it).
 *
 * Before this, one browser-wide key was used, so a second account on the same
 * browser never saw the tour. The legacy key is still read: the first signed-in
 * user who loads it inherits it, and it is then removed.
 */
export const LEGACY_TOUR_STORAGE_KEY = 'athena_guided_tour_done';

export function guidedTourStorageKey(userId: string | null | undefined): string {
  return userId ? `${LEGACY_TOUR_STORAGE_KEY}:${userId}` : LEGACY_TOUR_STORAGE_KEY;
}

function storage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage ?? null : null;
  } catch {
    return null;
  }
}

export function isGuidedTourDone(userId: string | null | undefined = getStoredUserId()): boolean {
  const store = storage();
  if (!store) return false;
  try {
    const key = guidedTourStorageKey(userId);
    if (store.getItem(key) === '1') return true;
    if (userId && store.getItem(LEGACY_TOUR_STORAGE_KEY) === '1') {
      store.setItem(key, '1');
      store.removeItem(LEGACY_TOUR_STORAGE_KEY);
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function markGuidedTourDone(userId: string | null | undefined = getStoredUserId()): void {
  const store = storage();
  if (!store) return;
  try {
    store.setItem(guidedTourStorageKey(userId), '1');
  } catch {
    // ignore storage quota / private-mode errors
  }
}
