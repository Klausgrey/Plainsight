import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { Wrap } from './types';
import { buildStory, type Screen } from './story';
import { Intro } from './screens/StartScreens';
import Reveal from './screens/Reveal';
import { checkHealth, fetchWrap, SOLANA_ADDRESS, WrapError, type ServerHealth } from './lib/api';
import { extractAddress, looksLikePrivateKey, PRIVATE_KEY_WARNING } from './lib/normalize';
import gsap from 'gsap';
import { toPng } from 'html-to-image';
import { enterScreen, exitScreen, reducedMotion } from './lib/fx';
import { playTransition, ROTATION, type Origin } from './lib/transitions';
import { prefetchLogos } from './tokens/logos';
import { musicState, onMusicChange, setMusic, startMusic, type MusicState } from './lib/music';

const SLOW_MS = 8000;
const isDemo = (a: string) => a === 'demo' || a.startsWith('demo-');

export default function App() {
  const [input, setInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [wrap, setWrap] = useState<Wrap | null>(null);
  const [slow, setSlow] = useState(false);
  const [idx, setIdx] = useState(0);
  const [loading, setLoading] = useState(false);
  const [health, setHealth] = useState<ServerHealth | 'checking'>('checking');

  const stageRef = useRef<HTMLElement>(null);
  const scrRef = useRef<HTMLElement>(null);
  const footRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const busy = useRef(false);
  const abortRef = useRef<AbortController | null>(null);
  const screensRef = useRef<Screen[]>([]);
  const idxRef = useRef(0);
  const swipe = useRef<{ x: number; y: number; t: number } | null>(null);
  const fit = useFit();

  /** Moves to screen n with a full-screen transition. `origin` is where the user pressed. */
  const go = useCallback((n: number, origin: Origin | null = null) => {
    const target = screensRef.current[n];
    if (busy.current || !target || !stageRef.current) return;
    busy.current = true;
    exitScreen(scrRef.current, () => {});
    const kind = target.transition ?? (n === 1 ? 'expand' : ROTATION[n % ROTATION.length]);
    const accent = target.btn.bg !== 'transparent' ? target.btn.bg : '#C6FF3D';
    const dir = n < idxRef.current ? -1 : 1;
    playTransition(stageRef.current, kind, target.bg, accent, origin, () => {
      busy.current = false;
      setIdx(n);
    }, dir);
  }, []);

  /** Where the Next button is, so the expand transition grows out of it. */
  const buttonOrigin = (): Origin | null => {
    const b = nextRef.current;
    if (!b) return null;
    const r = b.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, rect: r, color: getComputedStyle(b).backgroundColor };
  };

  /** `gesture`: false when started from a ?w= link on load, so no sound starts by itself. */
  const start = useCallback(async (raw: string, gesture = true) => {
    // Checked before anything else: a private key is never sent, put in the URL or left on screen.
    if (looksLikePrivateKey(raw)) {
      setInput('');
      if (location.search) history.replaceState(null, '', location.pathname);
      return setError(PRIVATE_KEY_WARNING);
    }
    const address = extractAddress(raw);
    if (!address) return setError('Paste a Solana wallet address first.');
    if (!isDemo(address) && !SOLANA_ADDRESS.test(address)) {
      return setError(
        /^0x[0-9a-f]{40}$/i.test(address)
          ? "That's an Ethereum address. We only read Solana wallets for now."
          : "That doesn't look like a Solana wallet address. It should be 32 to 44 letters and numbers.",
      );
    }
    setError(null);
    setInput(address);
    history.replaceState(null, '', `?w=${encodeURIComponent(address)}`);
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setLoading(true);
    setSlow(false);
    // The last wallet's wrap must not be shown for this one, even if this lookup fails.
    setWrap(null);
    if (gesture) startMusic(); // the Cook me press is the user gesture browsers need for sound
    go(1, buttonOrigin());
    const slowTimer = setTimeout(() => setSlow(true), SLOW_MS);
    try {
      const result = await fetchWrap(address, ctrl.signal);
      prefetchLogos([...result.topCalls.map((c) => c.address), result.worstToken?.address, result.paperHands?.address]);
      if (ctrl.signal.aborted) return;
      // The reveal on the scanning screen plays out, then Jump in moves on.
      setWrap(result);
    } catch (err) {
      if (ctrl.signal.aborted) return;
      setError(err instanceof WrapError ? err.message : 'Something went wrong. Try again.');
      // A fast failure (rate limit, server down) can land while the move to the scanning
      // screen is still playing, and go() ignores calls until it ends. Wait, then go back.
      const home = () => {
        if (abortRef.current !== ctrl) return; // a newer lookup took over
        if (busy.current) requestAnimationFrame(home);
        else go(0);
      };
      home();
    } finally {
      clearTimeout(slowTimer);
      if (abortRef.current === ctrl) setLoading(false);
    }
  }, [go]);

  const restart = useCallback(() => {
    abortRef.current?.abort();
    setLoading(false);
    history.replaceState(null, '', location.pathname);
    go(0);
  }, [go]);

  // Ping the backend once on load: shows whether it is up, and wakes a sleeping server
  // so the first real lookup does not pay for the cold start.
  useEffect(() => {
    const ctrl = new AbortController();
    checkHealth(ctrl.signal).then((h) => { if (!ctrl.signal.aborted) setHealth(h); });
    return () => ctrl.abort();
  }, []);

  // Music waits to be asked for (Cook me, or the sound button): it never starts on load,
  // so a screen reader user's first key press does not start a beat over their speech.

  // ?w=<address> opens straight into a wallet (shared links, ?w=demo).
  useEffect(() => {
    const w = new URLSearchParams(location.search).get('w');
    if (w) start(w, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const screens: Screen[] = useMemo(() => {
    const intro: Screen = {
      id: 'intro', bg: '#0B0B0F', light: true, marquee: 'Cook or Cope', next: loading ? 'Cooking…' : 'Cook me', btn: { bg: '#C6FF3D', fg: '#0B0B0F' },
      node: <Intro value={input} onChange={(v) => { setInput(v); setError(null); }} onSubmit={() => start(input)} onConnect={(a) => { setInput(a); setError(null); start(a); }} error={error} busy={loading} health={health} />,
    };
    // The scanning step is the full-screen Reveal, drawn over the stage below.
    const scanning: Screen = { id: 'scanning', bg: '#6C4BFF', light: true, transition: 'expand', next: 'Cancel', btn: { bg: 'transparent', fg: '#FFFFFF' }, action: 'restart', node: null };
    return [intro, scanning, ...(wrap ? buildStory(wrap) : [])];
  }, [input, error, loading, wrap, start, health]);

  screensRef.current = screens;


  const i = Math.min(idx, screens.length - 1);
  const cur = screens[i];
  idxRef.current = i;
  const storyStart = 2;
  const segs = screens.filter((s) => s.segment);
  const segPos = segs.indexOf(cur);

  const next = useCallback((origin: Origin | null = null) => {
    if (cur.id === 'intro') return start(input);
    if (cur.action === 'restart') return restart();
    go(i + 1 < screens.length ? i + 1 : 0, origin);
  }, [cur, i, screens.length, input, start, restart, go]);

  const back = useCallback((origin: Origin | null = null) => {
    let n = i - 1;
    while (n > storyStart && screens[n].auto) n--; // don't land on an interstitial that runs off again
    go(n < storyStart ? 0 : n, origin);
  }, [i, screens, go]);

  // "Replay my year" on the verdict screen: back to the first story screen, same wallet.
  useEffect(() => {
    const replay = () => go(storyStart);
    window.addEventListener('coc:replay', replay);
    return () => window.removeEventListener('coc:replay', replay);
  }, [go]);

  const fromEvent = (e: React.MouseEvent<HTMLElement>): Origin => {
    const r = e.currentTarget.getBoundingClientRect();
    // Keyboard "clicks" report 0,0: use the button's centre then.
    const x = e.clientX || r.left + r.width / 2;
    const y = e.clientY || r.top + r.height / 2;
    return { x, y, rect: r, color: getComputedStyle(e.currentTarget).backgroundColor };
  };

  // Enter animation for each new screen; interstitials then move on by themselves.
  // With reduced motion they wait for Next instead: everything shows at once there, so a
  // timer would leave only seconds to read.
  useLayoutEffect(() => {
    if (!scrRef.current) return;
    const fx = enterScreen(scrRef.current, footRef.current);
    if (cur.auto && !reducedMotion()) fx.tl.call(() => go(i + 1), [], '+=2.5');
    // The current segment fills as the screen plays out: honest progress, not a fake timer.
    const extras: gsap.core.Animation[] = [];
    const seg = stageRef.current?.querySelector<HTMLElement>('.seg-now');
    if (seg) {
      if (reducedMotion()) gsap.set(seg, { scaleX: 1 });
      else extras.push(gsap.fromTo(seg, { scaleX: 0 }, { scaleX: 1, duration: Math.max(1.2, fx.tl.duration()), ease: 'power1.inOut' }));
    }
    // Once the screen has finished, a small nudge on the button says where to go next.
    const label = nextRef.current?.querySelector('.btn-label');
    if (label && i >= storyStart && !cur.auto && !reducedMotion()) {
      extras.push(gsap.timeline({ delay: fx.tl.duration() + 3, repeat: -1, repeatDelay: 4 })
        .to(label, { keyframes: [{ x: 7, duration: 0.14, ease: 'power2.out' }, { x: 0, duration: 0.14, ease: 'power2.in' }, { x: 5, duration: 0.12, ease: 'power2.out' }, { x: 0, duration: 0.3, ease: 'back.out(3)' }] }));
    }
    // Move focus to the new screen so screen readers and keyboards follow the story.
    if (i >= storyStart) scrRef.current.focus({ preventScroll: true });
    return () => {
      fx.kill();
      extras.forEach((a) => a.kill());
      if (label) gsap.set(label, { x: 0 });
    };
    // Only when the screen itself changes, not on every keystroke in an input.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cur.id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      // Typing in a field: leave every key alone.
      if (target?.closest('input, textarea, select')) return;
      if (i < storyStart) return;
      // Arrows always move, even after clicking a button (which keeps focus).
      // Space on a focused button already clicks it, so only handle Space elsewhere.
      if (e.key === 'ArrowRight' || (e.key === ' ' && !target?.closest('button'))) {
        e.preventDefault();
        next();
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        back();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [i, next, back]);

  const fg = cur.light ? '#FFFFFF' : '#0B0B0F';
  return (
    <main
      ref={stageRef}
      className="stage"
      style={{ background: cur.bg, color: fg }}
      // Swipe left / right between story screens on touch devices.
      onPointerDown={(e) => {
        if (e.pointerType === 'mouse' || i < storyStart) return;
        if ((e.target as HTMLElement).closest('input, textarea, select')) return;
        swipe.current = { x: e.clientX, y: e.clientY, t: performance.now() };
      }}
      onPointerUp={(e) => {
        const s = swipe.current;
        swipe.current = null;
        if (!s) return;
        const dx = e.clientX - s.x;
        const dy = e.clientY - s.y;
        if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5 || performance.now() - s.t > 700) return;
        const origin = { x: e.clientX, y: e.clientY };
        if (dx < 0) next(origin);
        else back(origin);
      }}
      onPointerCancel={() => { swipe.current = null; }}
    >
      {cur.marquee && <BgType key={cur.id} text={cur.marquee} />}
      {/* Save and sound share one row, so when the sound button widens to "Tap for sound" it pushes Save along instead of covering it. */}
      <div className="top-tools">
        {/* Once the story has started, a way back to Plainsight is always one tap away (the start screen has its own, top left). */}
        {i > 0 && (
          <a className="home-mini" href="/" aria-label="Back to Plainsight" title="Back to Plainsight">
            <svg width="20" height="20" viewBox="0 0 40 40" aria-hidden="true">
              <rect width="40" height="40" rx="11" fill="#FCFBF8" />
              <rect x="9" y="10.5" width="15" height="3.6" rx="1.8" fill="#A9A29A" />
              <rect x="6" y="17" width="28" height="6" rx="3" fill="#F2C94C" />
              <rect x="9" y="25.9" width="20" height="3.6" rx="1.8" fill="#A9A29A" />
            </svg>
            <span>Plainsight</span>
          </a>
        )}
        {i >= storyStart && !cur.auto && cur.id !== 'verdict' && (
          <SaveSlide key={`save-${cur.id}`} target={scrRef} bg={cur.bg} name={`cook-or-cope-${cur.id}`} wallet={wrap?.wallet ?? ''} />
        )}
        <MusicToggle />
      </div>
      {i === 0 && (
        <a className="home-link" href="/">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>
          <svg width="20" height="20" viewBox="0 0 40 40" aria-hidden="true">
            <rect width="40" height="40" rx="11" fill="#FCFBF8" />
            <rect x="9" y="10.5" width="15" height="3.6" rx="1.8" fill="#A9A29A" />
            <rect x="6" y="17" width="28" height="6" rx="3" fill="#F2C94C" />
            <rect x="9" y="25.9" width="20" height="3.6" rx="1.8" fill="#A9A29A" />
          </svg>
          <span>Plainsight</span>
        </a>
      )}
      {segPos >= 0 && (
        <div className="segs" aria-hidden="true">
          {segs.map((s, k) => (
            <div key={s.id} className="seg" style={{ background: cur.light ? 'rgba(255,255,255,.28)' : 'rgba(11,11,15,.2)' }}>
              <div key={k < segPos ? 'done' : k === segPos ? 'now' : 'todo'} className={k === segPos ? 'seg-fill seg-now' : 'seg-fill'} style={{ background: fg, transform: `scaleX(${k < segPos ? 1 : 0})` }} />
            </div>
          ))}
        </div>
      )}
      {cur.id === 'scanning' && (
        <Reveal
          wrap={loading ? null : wrap}
          slow={slow}
          onCancel={restart}
          onEmpty={() => go(2)}
          onJumpIn={(e) => go(2, fromEvent(e))}
        />
      )}
      <div className="frame" style={{ zoom: fit.z, width: fit.w, height: fit.h, visibility: cur.id === 'scanning' ? 'hidden' : undefined }}>
        <section
          key={cur.id}
          ref={scrRef}
          className={`screen${cur.center ? ' screen-center' : ''}${i === 0 ? ' screen-intro' : ''}`}
          tabIndex={-1}
          aria-live={cur.auto ? 'polite' : undefined}
        >
          {cur.node}
        </section>
        <div ref={footRef} className="footer">
          {i >= storyStart && (
            <button type="button" aria-label="Back" onClick={(e) => back(fromEvent(e))} className="btn-back" style={{ borderColor: fg, color: fg }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>
              <span>Back</span>
            </button>
          )}
          <button
            ref={nextRef}
            type="button"
            onClick={(e) => next(fromEvent(e))}
            disabled={cur.id === 'intro' && loading}
            className="btn-next"
            style={{ background: cur.btn.bg, color: cur.btn.fg, border: cur.btn.bg === 'transparent' ? `2px solid ${fg}` : 'none' }}
          >
            <span className="btn-label">{cur.next}</span>
          </button>
        </div>
      </div>
    </main>
  );
}

/**
 * Scales the 390px-wide design to the screen: the backgrounds, transitions and type
 * fill the whole viewport, and the content grows with it (bigger on a laptop, exact
 * on a phone) instead of sitting in a small card.
 */
function useFit() {
  const calc = () => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const z = Math.min(1.9, Math.max(0.78, Math.min(vw / 400, vh / 780)));
    return { z, w: Math.min(vw / z, vw > 900 ? 620 : 560), h: vh / z };
  };
  const [fit, setFit] = useState(calc);
  useEffect(() => {
    const onResize = () => setFit(calc());
    window.addEventListener('resize', onResize);
    window.visualViewport?.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.visualViewport?.removeEventListener('resize', onResize);
    };
  }, []);
  return fit;
}

/**
 * Music, top right. Three states: on, off (the user's choice, remembered), and blocked:
 * the browser is holding the sound until a tap, so it says so and the tap starts it.
 */
function MusicToggle() {
  const [state, setState] = useState<MusicState>(musicState);
  useEffect(() => { const off = onMusicChange(setState); return () => { off(); }; }, []);
  const on = state === 'on';
  if (state === 'blocked') {
    return (
      <button type="button" className="music-toggle music-blocked" onClick={() => startMusic()}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M9 18V5l12-2v13" stroke="currentColor" strokeWidth="2" fill="none" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="16" r="3" /></svg>
        <span>Tap for sound</span>
      </button>
    );
  }
  return (
    <button type="button" className="music-toggle" aria-pressed={on} aria-label={on ? 'Turn music off' : 'Turn music on'} onClick={() => setMusic(!on)}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" />
        {on ? <><path d="M16.5 8.5a5 5 0 0 1 0 7" /><path d="M19.5 5.5a9 9 0 0 1 0 13" /></> : <path d="M17 9l5 6M22 9l-5 6" />}
      </svg>
    </button>
  );
}

/**
 * Save the current slide as a picture, top right next to the music. On phones it opens the
 * share sheet (save to photos, post); elsewhere it downloads a PNG.
 */
function SaveSlide({ target, bg, name, wallet }: { target: React.RefObject<HTMLElement | null>; bg: string; name: string; wallet: string }) {
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'failed'>('idle');
  async function save() {
    const el = target.current;
    if (!el || state === 'busy') return;
    setState('busy');
    // Only the saved picture gets a footer: what it is, whose wallet, where the data is from.
    const brand = document.createElement('div');
    brand.className = 'slide-brand';
    const short = wallet.length > 12 ? `${wallet.slice(0, 4)}...${wallet.slice(-4)}` : wallet;
    // Built as text nodes, never as HTML: the wallet string comes from outside.
    const title = document.createElement('b');
    title.textContent = 'Cook or Cope';
    const credit = document.createElement('span');
    credit.textContent = `${short ? `${short} · ` : ''}Data by CoinGecko API`;
    brand.append(title, credit);
    el.appendChild(brand);
    const render = (skipImages: boolean) =>
      toPng(el, {
        pixelRatio: 2,
        backgroundColor: bg,
        style: { margin: '0', zoom: '1' },
        // Logos from another site can refuse to be drawn: then draw without them.
        filter: (node) => !(skipImages && node instanceof HTMLImageElement),
      });
    try {
      const dataUrl = await render(false).catch(() => render(true)).finally(() => brand.remove());
      const file = new File([await (await fetch(dataUrl)).blob()], `${name}.png`, { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] }) && matchMedia('(pointer: coarse)').matches) {
        await navigator.share({ files: [file] });
      } else {
        const a = document.createElement('a');
        a.href = dataUrl;
        a.download = file.name;
        a.click();
      }
      setState('done');
      setTimeout(() => setState('idle'), 1800);
    } catch (err) {
      setState((err as Error)?.name === 'AbortError' ? 'idle' : 'failed');
      setTimeout(() => setState('idle'), 2200);
    }
  }
  const label = state === 'busy' ? 'Saving…' : state === 'done' ? 'Saved' : state === 'failed' ? 'Try a screenshot' : 'Save slide';
  return (
    // No aria-label: the visible words are the name, so "Saving...", "Saved" and
    // "Try a screenshot" are read out as they change.
    <button type="button" className="save-slide" onClick={save} disabled={state === 'busy'}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {state === 'done' ? <path d="M5 12l5 5L19 7" /> : <><path d="M12 4v11" /><path d="M7 10l5 5 5-5" /><path d="M5 20h14" /></>}
      </svg>
      <span aria-live="polite">{label}</span>
    </button>
  );
}

/** Giant outlined words drifting across the full screen behind each screen. */
function BgType({ text }: { text: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reducedMotion()) return;
    const ctx = gsap.context(() => {
      const rows = el.querySelectorAll<HTMLElement>('.bgtype-row');
      rows.forEach((row, k) => {
        const dir = k % 2 ? 1 : -1;
        gsap.fromTo(row, { xPercent: dir < 0 ? 0 : -50 }, { xPercent: dir < 0 ? -50 : 0, duration: 26 + k * 6, ease: 'none', repeat: -1 });
      });
      gsap.from(rows, { autoAlpha: 0, x: (k) => (k % 2 ? 200 : -200), duration: 1.1, ease: 'power3.out', stagger: 0.12 });
    }, el);
    return () => ctx.revert();
  }, [text]);
  const line = `${text} \u2022 `.repeat(6);
  return (
    <div ref={ref} className="bgtype" aria-hidden="true">
      {[0, 1, 2].map((k) => (
        <div key={k} className="bgtype-row">
          <span>{line}</span>
          <span>{line}</span>
        </div>
      ))}
    </div>
  );
}
