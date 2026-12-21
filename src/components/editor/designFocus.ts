/**
 * WS-QA-11 (WS-023): the toolbar's Switch Palette and Global FX buttons both opened the
 * whole Design panel at its top, so they looked like the same button. The toolbar now asks
 * for one part of the Design panel, and the panel shows only that part until the user
 * chooses "All design settings".
 *
 * The request is kept here as well as sent as an event, because the Design panel may not
 * be mounted yet when the button is pressed (it mounts when the left tab switches to it).
 */
export type DesignSection = 'palettes' | 'fx';

export const DESIGN_FOCUS_EVENT = 'webstudio:focus-design-section';

let pending: DesignSection | null = null;

export function requestDesignSection(section: DesignSection): void {
  pending = section;
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent<DesignSection>(DESIGN_FOCUS_EVENT, { detail: section }));
  }
}

/** A request made before the Design panel mounted, if any. Does not clear it. */
export function peekPendingDesignSection(): DesignSection | null {
  return pending;
}

export function clearPendingDesignSection(): void {
  pending = null;
}
