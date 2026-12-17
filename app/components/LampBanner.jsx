"use client";
import { useEffect, useRef, useState } from "react";
import { Bodoni_Moda, Inter } from "next/font/google";
import s from "./LampBanner.module.css";

const serif = Bodoni_Moda({ subsets: ["latin"] });
const sans = Inter({ subsets: ["latin"] });

const MIN = 6, MAX = 23;
// hour, light tint, sky top, sky bottom, sunbeam strength, lamp strength
const KEYS = [
  [6,    "#c9c3cc", "#9fb4d6", "#f6cdb4", 0.15, 0],
  [8,    "#f6efe8", "#b9d8ee", "#eef2e6", 0.35, 0],
  [12,   "#ffffff", "#9ccdf0", "#e8f4f4", 0.45, 0],
  [15.5, "#fff0d4", "#a8cbe4", "#fbe8c4", 0.6,  0],
  [17.5, "#ffc784", "#d8b58c", "#ffd08a", 1,    0],
  [18.7, "#e09a70", "#8d7aa6", "#ff9b66", 0.55, 0],
  [20,   "#767a9c", "#2c3766", "#80709c", 0,    0],
  [20.8, "#666584", "#1a2350", "#3b3d6b", 0,    0.85],
  [22.5, "#3d2c24", "#070a18", "#141a33", 0,    1],
  [23,   "#38281f", "#060814", "#10152b", 0,    1],
];
const LINES = [
  [6, "The day starts without us.", "Let the window do the work."],
  [11, "At noon, we keep quiet.", "Plenty of light, from every side."],
  [16, "The sun is showing off.", "Long shadows, warm walls, no switch needed."],
  [19, "Now the colour drains.", "Cool, still, and getting hard to read."],
  [20.5, "This is our cue.", "One warm circle in a blue room."],
  [21.75, "Built for the late hours.", "Small lamps, finished one at a time."],
];

const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (h) => Math.min(MAX, Math.max(MIN, h));
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Curved (Catmull-Rom) blending, so the light never changes pace abruptly at a keyframe
const curve = (p, a, b, d, t) =>
  0.5 * (2 * a + (b - p) * t + (2 * p - 5 * a + 4 * b - d) * t * t + (3 * a - p - 3 * b + d) * t * t * t);

function sample(h) {
  const i = Math.max(1, KEYS.findIndex((k) => k[0] >= h));
  const k = [KEYS[i - 2] || KEYS[i - 1], KEYS[i - 1], KEYS[i], KEYS[i + 1] || KEYS[i]];
  const t = (h - k[1][0]) / (k[2][0] - k[1][0]);
  const num = (col) => curve(...k.map((r) => r[col]), t);
  const color = (col) => {
    const c = k.map((r) => hex(r[col]));
    return `rgb(${[0, 1, 2].map((n) => Math.round(Math.min(255, Math.max(0, curve(...c.map((x) => x[n]), t)))))})`;
  };
  return {
    tint: color(1), skyTop: color(2), beam: Math.max(0, num(4)),
    lamp: smooth(20, 20.6, h),   // light around the shade comes first
    night: smooth(20.15, 21.4, h), // then the whole room settles
  };
}

