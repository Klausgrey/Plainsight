// Full-screen transitions between story screens. A layer in the next screen's colour
// covers the stage (expanding out of the button you pressed, a circle from where you
// tapped, a wipe, blinds or a split), the screen swaps underneath, then the layer is
// dropped. Since the stage is already the same colour by then, nothing flashes.
import gsap from 'gsap';
import { reducedMotion } from './fx';

export type TransitionKind = 'expand' | 'circle' | 'wipe' | 'blinds' | 'split';
export const ROTATION: TransitionKind[] = ['circle', 'wipe', 'blinds', 'split'];

export interface Origin {
  x: number;
  y: number;
  /** The pressed button, for 'expand'. */
  rect?: DOMRect;
  /** Its colour, so the expansion starts as the button. */
  color?: string;
}

const layer = (stage: HTMLElement, css: Partial<CSSStyleDeclaration>) => {
  const el = document.createElement('div');
  Object.assign(el.style, { position: 'absolute', zIndex: '30', pointerEvents: 'none', willChange: 'transform, clip-path' }, css);
  stage.appendChild(el);
  return el;
};

/**
 * Covers the stage in `color`, calls `swap` once it is covered, and resolves when done.
 * `accent` paints a leading edge for wipes and blinds.
 */
export function playTransition(
  stage: HTMLElement,
  kind: TransitionKind,
  color: string,
  accent: string,
  origin: Origin | null,
  swap: () => void,
  /** 1 going forward, -1 going back: wipes and blinds run the other way. */
  dir: 1 | -1 = 1,
): void {
  // Hidden tab or reduced motion: no animation frames will run, so swap straight away.
  if (document.hidden || reducedMotion()) {
    swap();
    return;
  }

  // Going back always reads as backwards: one reversed wipe, whatever the forward kind was.
  // (Circle, expand and split grow from the button, which feels like moving forward.)
  if (dir < 0) kind = 'wipe';

  const box = stage.getBoundingClientRect();
  const ox = origin ? origin.x - box.left : box.width / 2;
  const oy = origin ? origin.y - box.top : box.height / 2;
  const layers: HTMLElement[] = [];
  const done = () => {
    swap();
    // Let React paint the new screen under the layer, then drop it.
    requestAnimationFrame(() => requestAnimationFrame(() => layers.forEach((l) => l.remove())));
  };
  const tl = gsap.timeline({ onComplete: done });

  switch (kind) {
    case 'expand': {
      // The button grows out into the whole screen: squash, stretch, fill.
      const r = origin?.rect;
      const start = r
        ? { left: r.left - box.left, top: r.top - box.top, width: r.width, height: r.height }
        : { left: ox - 28, top: oy - 28, width: 56, height: 56 };
      // A full-screen layer clipped to the button's shape, so only clip-path animates
      // (no layout work per frame). Insets are top, right, bottom, left.
      const T = start.top, L = start.left;
      const R = box.width - (start.left + start.width), B = box.height - (start.top + start.height);
      const rad = Math.min(start.height / 2, 28);
      const dx = start.width * 0.03, dy = start.height * 0.06;
      const clip = (t: number, r: number, b: number, l: number, round: number) => `inset(${t}px ${r}px ${b}px ${l}px round ${round}px)`;
      const el = layer(stage, { inset: '0', background: origin?.color ?? accent, clipPath: clip(T, R, B, L, rad) });
      layers.push(el);
      tl.to(el, {
        keyframes: [
          { clipPath: clip(T - dy, R + dx, B - dy, L + dx, rad), duration: 0.12, ease: 'power2.out' }, // squash
          { clipPath: clip(T - 40, R, B, L, rad), duration: 0.14, ease: 'power2.in' },                // stretch up
          { clipPath: clip(0, 0, 0, 0, 0), duration: 0.6, ease: 'expo.inOut' },                       // fill
        ],
      });
      tl.to(el, { backgroundColor: color, duration: 0.35, ease: 'none' }, '-=0.35');
      break;
    }
    case 'circle': {
      const rMax = Math.hypot(Math.max(ox, box.width - ox), Math.max(oy, box.height - oy));
      const ring = layer(stage, { inset: '0', background: accent, clipPath: `circle(0px at ${ox}px ${oy}px)` });
      const fill = layer(stage, { inset: '0', background: color, clipPath: `circle(0px at ${ox}px ${oy}px)` });
      layers.push(ring, fill);
      tl.to(ring, { clipPath: `circle(${rMax}px at ${ox}px ${oy}px)`, duration: 0.6, ease: 'power3.inOut' });
      tl.to(fill, { clipPath: `circle(${rMax}px at ${ox}px ${oy}px)`, duration: 0.6, ease: 'power3.inOut' }, 0.1);
      break;
    }
    case 'wipe': {
      // Left to right, with a coloured leading edge.
      // Forward wipes left to right, back wipes right to left.
      const from = dir > 0 ? 'inset(0% 100% 0% 0%)' : 'inset(0% 0% 0% 100%)';
      const to = 'inset(0% 0% 0% 0%)';
      const edge = layer(stage, { inset: '0', background: accent, clipPath: from });
      const fill = layer(stage, { inset: '0', background: color, clipPath: from });
      layers.push(edge, fill);
      tl.to(edge, { clipPath: to, duration: 0.5, ease: 'power4.inOut' });
      tl.to(fill, { clipPath: to, duration: 0.5, ease: 'power4.inOut' }, 0.12);
      break;
    }
    case 'blinds': {
      const n = box.width > 700 ? 8 : 6;
      for (let i = 0; i < n; i++) {
        const side = (i % 2 === 0) === dir > 0 ? 'left center' : 'right center';
        const bar = layer(stage, {
          left: '0', right: '0', top: `${(i * 100) / n}%`, height: `${100 / n + 0.5}%`,
          background: color, transformOrigin: side, transform: 'scaleX(0)',
        });
        const lip = layer(stage, {
          left: '0', right: '0', top: `${(i * 100) / n}%`, height: `${100 / n + 0.5}%`,
          background: accent, transformOrigin: side, transform: 'scaleX(0)', zIndex: '29',
        });
        layers.push(lip, bar);
        tl.to(lip, { scaleX: 1, duration: 0.45, ease: 'power3.inOut' }, i * 0.05);
        tl.to(bar, { scaleX: 1, duration: 0.45, ease: 'power3.inOut' }, i * 0.05 + 0.08);
      }
      break;
    }
    case 'split': {
      const top = layer(stage, { left: '0', right: '0', top: '0', height: '50.5%', background: color, transform: 'translateY(-100%)' });
      const bot = layer(stage, { left: '0', right: '0', bottom: '0', height: '50.5%', background: color, transform: 'translateY(100%)' });
      const seam = layer(stage, { left: '0', right: '0', top: 'calc(50% - 3px)', height: '6px', background: accent, transform: 'scaleX(0)', zIndex: '31' });
      layers.push(top, bot, seam);
      tl.to([top, bot], { y: 0, yPercent: 0, duration: 0.55, ease: 'expo.inOut' });
      tl.to(seam, { keyframes: [{ scaleX: 1, duration: 0.25, ease: 'power2.out' }, { autoAlpha: 0, duration: 0.15 }] }, 0.4);
      break;
    }
  }
}
