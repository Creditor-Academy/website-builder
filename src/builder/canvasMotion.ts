/**
 * Styles for initCanvasMotion. Twin of MOTION_CSS in the backend's canvas-motion.ts.
 */
export const CANVAS_MOTION_CSS = `
[data-ws-motion] [data-ws-in]:not([data-ws-in=count-up]):not([data-ws-seen]){opacity:0}
[data-ws-motion] :is(.cv-section,[data-canvas-kind=section]):not([data-ws-open]){overflow-x:clip}
[data-ws-off]{display:none!important}
[data-ws-hover]{transition:translate .28s ease,scale .28s ease,rotate .28s ease,filter .28s ease,box-shadow .28s ease,clip-path .5s ease}
[data-ws-tab]{cursor:pointer;transition:background-color .2s ease,color .2s ease}
[data-ws-tab][aria-current=true]{background-color:var(--ws-on-bg)!important;color:var(--ws-on-text)!important}
a[aria-expanded]::after{content:'+';margin-left:.7em;font-weight:400}
a[aria-expanded=true]::after{content:'\\2013'}
[data-ws-open]{display:grid!important;align-content:safe center;min-height:0!important;padding:0!important;position:fixed!important;inset:0!important;z-index:1000;width:100vw!important;max-width:none!important;height:100vh!important;height:100dvh!important;max-height:none!important;margin:0!important;border:0;overflow:auto!important;outline:none}
[data-ws-close]{position:fixed;top:18px;right:18px;width:48px;height:48px;border:0;border-radius:50%;background:#fff;color:#111;font:400 28px/1 sans-serif;cursor:pointer;box-shadow:0 4px 18px rgba(0,0,0,.25)}
[data-ws-close]:focus-visible,[data-ws-tab]:focus-visible{outline:3px solid currentColor;outline-offset:3px}
[data-ws-run]{display:inline-block;white-space:nowrap;will-change:transform}
[data-ws-scroll=marquee]{overflow:hidden;white-space:nowrap;-webkit-mask-image:linear-gradient(90deg,transparent,#000 5%,#000 95%,transparent);mask-image:linear-gradient(90deg,transparent,#000 5%,#000 95%,transparent)}
@media (prefers-reduced-motion:no-preference){
[data-ws-hover=lift]:is(:hover,:focus-visible){translate:0 -8px}
[data-ws-hover=grow]:is(:hover,:focus-visible){scale:1.06}
[data-ws-hover=tilt]:is(:hover,:focus-visible){rotate:-2.5deg;scale:1.03}
[data-ws-hover=glow]:is(:hover,:focus-visible){box-shadow:0 14px 40px -8px color-mix(in srgb,currentColor 55%,transparent)}
[data-ws-hover=zoom]{clip-path:inset(0 round var(--ws-r,0px))}
[data-ws-hover=zoom]:hover{scale:1.08;clip-path:inset(3.704% round var(--ws-r,0px))}
[data-ws-scroll=float]{animation:ws-float 5s ease-in-out infinite alternate}
[data-ws-scroll=pulse]{animation:ws-pulse 1.8s ease-in-out infinite alternate}
[data-ws-scroll=sway]{animation:ws-sway 3.4s ease-in-out infinite alternate}
[data-ws-scroll=spin]{animation:ws-spin 18s linear infinite}
[data-ws-scroll=kenburns]{animation:ws-kenburns 14s ease-in-out infinite alternate}
[data-ws-scroll]:is(:hover,:focus-visible){animation-play-state:paused}
}
@keyframes ws-float{from{translate:0 -8px}to{translate:0 10px}}
@keyframes ws-pulse{from{scale:1}to{scale:1.05}}
@keyframes ws-sway{from{rotate:-4deg}to{rotate:4deg}}
@keyframes ws-spin{to{rotate:360deg}}
@keyframes ws-kenburns{from{scale:1;clip-path:inset(0 round var(--ws-r,0px))}to{scale:1.14;clip-path:inset(6.14% round var(--ws-r,0px))}}
@media print{[data-ws-in]{opacity:1!important}}
`;