// A spring glides the shown time to the chosen time, with a soft start and stop
function useSmoothHour() {
  const [hour, setHour] = useState(8);
  const target = useRef(8);
  useEffect(() => {
    const d = new Date();
    target.current = clamp(d.getHours() + d.getMinutes() / 60);
    let id, x = 8, speed = 0, last = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;
      speed += (28 * (target.current - x) - 10.6 * speed) * dt;
      x += speed * dt;
      if (Math.abs(target.current - x) < 0.002 && Math.abs(speed) < 0.01) { x = target.current; speed = 0; }
      setHour(clamp(x));
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, []);
  return [hour, target];
}

// Old words blur out while new words blur in
function Dissolve({ text, as: Tag, className }) {
  const [pair, setPair] = useState([text, null]);
  if (pair[0] !== text) setPair([text, pair[0]]);
  return (
    <Tag className={`${className} ${s.stack}`}>
      {pair[1] && <span key={"o" + pair[1]} className={s.out} aria-hidden="true">{pair[1]}</span>}
      <span key={pair[0]} className={s.in}>{pair[0]}</span>
    </Tag>
  );
}

// Photo is 1774 x 887. Every overlay uses the same coordinates, so it stays aligned on any screen.

function Room({ hour, v }) {
  const sun = (hour - 12) / 7; // -1 morning side, +1 evening side
  const dusk = Math.min(1, Math.max(0, (hour - 18) / 2.5)); // removes the baked-in daylight
  const photo = { href: "/room.png", width: 1774, height: 887 };
  return (
    <svg className={s.room} viewBox="0 0 1774 887" preserveAspectRatio="xMinYMax slice" aria-hidden="true">
      <defs>
        <radialGradient id="glow"><stop stopColor="#ffbd66" stopOpacity=".9" /><stop offset=".3" stopColor="#e08a35" stopOpacity=".45" /><stop offset="1" stopColor="#b45f1c" stopOpacity="0" /></radialGradient>
        <radialGradient id="fall"><stop offset=".45" stopColor="#fff" /><stop offset="1" stopColor="#000" /></radialGradient>
        <filter id="haze" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="6" /></filter>
        <filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="16" /></filter>
        <clipPath id="glass"><path d="M0 0H108V545H0ZM0 578H106V688L0 716Z" /></clipPath>
      </defs>

      <image {...photo} style={{ filter: `contrast(${1 - dusk * 0.18}) saturate(${1 - dusk * 0.4}) brightness(${1 - dusk * 0.08})` }} />

      {/* leaves outside stir slightly */}
      <g clipPath="url(#glass)"><image {...photo} className={s.leaves} /></g>

      {/* soft window light and branch shadows that travel with the sun */}
      <g opacity={v.beam * 0.45} style={{ mixBlendMode: "soft-light" }} filter="url(#soft)" fill="#ffd890">
        {[0, 1, 2].map((i) => (
          <path key={i} d={`M380 ${i * 180 - 40} L${1450 + sun * 260} ${220 + i * 180 - sun * 120} v100 L380 ${70 + i * 180}Z`} />
        ))}
      </g>
      <path className={s.sway} transform={`translate(${70 + sun * 90} ${20 - Math.abs(sun) * 35})`}
        d="M400 490C395 380 360 300 300 240M400 490C405 370 450 270 540 200M400 440C390 350 400 260 420 180M352 310l-70-15M460 300l90 0"
        fill="none" stroke="#7a4a22" strokeWidth="7" strokeLinecap="round" opacity={v.beam * 0.22} filter="url(#haze)" />

      {/* room colour for the hour */}
      <rect width="1774" height="887" fill={v.tint} style={{ mixBlendMode: "multiply" }} />

      {/* blue hour: the sky darkens before the lamp comes on */}
      <rect clipPath="url(#glass)" width="110" height="720" fill={v.skyTop} opacity={dusk * 0.75} style={{ mixBlendMode: "multiply" }} />

      {/* lamp on: real night photo, spreading outward from the shade */}
      <mask id="spread">
        <ellipse cx="724" cy="430" rx={220 + v.night * 700} ry={200 + v.night * 520} fill="url(#fall)" />
      </mask>
      <image href="/room-night.png" width="1774" height="887" opacity={v.lamp} mask="url(#spread)" />
      <image href="/room-night.png" width="1774" height="887" opacity={v.night} />
      <ellipse className={s.breathe} cx="724" cy="420" rx="260" ry="220" fill="url(#glow)" opacity={v.lamp * 0.12} style={{ mixBlendMode: "screen" }} />

      {/* dust drifting in the light */}
      <g fill="#ffe9bd" opacity={Math.max(v.beam * 0.8, v.lamp * 0.6)}>
        {Array.from({ length: 18 }, (_, i) => (
          <circle key={i} className={s.mote} style={{ animationDelay: `${-i * 0.9}s` }}
            cx={(v.lamp > 0.5 ? 600 : 180) + ((i * 97) % 280)} cy={300 + ((i * 61) % 320)} r={1 + (i % 3) * 0.6} />
        ))}
      </g>

      {hour > 19.5 && Array.from({ length: 14 }, (_, i) => (
        <circle key={i} className={s.star} style={{ animationDelay: `${i * 0.37}s` }} cx={8 + ((i * 29) % 92)} cy={14 + ((i * 53) % 190)} r="1.4" fill="#fff" />
      ))}
    </svg>
  );
}

function SunDial({ hour, target }) {
  const ref = useRef(null);
  const p = (hour - MIN) / (MAX - MIN);
  const x = 150 - 120 * Math.cos(p * Math.PI), y = 140 - 120 * Math.sin(p * Math.PI);
  const mins = Math.round(hour * 60);
  const time = `${String(Math.floor(mins / 60)).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`;

  const drag = (e) => {
    const b = ref.current.getBoundingClientRect();
    const dx = e.clientX - (b.left + b.width / 2);
    const dy = Math.max(0, b.top + (b.height * 140) / 180 - e.clientY);
    target.current = MIN + (1 - Math.atan2(dy, dx) / Math.PI) * (MAX - MIN);
  };

  return (
    <svg ref={ref} className={s.dial} viewBox="0 0 300 180" role="slider" tabIndex={0}
      aria-label="Time of day" aria-valuemin={MIN} aria-valuemax={MAX} aria-valuenow={Math.round(hour)} aria-valuetext={time}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); drag(e); }}
      onPointerMove={(e) => e.buttons === 1 && drag(e)}
      onKeyDown={(e) => {
        const step = { ArrowRight: 0.25, ArrowUp: 0.25, ArrowLeft: -0.25, ArrowDown: -0.25 }[e.key];
        if (step) { e.preventDefault(); target.current = clamp(target.current + step); }
      }}>
      <path d="M30 140A120 120 0 0 1 270 140" fill="none" stroke="currentColor" strokeDasharray="1 7" strokeLinecap="round" strokeWidth="2" />
      <path d="M20 140H105M195 140H280" stroke="currentColor" opacity=".5" />
      <text x="150" y="148" textAnchor="middle" className={serif.className} fontSize="28" fill="currentColor">{time}</text>
      <text x="150" y="172" textAnchor="middle" fontSize="9" letterSpacing="2" fill="currentColor">Drag the sun, or scroll</text>
      <circle cx={x} cy={y} r="18" fill="#ffb347" opacity=".3" />
      <circle cx={x} cy={y} r="9" fill={hour < 19.5 ? "#ffb347" : "#f4efdc"} />
      {hour >= 19.5 && <circle cx={x + 5} cy={y - 3} r="8" fill="#171311" />}
    </svg>
  );
}

