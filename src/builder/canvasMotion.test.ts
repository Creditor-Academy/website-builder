import { describe, expect, it } from 'vitest';
import { motionProps, showProps } from './canvasMotion';

describe('canvas motion settings', () => {
  it('turns saved animation settings into the attributes the preview plays', () => {
    expect(motionProps({ entrance: 'Fade Up', hover: 'lift', scroll: 'float', duration: 900 })).toEqual({
      'data-ws-in': 'fade-up',
      'data-ws-ms': '900',
      'data-ws-ease': undefined,
      'data-ws-hover': 'lift',
      'data-ws-scroll': 'float',
    });
  });

  it('adds nothing for the default settings or unknown names', () => {
    const none = (props: Record<string, unknown>) => Object.values(props).every((value) => value === undefined);
    expect(none(motionProps({ duration: 300, easing: 'ease' }))).toBe(true);
    expect(none(motionProps({ entrance: 'explode', hover: 'x' }))).toBe(true);
    expect(none(motionProps(undefined))).toBe(true);
  });

  it('marks a section as a tab, pop-up or toggle only when it is set to one', () => {
    expect(showProps({ show: 'tab', showGroup: ' days ', showEvery: 5000 })).toEqual({
      'data-ws-show': 'tab',
      'data-ws-group': 'days',
      'data-ws-auto': '5000',
    });
    expect(showProps({})).toEqual({});
  });
});