/** In the editor's preview a pop-up keeps the width of the device being previewed. */
export const CANVAS_MOTION_PREVIEW_CSS = `
#canvas-root [data-ws-open]{justify-content:center;grid-template-columns:minmax(0,1280px)}
#canvas-root[data-device=tablet] [data-ws-open]{inset:0 auto auto calc(50vw - 384px)!important;width:768px!important}
#canvas-root[data-device=mobile] [data-ws-open]{inset:0 auto auto calc(50vw - 195px)!important;width:390px!important}
`;

export const ENTRANCES: Array<[string, string]> = [
  ['fade-in', 'Fade in'], ['fade-up', 'Fade up'], ['fade-down', 'Fade down'],
  ['slide-left', 'Slide in from left'], ['slide-right', 'Slide in from right'],
  ['zoom-in', 'Zoom in'], ['pop', 'Pop'], ['reveal', 'Wipe across'], ['reveal-up', 'Wipe up'],
  ['words', 'Word by word'], ['count-up', 'Count up (numbers)'],
];
export const HOVERS: Array<[string, string]> = [
  ['lift', 'Lift'], ['grow', 'Grow'], ['tilt', 'Tilt'], ['glow', 'Glow'], ['zoom', 'Zoom inside'],
];
export const LOOPS: Array<[string, string]> = [
  ['float', 'Float'], ['pulse', 'Pulse'], ['sway', 'Sway'], ['spin', 'Spin'],
  ['kenburns', 'Slow zoom (pictures)'], ['marquee', 'Run across (text)'], ['parallax', 'Drift on scroll'],
];
export const SHOWS: Array<[string, string]> = [
  ['tab', 'Tab: one of a group'], ['popup', 'Pop-up'], ['toggle', 'Open and close'],
];

/** The value as the published page reads it: "Fade Up" and "fade_up" both mean fade-up. */
export const pickMotion = (value: unknown, allowed: Array<[string, string]>): string => {
  const key = String(value ?? '').trim().toLowerCase().replace(/[\s_]+/g, '-');
  return allowed.some(([name]) => name === key) ? key : '';
};

/** Attributes the runtime reads on an element. Same rules as motionAttrs in the backend. */
export const motionProps = (animation?: Record<string, any>): Record<string, string | undefined> => {
  const entrance = pickMotion(animation?.entrance, ENTRANCES);
  const ms = Math.min(5000, Math.max(0, Math.round(Number(animation?.duration) || 0)));
  return {
    'data-ws-in': entrance || undefined,
    'data-ws-ms': entrance && ms ? String(ms) : undefined,
    'data-ws-ease': (entrance && animation?.easing) || undefined,
    'data-ws-hover': pickMotion(animation?.hover, HOVERS) || undefined,
    'data-ws-scroll': pickMotion(animation?.scroll, LOOPS) || undefined,
  };
};

/** Attributes for a section that opens on a click. Same rules as showAttrs in the backend. */
export const showProps = (properties?: Record<string, any>): Record<string, string | undefined> => {
  const show = pickMotion(properties?.show, SHOWS);
  if (!show) return {};
  const every = Math.max(0, Math.round(Number(properties?.showEvery) || 0));
  return {
    'data-ws-show': show,
    'data-ws-group': String(properties?.showGroup ?? '').trim() || undefined,
    'data-ws-auto': every ? String(every) : undefined,
  };
};

/**
 * Plays the Animation settings saved on canvas nodes, and runs click-to-open sections.
 *
 * The same code runs in two places: here for the editor's preview, and as a plain
 * script on published pages (website-builder-backend/src/services/canvas-motion.ts).
 * Everything is driven by data-ws-* attributes, so edits to text, pictures or links
 * never touch it. With no script, or with reduced motion on, the page is simply still
 * and complete.
 */