export default function LampBanner() {
  const [hour, target] = useSmoothHour();
  const ref = useRef(null);
  const v = sample(hour);
  const [, title, sub] = [...LINES].reverse().find((l) => hour >= l[0]) || LINES[0];

  useEffect(() => {
    const el = ref.current;
    const wheel = (e) => {
      const next = clamp(target.current + e.deltaY * 0.006);
      if (next === target.current) return; // at either end the page scrolls normally
      e.preventDefault();
      target.current = next;
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, [target]);

  return (
    <section ref={ref} className={`${s.banner} ${sans.className} ${hour > 18.9 ? s.dark : ""}`}>
      <Room hour={hour} v={v} />
      <nav className={s.nav}>
        <b className={serif.className}>SOLEN</b>
        <div>{["Light", "Collection", "Craft", "Studio", "Shop"].map((n) => <a key={n} href={`#${n.toLowerCase()}`}>{n}</a>)}</div>
        <a href="#bag">Bag (0)</a>
      </nav>
      <div className={s.copy}>
        <p>Lamps shaped and wired by hand</p>
        <Dissolve as="h1" className={serif.className} text={title} />
        <Dissolve as="p" className={s.sub} text={sub} />
      </div>
      <SunDial hour={hour} target={target} />
      <a href="#shop" className={s.shop} style={{ opacity: v.lamp, visibility: v.lamp ? "visible" : "hidden" }}>
        Shop the lamp<span className={serif.className}>Pebble, table light</span>
      </a>
    </section>
  );
}