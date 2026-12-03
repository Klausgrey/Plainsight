// The design's motion system: mark elements with data-fx="up|left|right|slam|pop|flip|growx|
// popkids|upkids|growykids|draw|stamp|count|burst|cycle" (plus optional data-at, data-dur,
// data-ease) and data-loop="flicker|spin|tape|dots". enterScreen() builds one GSAP timeline
// from those marks, in document order.
import gsap from 'gsap';
import { fmtInt } from './format';

export const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/** A short buzz on phones that support it (Android). Never with reduced motion. */
export function buzz(pattern: number | number[]) {
  if (reducedMotion()) return;
  try { navigator.vibrate?.(pattern); } catch { /* not allowed before a user gesture */ }
}

type Fmt = (v: number) => string;
const FORMATS: Record<string, Fmt> = {
  int: (v) => fmtInt(v),
  usd: (v) => `${v < 0 ? '-' : ''}$${fmtInt(Math.abs(v))}`,
  pct: (v) => fmtInt(v),
  usds: (v) => `${v < 0 ? '-' : '+'}$${fmtInt(Math.abs(v))}`,
};

// Runs inside a gsap.context, so kill() reverts every inline style it set. That keeps
// React StrictMode's double effect (and fast back/next taps) from leaving elements hidden.
export function enterScreen(scr: HTMLElement, footer?: HTMLElement | null) {
  let tl!: gsap.core.Timeline;
  const ctx = gsap.context(() => {
    tl = build(scr, footer);
  }, scr);
  return {
    tl,
    kill() {
      ctx.revert();
    },
  };
}