export function initCanvasMotion(root: any, options?: { still?: boolean }): () => void {
  const doc = root.ownerDocument || root;
  const win = doc.defaultView;
  const undo: Array<() => void> = [];
  const still = Boolean(options && options.still) || !win.matchMedia || win.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const all = (selector: string, from?: any): any[] => Array.prototype.slice.call((from || root).querySelectorAll(selector));
  const slug = (value: string) => String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  const on = (target: any, type: string, handler: any, opts?: any) => {
    target.addEventListener(type, handler, opts);
    undo.push(() => target.removeEventListener(type, handler, opts));
  };
  const set = (el: any, name: string, value: string) => {
    if (!el.hasAttribute(name)) undo.push(() => el.removeAttribute(name));
    el.setAttribute(name, value);
  };
  // On a published page the node is the element itself; in the editor it is a frame around it.
  const inner = (el: any): any => {
    const content = el.querySelector(':scope > [data-canvas-content]');
    return (content && content.firstElementChild) || el;
  };
  const ease = 'cubic-bezier(.2,.7,.2,1)';
  const play = (el: any, frames: any[], timing: any): any => {
    try {
      return el.animate(frames, timing);
    } catch (error) {
      try {
        return el.animate(frames, { ...timing, easing: ease });
      } catch (again) {
        return null;
      }
    }
  };

  /* ---------- entrances ---------- */

  const FROM: Record<string, any> = {
    'fade-in': { opacity: 0 },
    'fade-up': { opacity: 0, translate: '0 44px' },
    'fade-down': { opacity: 0, translate: '0 -44px' },
    'slide-left': { opacity: 0, translate: '-72px 0' },
    'slide-right': { opacity: 0, translate: '72px 0' },
    'zoom-in': { opacity: 0, scale: '.86' },
    pop: { opacity: 0, scale: '.5', rotate: '-8deg' },
    reveal: { clipPath: 'inset(0 100% 0 0)' },
    'reveal-up': { clipPath: 'inset(100% 0 0 0)' },
  };
  const TO: Record<string, any> = {
    opacity: 1,
    translate: '0 0',
    scale: '1',
    rotate: '0deg',
    clipPath: 'inset(0 0 0 0)',
  };

  const textNodes = (el: any): any[] => {
    const walker = doc.createTreeWalker(el, 4);
    const found: any[] = [];
    while (walker.nextNode()) if (walker.currentNode.nodeValue.trim()) found.push(walker.currentNode);
    return found;
  };

  const riseWords = (el: any, duration: number, delay: number) => {
    const target = inner(el);
    const html = target.innerHTML;
    const words: any[] = [];
    textNodes(target).forEach((node) => {
      const part = doc.createDocumentFragment();
      node.nodeValue.split(/(\s+)/).forEach((word: string) => {
        if (!word.trim()) {
          part.appendChild(doc.createTextNode(word));
          return;
        }
        const span = doc.createElement('span');
        span.style.display = 'inline-block';
        span.textContent = word;
        words.push(span);
        part.appendChild(span);
      });
      node.parentNode.replaceChild(part, node);
    });
    const step = Math.min(90, 700 / Math.max(1, words.length));
    let last: any = null;
    words.forEach((word, index) => {
      last = play(word, [{ opacity: 0, translate: '0 .7em' }, { opacity: 1, translate: '0 0' }], {
        duration, delay: delay + index * step, easing: ease, fill: 'backwards',
      });
    });
    const restore = () => {
      if (words.length && target.contains(words[0])) target.innerHTML = html;
    };
    if (last) last.onfinish = restore;
    undo.push(restore);
  };

  const countUp = (el: any, duration: number, delay: number) => {
    const node = textNodes(inner(el)).filter((item) => /\d/.test(item.nodeValue))[0];
    if (!node) return;
    const original = node.nodeValue;
    const match = original.match(/\d[\d,]*(\.\d+)?/);
    const end = parseFloat(match[0].replace(/,/g, ''));
    const decimals = (match[1] || '.').length - 1;
    const commas = match[0].indexOf(',') > 0;
    const start = win.performance.now() + delay;
    let frame = 0;
    const tick = (now: number) => {
      const progress = Math.min(1, Math.max(0, (now - start) / duration));
      if (progress >= 1) {
        node.nodeValue = original;
        return;
      }
      const value = (end * (1 - Math.pow(1 - progress, 3))).toFixed(decimals);
      node.nodeValue = original.replace(match[0], commas ? value.replace(/\B(?=(\d{3})+(?!\d))/g, ',') : value);
      frame = win.requestAnimationFrame(tick);
    };
    tick(win.performance.now());
    undo.push(() => {
      win.cancelAnimationFrame(frame);
      node.nodeValue = original;
    });
  };

  const enter = (el: any, order: number) => {
    if (el.hasAttribute('data-ws-seen')) return;
    set(el, 'data-ws-seen', '');
    const kind = el.getAttribute('data-ws-in');
    const duration = Number(el.getAttribute('data-ws-ms')) || 700;
    const delay = Math.min(order, 9) * 90;
    if (kind === 'count-up') {
      countUp(el, Math.max(duration, 1200), delay);
    } else if (kind === 'words') {
      riseWords(el, duration, delay);
    } else {
      const from = FROM[kind] || FROM['fade-in'];
      const to: any = {};
      Object.keys(from).forEach((key) => { to[key] = TO[key]; });
      play(el, [from, to], { duration, delay, easing: el.getAttribute('data-ws-ease') || ease, fill: 'backwards' });
    }
  };

  if (!still) {
    set(doc.documentElement, 'data-ws-motion', '');
    const waiting = all('[data-ws-in]');
    if (win.IntersectionObserver) {
      const watcher = new win.IntersectionObserver((entries: any[]) => {
        entries.filter((entry) => entry.isIntersecting).forEach((entry, order) => enter(entry.target, order));
      }, { rootMargin: '0px 0px -6% 0px' });
      waiting.forEach((el) => watcher.observe(el));
      undo.push(() => watcher.disconnect());
    } else {
      waiting.forEach(enter);
    }
  }

  /* ---------- movement that keeps going ---------- */

  all('[data-ws-hover=zoom],[data-ws-scroll=kenburns]').forEach((el) => {
    el.style.setProperty('--ws-r', win.getComputedStyle(inner(el)).borderTopLeftRadius || '0px');
  });

  if (!still) {
    all('[data-ws-scroll=marquee]').forEach((el) => {
      const target = inner(el);
      const html = target.innerHTML;
      const width = Math.max(1, target.scrollWidth);
      const unit = '<span style="padding-right:1.2em">' + html + '</span>';
      const repeat = Math.max(1, Math.ceil((target.clientWidth || 1) / width)) + 1;
      let half = '';
      for (let index = 0; index < repeat; index += 1) half += unit;
      target.innerHTML = '<span data-ws-run>' + half + '<span aria-hidden="true">' + half + '</span></span>';
      const run = target.firstElementChild;
      const move = play(run, [{ transform: 'translateX(0)' }, { transform: 'translateX(-50%)' }], {
        duration: Math.max(8000, (run.scrollWidth / 2) * 18), iterations: Infinity,
      });
      const pause = () => move && move.pause();
      const resume = () => move && move.play();
      on(el, 'pointerenter', pause);
      on(el, 'pointerleave', resume);
      undo.push(() => {
        if (target.contains(run)) target.innerHTML = html;
      });
    });

    const drifting = all('[data-ws-scroll=parallax]');
    if (drifting.length) {
      let queued = false;
      const drift = () => {
        queued = false;
        drifting.forEach((el) => {
          const box = el.parentElement.getBoundingClientRect();
          if (box.bottom < -200 || box.top > win.innerHeight + 200) return;
          const from = (box.top + box.height / 2 - win.innerHeight / 2) / win.innerHeight;
          el.style.translate = '0 ' + Math.round(Math.max(-1, Math.min(1, from)) * 60) + 'px';
        });
      };
      const queue = () => {
        if (!queued) {
          queued = true;
          win.requestAnimationFrame(drift);
        }
      };
      on(win, 'scroll', queue, { passive: true, capture: true });
      drift();
      undo.push(() => drifting.forEach((el) => { el.style.translate = ''; }));
    }
  }

  /* ---------- sections that open on a click ---------- */

  const nameOf = (section: any) => section.id || slug(section.getAttribute('data-canvas-name'));
  const panels: any[] = all('[data-ws-show]').map((el) => ({
    el,
    id: nameOf(el),
    show: el.getAttribute('data-ws-show'),
    group: el.getAttribute('data-ws-group') || el.getAttribute('data-ws-show'),
  }));
  const panelFor = (hash: string) => panels.filter((panel) => panel.id === hash)[0];
  const linkTo = (link: any) => {
    const href = link.getAttribute('href') || '';
    const at = href.indexOf('#');
    return at < 0 ? '' : decodeURIComponent(href.slice(at + 1)).toLowerCase();
  };
  const linksTo = (panel: any) => all('a[href*="#"]').filter((link) => linkTo(link) === panel.id);
  // Buttons outside the group are its tabs. Buttons inside a panel are its next and back links.
  const isTab = (link: any, panel: any) => {
    const home = link.closest('[data-ws-show]');
    return Boolean(link.closest('[data-canvas-kind=element],.cv-button'))
      && !(home && panels.some((item) => item.el === home && item.group === panel.group));
  };
  const hide = (panel: any, hidden: boolean) => {
    if (hidden) {
      set(panel.el, 'data-ws-off', '');
      all('[data-ws-seen]', panel.el).forEach((el) => el.removeAttribute('data-ws-seen'));
    } else {
      panel.el.removeAttribute('data-ws-off');
    }
  };
  const mark = (panel: any, open: boolean) => {
    linksTo(panel).forEach((link) => {
      if (panel.show === 'popup') set(link, 'aria-haspopup', 'dialog');
      else if (panel.show === 'toggle') set(link, 'aria-expanded', String(open));
      else if (isTab(link, panel)) {
        set(link, 'data-ws-tab', '');
        if (open) set(link, 'aria-current', 'true');
        else link.removeAttribute('aria-current');
      }
    });
  };
  const clearBehind = (el: any): string => {
    for (let node = el.parentElement; node; node = node.parentElement) {
      const color = win.getComputedStyle(node).backgroundColor;
      if (color && color !== 'transparent' && !/,\s*0\)$/.test(color)) return color;
    }
    return '#ffffff';
  };

  const openPopup = (panel: any) => {
    const el = panel.el;
    const back = doc.activeElement;
    el.removeAttribute('data-ws-off');
    set(el, 'data-ws-open', '');
    set(el, 'role', 'dialog');
    set(el, 'aria-modal', 'true');
    set(el, 'aria-label', el.getAttribute('data-ws-label') || panel.id.replace(/-/g, ' '));
    set(el, 'tabindex', '-1');
    if (el.showPopover) {
      set(el, 'popover', 'manual');
      el.showPopover();
    }
    const close = doc.createElement('button');
    close.type = 'button';
    close.setAttribute('data-ws-close', '');
    close.setAttribute('aria-label', 'Close');
    close.textContent = '\u00d7';
    el.appendChild(close);
    const scroll = doc.documentElement.style.overflow;
    doc.documentElement.style.overflow = 'hidden';
    const shut = () => {
      doc.removeEventListener('keydown', keys, true);
      if (!close.isConnected) return;
      close.remove();
      doc.documentElement.style.overflow = scroll;
      if (el.hidePopover && el.hasAttribute('popover')) el.hidePopover();
      el.removeAttribute('popover');
      el.removeAttribute('data-ws-open');
      hide(panel, true);
      if (back && back.focus) back.focus({ preventScroll: true });
    };
    const keys = (event: any) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        shut();
      } else if (event.key === 'Tab') {
        const stops = all('a[href],button,input,textarea,select', el).filter((item) => item.offsetParent !== null || item === close);
        const first = stops[0];
        const last = stops[stops.length - 1];
        if (event.shiftKey && (doc.activeElement === first || doc.activeElement === el)) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && doc.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    doc.addEventListener('keydown', keys, true);
    close.addEventListener('click', shut);
    el.onclick = (event: any) => {
      if (!event.target.closest('.cv-el,[data-canvas-kind=element]')) shut();
      else {
        const link = event.target.closest('a[href]');
        if (link && linkTo(link) && linkTo(link) !== panel.id) shut();
      }
    };
    undo.push(shut);
    undo.push(() => { el.onclick = null; });
    close.focus({ preventScroll: true });
  };

  const openTab = (panel: any, follow: boolean) => {
    panels.filter((item) => item.show === 'tab' && item.group === panel.group).forEach((item) => {
      hide(item, item !== panel);
      mark(item, item === panel);
    });
    if (follow) {
      const top = panel.el.getBoundingClientRect().top;
      if (top < 0 || top > win.innerHeight * 0.75) panel.el.scrollIntoView({ block: top < 0 ? 'start' : 'center', behavior: still ? 'auto' : 'smooth' });
    }
  };

  const open = (panel: any, byLink: boolean) => {
    if (panel.show === 'popup') {
      if (!panel.el.hasAttribute('data-ws-open')) openPopup(panel);
    } else if (panel.show === 'toggle') {
      const closed = panel.el.hasAttribute('data-ws-off');
      hide(panel, !closed);
      mark(panel, closed);
      if (closed && !still) {
        play(panel.el, [{ opacity: 0, translate: '0 -16px' }, { opacity: 1, translate: '0 0' }], { duration: 320, easing: ease });
      }
    } else {
      openTab(panel, byLink);
    }
  };

  const groups: Record<string, any[]> = {};
  panels.forEach((panel) => {
    if (panel.show !== 'tab') {
      hide(panel, true);
      mark(panel, false);
      return;
    }
    (groups[panel.group] = groups[panel.group] || []).push(panel);
  });
  // A tab takes its colours from the button, so a recoloured button still shows which tab is open.
  Object.keys(groups).forEach((name) => {
    groups[name].forEach((panel) => linksTo(panel).filter((link) => isTab(link, panel)).forEach((link) => {
      const look = win.getComputedStyle(link);
      const own = look.backgroundColor;
      const clear = !own || own === 'transparent' || /,\s*0\)$/.test(own);
      link.style.setProperty('--ws-on-bg', look.color);
      link.style.setProperty('--ws-on-text', clear ? clearBehind(link) : own);
    }));
    openTab(groups[name][0], false);

    const every = Number(groups[name][0].el.getAttribute('data-ws-auto')) || 0;
    if (every && !still && groups[name].length > 1) {
      let paused = false;
      const pause = () => { paused = true; };
      const resume = () => { paused = false; };
      groups[name].forEach((panel) => {
        on(panel.el, 'pointerenter', pause);
        on(panel.el, 'pointerleave', resume);
        on(panel.el, 'focusin', pause);
        on(panel.el, 'focusout', resume);
      });
      const timer = win.setInterval(() => {
        if (paused || doc.hidden) return;
        const now = groups[name].findIndex((panel) => !panel.el.hasAttribute('data-ws-off'));
        openTab(groups[name][(now + 1) % groups[name].length], false);
      }, Math.max(3000, every));
      const stop = () => win.clearInterval(timer);
      groups[name].forEach((panel) => { panel.stop = stop; });
      undo.push(stop);
    }
  });

  if (panels.length) {
    on(root, 'click', (event: any) => {
      const link = event.target.closest && event.target.closest('a[href*="#"]');
      const panel = link && panelFor(linkTo(link));
      if (!panel) return;
      event.preventDefault();
      if (panel.stop) panel.stop();
      open(panel, true);
    });
    const fromAddress = () => {
      const panel = panelFor(decodeURIComponent(win.location.hash.slice(1)).toLowerCase());
      if (panel) open(panel, true);
    };
    on(win, 'hashchange', fromAddress);
    if (win.location.hash) fromAddress();
  }

  return () => {
    undo.reverse().forEach((step) => step());
    all('[data-ws-off]').forEach((el) => el.removeAttribute('data-ws-off'));
  };
}
