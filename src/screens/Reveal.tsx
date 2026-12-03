// Loading + reveal, full screen. The idea: Cook or Cope is a kitchen.
//   1. PREHEAT  a stove burner heats from cold blue to white-hot while the wallet loads;
//               the temperature climbs and waits near 400° until the data is in.
//   2. DING     the data lands: a heat ring bursts out and the screen jolts.
//   3. FLAME-UP the app's flame, repeated into a wall of fire, rises and swallows the screen.
//   4. ORDER UP the flames lift off and a receipt prints out of a slot: the wallet's year,
//               as an order. The verdict line stays sealed until the end of the story.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import type { Wrap } from '../types';
import { buzz, reducedMotion } from '../lib/fx';
import { shortAddress } from '../lib/format';

const MAX_TEMP = 450;
const WAIT_AT = 0.88; // progress the burner waits at until the data arrives
const MIN_PREHEAT_S = 2.6;
const HEAT = ['#2F5BFF', '#6C4BFF', '#FF4D2E', '#FF8A3D', '#FFD23F', '#FFF6D6'];
const LINES = [
  'Preheating your bags...',
  'Searing every trade you made...',
  'Asking CoinGecko what your coins are worth now...',
  'Checking if you took it off the heat too early...',
];
const FLAMES = 11;
// The story's courses, in order. Each one is a screen that always exists, with a fallback.
const COURSES = ['THE NUMBERS', 'PROFIT & LOSS', 'TOP CALLS', 'HOLD SCORE', 'PAPER HANDS'];
const FLAME_OUTER = 'M12 1c1 7 8 10 8 19a8 8 0 0 1-16 0c0-5 3-7 4-11 1 3 2 4 3 4 0-5 1-8 1-12z';
const FLAME_INNER = 'M12 16c1 3 4 4 4 8a4 4 0 0 1-8 0c0-2 1-3 2-5 .5 1 1 1.5 1.5 1.5 0-2 .5-3 .5-4.5z';

/** Colour along the heat scale, p from 0 to 1. */
function heat(p: number) {
  const x = Math.min(0.9999, Math.max(0, p)) * (HEAT.length - 1);
  const i = Math.floor(x);
  return gsap.utils.interpolate(HEAT[i], HEAT[i + 1], x - i) as string;
}