function build(scr: HTMLElement, footer?: HTMLElement | null) {
  const R = gsap.utils.random;
  const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
  const loops: gsap.core.Animation[] = [];
  const els = Array.from(scr.querySelectorAll<HTMLElement>('[data-fx]'));

  els.forEach((el, k) => {
    const fx = el.dataset.fx;
    const a = el.dataset.at;
    const pos: gsap.Position = a == null ? (k ? '<0.1' : 0.05) : a !== '' && !isNaN(Number(a)) ? Number(a) : a;
    const o = (v: gsap.TweenVars) => {
      if (el.dataset.dur) v.duration = Number(el.dataset.dur);
      if (el.dataset.ease) v.ease = el.dataset.ease;
      return v;
    };
    switch (fx) {
      case 'up': tl.from(el, o({ y: 36, autoAlpha: 0, duration: 0.5 }), pos); break;
      case 'left': tl.from(el, o({ x: -420, autoAlpha: 0, duration: 0.6 }), pos); break;
      case 'right': tl.from(el, o({ x: 420, autoAlpha: 0, duration: 0.6 }), pos); break;
      case 'slam': tl.from(el, o({ scale: 2.6, autoAlpha: 0, transformOrigin: '50% 50%', duration: 0.6, ease: 'back.out(2)' }), pos); break;
      case 'pop': tl.from(el, o({ scale: 0.3, autoAlpha: 0, transformOrigin: '50% 50%', duration: 0.45, ease: 'back.out(2.4)' }), pos); break;
      case 'flip': tl.from(el, o({ rotationY: -100, transformPerspective: 900, autoAlpha: 0, duration: 0.9, ease: 'back.out(1.4)' }), pos); break;
      case 'growx': tl.from(el, o({ scaleX: 0, transformOrigin: 'left center', duration: 0.8 }), pos); break;
      case 'popkids': tl.from(el.children, o({ scale: 0.5, autoAlpha: 0, duration: 0.4, stagger: 0.08, ease: 'back.out(2)' }), pos); break;
      case 'upkids': tl.from(el.children, o({ y: 40, autoAlpha: 0, duration: 0.5, stagger: 0.2 }), pos); break;
      case 'growykids': tl.from(el.children, o({ scaleY: 0, transformOrigin: 'bottom center', duration: 0.6, stagger: 0.05 }), pos); break;
      case 'draw': {
        const len = (el as unknown as SVGGeometryElement).getTotalLength?.() ?? 600;
        tl.fromTo(el, { strokeDasharray: len, strokeDashoffset: len }, o({ strokeDashoffset: 0, duration: 1.8, ease: 'power2.inOut' }), pos);
        break;
      }
      case 'stamp': {
        // Slams down from above the screen, then the whole screen shakes.
        const sub = gsap.timeline();
        sub.set(el, { scale: 4, rotation: -40, autoAlpha: 0, transformOrigin: '50% 50%' });
        sub.to(el, {
          keyframes: [
            { scale: 0.9, rotation: 4, autoAlpha: 1, duration: 0.32, ease: 'power4.in', onComplete: () => buzz(28) },
            { scale: 1.06, rotation: -2, duration: 0.1 },
            { scale: 1, rotation: 0, duration: 0.2, ease: 'back.out(3)', clearProps: 'rotation' },
          ],
        });
        tl.add(sub, pos);
        tl.fromTo(scr, { x: -14 }, { x: 0, duration: 0.6, ease: 'elastic.out(1, 0.25)' }, '>-0.25');
        break;
      }
      case 'count': {
        const to = Number(el.dataset.to) || 0;
        const fmt = FORMATS[el.dataset.format || 'int'] ?? FORMATS.int;
        const c = { v: 0 };
        // Equal-width digits, and the box is sized by an invisible copy of the final value,
        // so the number never shudders or pushes the text next to it while it counts.
        const final = fmt(to);
        el.setAttribute('aria-label', final);
        el.style.display = 'inline-grid';
        el.style.fontVariantNumeric = 'tabular-nums';
        el.innerHTML = '';
        const ghost = document.createElement('span');
        ghost.textContent = final;
        ghost.style.cssText = 'grid-area:1/1;visibility:hidden';
        const live = document.createElement('span');
        live.style.cssText = 'grid-area:1/1';
        live.setAttribute('aria-hidden', 'true');
        live.textContent = fmt(0);
        el.append(ghost, live);
        tl.to(c, o({
          v: to, duration: 1.5, ease: 'power2.out',
          onUpdate: () => { live.textContent = fmt(c.v); },
          // Lands with a small punch so the final number registers.
          onComplete: () => { gsap.fromTo(el, { scale: 1.12 }, { scale: 1, duration: 0.45, ease: 'back.out(3)', transformOrigin: '0% 70%' }); },
        }), pos);
        break;
      }
      case 'burst':
        tl.fromTo(
          el.children,
          { x: 0, y: 0, scale: 0, rotation: 0, autoAlpha: 1 },
          o({ x: () => R(-190, 190), y: () => R(-420, 140), rotation: () => R(-540, 540), scale: () => R(0.6, 1.3), duration: 1.4, stagger: 0.006 }),
          pos,
        );
        break;
      case 'chars': {
        // Letters fly in from the left, one after another.
        const chars = splitChars(el);
        tl.from(chars, o({ x: -48, rotation: -12, autoAlpha: 0, duration: 0.5, stagger: 0.028, ease: 'back.out(2)' }), pos);
        break;
      }
      case 'sweep':
        // Revealed left to right, like a highlighter.
        tl.fromTo(el, { clipPath: 'inset(0 100% 0 0)' }, o({ clipPath: 'inset(0 0% 0 0)', duration: 0.7, ease: 'power3.inOut' }), pos);
        break;
      case 'zoomin': {
        // A picture that starts filling the screen and lands in its spot.
        const sub = gsap.timeline();
        sub.set(el, { scale: 7, autoAlpha: 0, transformOrigin: '50% 50%' });
        sub.to(el, {
          keyframes: [
            { scale: 0.86, autoAlpha: 1, duration: 0.5, ease: 'power4.out' },
            { scale: 1.08, duration: 0.16, ease: 'power1.out' },
            { scale: 1, duration: 0.22, ease: 'back.out(3)' },
          ],
        });
        tl.add(sub, pos);
        break;
      }
      case 'shine':
        // A gloss sweeps across the card once everything has landed: the "it's done, look" beat.
        tl.fromTo(el, { xPercent: -200, autoAlpha: 1 }, o({ xPercent: 420, duration: 0.9, ease: 'power2.inOut' }), pos);
        tl.set(el, { autoAlpha: 0 });
        break;
      case 'cycle': {
        const kids = Array.from(el.children);
        gsap.set(kids, { autoAlpha: 0 });
        const cyc = gsap.timeline({ repeat: -1 });
        kids.forEach((c) => {
          cyc.fromTo(c, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.25 });
          cyc.to(c, { autoAlpha: 0, y: -10, duration: 0.2 }, '+=1.6');
        });
        loops.push(cyc);
        break;
      }
    }
  });

  scr.querySelectorAll<HTMLElement>('[data-loop]').forEach((el) => {
    const l = el.dataset.loop;
    if (l === 'flicker') loops.push(gsap.to(el, { scaleY: 1.15, scaleX: 0.92, rotation: 4, transformOrigin: '50% 100%', duration: 0.4, repeat: -1, yoyo: true, ease: 'sine.inOut' }));
    if (l === 'spin') loops.push(gsap.to(el, { rotation: 360, transformOrigin: '50% 50%', duration: 1, repeat: -1, ease: 'none' }));
    if (l === 'tape') loops.push(gsap.to(el, { xPercent: -50, duration: 9, repeat: -1, ease: 'none' }));
    // A soft ring that keeps pulling the eye to the main action, starting after the reveal.
    if (l === 'pulse') loops.push(gsap.fromTo(el, { boxShadow: '0 0 0 0 rgba(198,255,61,.55)' }, { boxShadow: '0 0 0 14px rgba(198,255,61,0)', duration: 1.4, repeat: -1, ease: 'power1.out', delay: 3.2 }));
    if (l === 'dots') loops.push(gsap.to(el.children, { y: -12, duration: 0.3, repeat: -1, yoyo: true, stagger: 0.15, ease: 'sine.inOut' }));
  });

  if (footer) tl.from(footer, { y: 30, autoAlpha: 0, duration: 0.4 }, 0.1);

  if (reducedMotion()) {
    // Everything in place at once, with a gentle fade instead of a hard cut.
    tl.progress(1);
    loops.forEach((t) => t.pause());
    gsap.from(scr, { autoAlpha: 0, duration: 0.25, ease: 'power1.out' });
  }
  return tl;
}

