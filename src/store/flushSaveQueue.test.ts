import { beforeEach, describe, expect, it, vi } from 'vitest';

const updateWebsiteMock = vi.fn();

vi.mock('@/lib/localMode', () => ({
  USE_WEBSITE_API: true,
  IS_LOCAL_MODE: false,
}));

vi.mock('@/api/website', () => ({
  default: {
    updateWebsite: (...args: unknown[]) => updateWebsiteMock(...args),
  },
}));

import useBuilderStore from './useBuilderStore';

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('flushSaveActiveWebsite concurrency', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useBuilderStore.setState({
      websites: [
        {
          id: 'site-queue-1',
          name: 'Queue Site',
          status: 'Draft',
          lastEdited: new Date().toISOString(),
          pages: [],
          activePageId: null,
          revision: 1,
        } as any,
      ],
      activeWebsiteId: 'site-queue-1',
      activePageId: null,
      templateEditor: null,
    });
  });

  it('awaits the queued save promise when a flush arrives while a save is in flight and another is queued', async () => {
    const save1 = deferred<any>();
    const save2 = deferred<any>();
    updateWebsiteMock
      .mockReturnValueOnce(save1.promise)
      .mockReturnValueOnce(save2.promise);

    // 1. Start in-flight save A
    const flushA = useBuilderStore.getState().flushSaveActiveWebsite();
    // 2. Queue save B while A is in flight
    const flushB = useBuilderStore.getState().flushSaveActiveWebsite();
    // 3. Flush C arrives while A is in flight and B is already queued
    let flushCResolved = false;
    const flushC = useBuilderStore.getState().flushSaveActiveWebsite().then(() => {
      flushCResolved = true;
    });

    await vi.waitFor(() => {
      expect(updateWebsiteMock).toHaveBeenCalledTimes(1);
    });
    expect(flushCResolved).toBe(false);

    // Finish A: B should start, but C must NOT resolve yet because B is still running
    save1.resolve({ data: { data: { website: { revision: 2 } } } });
    await flushA;
    await vi.waitFor(() => {
      expect(updateWebsiteMock).toHaveBeenCalledTimes(2);
    });
    expect(flushCResolved).toBe(false);

    // Finish B: now both B and C should resolve, with no redundant 3rd save
    save2.resolve({ data: { data: { website: { revision: 3 } } } });
    await Promise.all([flushB, flushC]);

    expect(flushCResolved).toBe(true);
    expect(updateWebsiteMock).toHaveBeenCalledTimes(2);
    expect(useBuilderStore.getState().websites[0].revision).toBe(3);
  });
});