export default function Reveal(p: {
  wrap: Wrap | null;
  slow: boolean;
  onCancel: () => void;
  onJumpIn: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onEmpty: () => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const prog = useRef({ v: 0 });
  const started = useRef(performance.now());
  const [stage, setStage] = useState<'preheat' | 'order'>('preheat');
  const [line, setLine] = useState(0);

  // Paint the burner for a progress value: ring colours, glow, temperature.
  const paint = (v: number) => {
    const el = root.current;
    if (!el) return;
    el.style.setProperty('--heat', heat(v));
    el.style.setProperty('--glow', String(0.15 + v * 0.85));
    const t = el.querySelector<HTMLElement>('.rv-temp-num');
    if (t) t.textContent = String(Math.round(v * MAX_TEMP));
  };

  // 1. Preheat: climbs towards WAIT_AT and holds there for the data.
  useLayoutEffect(() => {
    paint(prog.current.v);
    if (reducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.to('.rv-ring', { rotation: (i) => (i % 2 ? -360 : 360), duration: (i) => 6 + i * 3, repeat: -1, ease: 'none', transformOrigin: '50% 50%' });
      gsap.to('.rv-temp', { skewX: 2, y: -2, duration: 0.18, repeat: -1, yoyo: true, ease: 'sine.inOut' }); // heat shimmer
      gsap.from('.rv-burner', { scale: 0.4, autoAlpha: 0, duration: 0.8, ease: 'back.out(1.6)' });
      gsap.from('.rv-temp-label, .rv-temp .display', { y: 40, autoAlpha: 0, duration: 0.6, delay: 0.15, stagger: 0.08, ease: 'power3.out' });
    }, root);
    if (!p.wrap) {
      gsap.to(prog.current, { v: WAIT_AT, duration: 8, ease: 'power2.out', onUpdate: () => paint(prog.current.v) });
    }
    return () => {
      ctx.revert();
      gsap.killTweensOf(prog.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (stage !== 'preheat') return;
    const t = setInterval(() => setLine((l) => (l + 1) % LINES.length), 1900);
    return () => clearInterval(t);
  }, [stage]);

  // 2 + 3. Data is in: finish heating, ding, flame-up. Then the order.
  useEffect(() => {
    if (!p.wrap || stage !== 'preheat') return;
    const wrap = p.wrap;
    const done = () => (wrap.empty ? p.onEmpty() : setStage('order'));
    gsap.killTweensOf(prog.current);
    if (reducedMotion()) {
      paint(1);
      done();
      return;
    }
    const el = root.current!;
    const elapsed = (performance.now() - started.current) / 1000;
    const tl = gsap.timeline();
    tl.to(prog.current, { v: 1, duration: Math.max(0.7, MIN_PREHEAT_S - elapsed), ease: 'power2.inOut', onUpdate: () => paint(prog.current.v) });
    // DING: a heat ring bursts out of the burner and the screen jolts.
    const ding = el.querySelector('.rv-ding');
    tl.set(ding, { autoAlpha: 1, scale: 0.3 });
    tl.call(() => buzz([18, 40, 30]));
    tl.to(ding, { scale: 9, autoAlpha: 0, duration: 0.7, ease: 'expo.out' });
    tl.to(el, { keyframes: [{ x: -14, duration: 0.05 }, { x: 12, duration: 0.05 }, { x: -8, duration: 0.05 }, { x: 0, duration: 0.08 }] }, '<');
    // FLAME-UP: one continuous pass. The wall travels bottom to top on an accelerating
    // ease, so it never decelerates and parks at the top. While it covers the screen the
    // order is swapped in underneath, and the wall's trailing edge uncovers it.
    const wall = el.querySelector('.rv-flames');
    const PASS = 1.15;
    tl.set(wall, { autoAlpha: 1, yPercent: 100 }, '-=0.45');
    tl.set(el.querySelector('.rv-flames-base'), { yPercent: 0 }, '<');
    tl.to(wall, { yPercent: -150, duration: PASS, ease: 'power1.in' }, '<');
    // Tongues grow out of the wall as it climbs, centre first.
    tl.fromTo(el.querySelectorAll('.rv-flame'), { y: 0, yPercent: 45, scaleY: 0.6 }, { yPercent: () => gsap.utils.random(-14, 4), scaleY: 1, duration: 0.5, ease: 'power2.out', stagger: { each: 0.025, from: 'center' } }, '<');
    tl.fromTo(el.querySelectorAll('.rv-ember'), { y: 0, autoAlpha: 1 }, { y: () => -gsap.utils.random(300, 900), x: () => gsap.utils.random(-80, 80), autoAlpha: 0, duration: 1.2, ease: 'power2.out', stagger: 0.015 }, '<');
    // yPercent hits 0 (full cover) at sqrt(100/250) of the pass with power1.in.
    tl.call(done, [], `<${(PASS * Math.sqrt(100 / 250)).toFixed(2)}`);
    tl.set(wall, { autoAlpha: 0 }, `<${PASS}`);
    return () => {
      tl.kill();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.wrap]);

  // Flames flicker the whole time they exist.
  useLayoutEffect(() => {
    if (reducedMotion() || !root.current) return;
    const ctx = gsap.context(() => {
      gsap.to('.rv-flame svg', { scaleY: () => gsap.utils.random(1.05, 1.2), scaleX: () => gsap.utils.random(0.88, 0.97), duration: () => gsap.utils.random(0.18, 0.32), repeat: -1, yoyo: true, ease: 'sine.inOut', transformOrigin: '50% 100%' });
    }, root);
    return () => ctx.revert();
  }, []);

  // 4. ORDER UP: flames lift off, the receipt prints, the headline rises like heat.
  useLayoutEffect(() => {
    if (stage !== 'order' || !root.current) return;
    const el = root.current;
    if (reducedMotion()) {
      gsap.set(el.querySelector('.rv-flames'), { autoAlpha: 0 });
      return;
    }
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
      // The flame wall is still passing over from the ding; the order builds under its trailing edge.
      tl.from('.rv-slot', { scaleX: 0, duration: 0.4, ease: 'expo.out' }, 0.2);
      // The printer feeds the paper out in jerky steps, then it settles.
      tl.from('.rv-receipt', { yPercent: -102, duration: 1.3, ease: 'steps(16)' }, '>-0.05');
      tl.from('.rv-r-line', { autoAlpha: 0, duration: 0.01, stagger: 0.075 }, '<0.1');
      tl.to('.rv-receipt', { keyframes: [{ y: 10, duration: 0.12 }, { y: 0, duration: 0.3, ease: 'back.out(3)' }] });
      tl.from('.rv-r-cover', { scaleX: 0, transformOrigin: '0% 50%', duration: 0.25, stagger: 0.06, ease: 'power2.out' }, '-=0.35');
      tl.from('.rv-seal', { scale: 2.6, rotation: -30, autoAlpha: 0, duration: 0.4, ease: 'back.out(2)' }, '-=0.2');
      tl.from('.rv-o-kicker', { autoAlpha: 0, y: 20, duration: 0.4 }, 0.3);
      tl.from('.rv-o-title [data-c]', { yPercent: 120, skewY: 14, autoAlpha: 0, duration: 0.55, stagger: 0.03, ease: 'back.out(1.8)' }, 0.4);
      tl.from('.rv-o-sub', { autoAlpha: 0, y: 16, duration: 0.4 }, '-=0.2');
      tl.from('.rv-o-btn', { scale: 0, autoAlpha: 0, duration: 0.5, ease: 'back.out(2.4)' }, '-=0.1');
      tl.fromTo('.rv-o-btn', { boxShadow: '0 0 0 0 rgba(255,138,61,.7)' }, { boxShadow: '0 0 0 16px rgba(255,138,61,0)', duration: 1.3, repeat: -1, ease: 'power1.out' });
    }, el);
    return () => ctx.revert();
  }, [stage]);

  const w = p.wrap;
  const name = w ? (w.wallet.startsWith('demo') ? 'anon' : shortAddress(w.wallet)) : '';

  return (
    <div ref={root} className={`rv rv-is-${stage}`} role="region" aria-label={stage === 'order' ? 'Your order is ready' : 'Loading your wallet'}>
      {stage === 'preheat' && (
        <>
          <div className="rv-burner" aria-hidden="true">
            <div className="rv-glow" />
            <svg viewBox="0 0 200 200" className="rv-burner-svg">
              {[88, 70, 52, 34].map((r, i) => (
                <circle key={r} className="rv-ring" cx="100" cy="100" r={r} fill="none" stroke="var(--heat)" strokeWidth={i === 0 ? 5 : 7} strokeDasharray={i % 2 ? '4 10' : '22 8'} strokeLinecap="round" />
              ))}
            </svg>
            <div className="rv-ding" />
          </div>
          <div className="rv-temp" aria-hidden="true">
            <span className="rv-temp-label">PREHEATING</span>
            <span className="display"><span className="rv-temp-num">0</span>°</span>
          </div>
          <div className="rv-foot">
            <p aria-live="polite">{p.slow ? 'Big wallet. The first cook can take up to a minute, then it is cached.' : LINES[line]}</p>
            <button type="button" className="rv-cancel" onClick={p.onCancel}>Cancel</button>
          </div>
        </>
      )}

      {stage === 'order' && w && !w.empty && <Order w={w} name={name} onJumpIn={p.onJumpIn} />}

      <div className="rv-flames" aria-hidden="true">
        <div className="rv-flames-base" />
        {Array.from({ length: FLAMES }, (_, i) => (
          <div key={i} className="rv-flame" style={{ left: `${(i / (FLAMES - 1)) * 112 - 18}%`, width: `${30 + ((i * 37) % 14)}%` }}>
            <svg viewBox="0 0 24 32" preserveAspectRatio="none">
              <path d={FLAME_OUTER} fill={i % 3 === 1 ? '#FF8A3D' : '#FF4D2E'} />
              <path d={FLAME_INNER} fill={i % 2 ? '#FFD23F' : '#C6FF3D'} />
            </svg>
          </div>
        ))}
        {Array.from({ length: 34 }, (_, i) => (
          <span key={i} className="rv-ember" style={{ left: `${(i * 29) % 100}%`, background: i % 3 ? '#FFD23F' : '#FFF6D6' }} />
        ))}
      </div>
    </div>
  );
}

function Order({ w, name, onJumpIn }: { w: Wrap; name: string; onJumpIn: (e: React.MouseEvent<HTMLButtonElement>) => void }) {
  const date = new Date(w.dataUntil).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' }).toUpperCase();
  return (
    <div className="rv-order">
      <div className="rv-o-text">
        <p className="rv-o-kicker">COOK OR COPE KITCHEN · TABLE {w.year}</p>
        <h1 className="rv-o-title display" aria-label={`Order up, ${name}.`}>
          <Chars text="Order up," />
          <Chars text={`${name}.`} accent />
        </h1>
        <p className="rv-o-sub">Your {w.year}, cooked to order from every trade you made. Let's see how it came out.</p>
        <button type="button" className="rv-o-btn" onClick={onJumpIn}>Dig in</button>
      </div>

      <div className="rv-printer">
        <div className="rv-slot" aria-hidden="true" />
        <div className="rv-paper-clip">
          <div className="rv-receipt" aria-label="Your order">
            <p className="rv-r-line rv-r-head">COOK OR COPE KITCHEN</p>
            <p className="rv-r-line rv-r-center">ORDER #{shortAddress(w.wallet).toUpperCase()}</p>
            <p className="rv-r-line rv-r-center">{date}</p>
            <p className="rv-r-line rv-r-rule" />
            {/* Courses, not numbers: every figure is under a lid until its screen in the story. */}
            {COURSES.map((c, i) => (
              <div key={c} className="rv-r-line rv-r-row">
                <span>{String(i + 1).padStart(2, '0')} {c}</span><span className="rv-r-dots" /><span className="rv-r-cover" aria-label="hidden until the story" />
              </div>
            ))}
            <p className="rv-r-line rv-r-rule" />
            <div className="rv-r-line rv-r-row rv-r-verdict">
              <span>VERDICT</span><span className="rv-r-dots" /><span className="rv-seal">SEALED</span>
            </div>
            <p className="rv-r-line rv-r-center rv-r-thanks">THANK YOU FOR TRADING<br />NO REFUNDS. NO APPEALS.</p>
            <div className="rv-r-line rv-barcode" />
          </div>
        </div>
      </div>
    </div>
  );
}

function Chars({ text, accent }: { text: string; accent?: boolean }) {
  return (
    <span className={accent ? 'rv-o-accent' : undefined} style={{ display: 'block', overflow: 'hidden', paddingBottom: '0.08em' }} aria-hidden="true">
      {text.split(' ').map((word, wi) => (
        <span key={wi} style={{ display: 'inline-block', whiteSpace: 'nowrap', marginRight: '0.26em' }}>
          {[...word].map((ch, ci) => <span key={ci} data-c style={{ display: 'inline-block' }}>{ch}</span>)}
        </span>
      ))}
    </span>
  );
}