export function exitScreen(scr: HTMLElement | null, onDone: () => void) {
  if (!scr || reducedMotion()) {
    onDone();
    return;
  }
  const els = scr.querySelectorAll('[data-fx]');
  if (!els.length) {
    onDone();
    return;
  }
  gsap.to(els, { y: -24, autoAlpha: 0, duration: 0.22, stagger: 0.012, ease: 'power2.in', overwrite: true, onComplete: onDone });
}

/**
 * Wraps every letter of an element in its own span (words stay together so lines
 * still wrap). Runs once per element; nested spans and their colours are kept.
 */
function splitChars(root: HTMLElement): HTMLElement[] {
  if (root.dataset.split !== '1') {
    root.dataset.split = '1';
    if (!root.getAttribute('aria-label')) root.setAttribute('aria-label', root.textContent?.replace(/\s+/g, ' ').trim() ?? '');
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes: Text[] = [];
    while (walker.nextNode()) nodes.push(walker.currentNode as Text);
    for (const node of nodes) {
      const frag = document.createDocumentFragment();
      for (const part of (node.textContent ?? '').split(/(\s+)/)) {
        if (!part) continue;
        if (/^\s+$/.test(part)) {
          frag.appendChild(document.createTextNode(part));
          continue;
        }
        const word = document.createElement('span');
        word.style.display = 'inline-block';
        word.style.whiteSpace = 'nowrap';
        word.setAttribute('aria-hidden', 'true');
        for (const ch of part) {
          const c = document.createElement('span');
          c.dataset.char = '';
          c.style.display = 'inline-block';
          c.textContent = ch;
          word.appendChild(c);
        }
        frag.appendChild(word);
      }
      node.replaceWith(frag);
    }
  }
  return Array.from(root.querySelectorAll<HTMLElement>('[data-char]'));
}
