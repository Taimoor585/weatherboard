import { useEffect, useRef } from 'react';
import type { Condition } from '../lib/conditions';
import { fx } from '../lib/sky';
import type { Theme } from '../hooks/useTheme';

interface Props {
  condition: Condition;
  theme: Theme;
  windKmh: number;
  reduced: boolean;
}

interface Drop {
  x: number;
  y: number;
  z: number; // depth 0..1 (near = 1)
  v: number;
  len: number;
  phase: number;
  rot: number;
  spin: number;
}

interface LightningBolt {
  segments: { x1: number; y1: number; x2: number; y2: number; width: number }[];
  alpha: number;
}

const DENSITY: Partial<Record<Condition, number>> = { drizzle: 0.4, rain: 1.1, storm: 1.65, snow: 1.55 };

/**
 * Realistic atmospheric precipitation engine:
 * - Snow: 3D depth-layered snowfall (distant flurries, mid-ground 6-point ice crystals, foreground soft-focus flakes)
 * - Rain & Drizzle: slanted velocity-streaked raindrops
 * - Storm: heavy wind-driven rain sheets + procedural branching lightning bolts synced with cloud illumination
 */
export function Precipitation({ condition, theme, windKmh, reduced }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const live = useRef({ condition, theme, windKmh, reduced });
  live.current = { condition, theme, windKmh, reduced };
  const wakeRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ctx = el.getContext('2d');
    if (!ctx) return;

    let w = 0;
    let h = 0;
    let drops: Drop[] = [];
    let bolts: LightningBolt[] = [];
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let activeCondition: Condition = DENSITY[live.current.condition] != null ? live.current.condition : 'rain';
    let fade = !live.current.reduced && DENSITY[live.current.condition] != null ? 1 : 0;
    let running = false;
    let raf = 0;

    const spawn = (anyY: boolean): Drop => {
      const z = Math.random() ** 1.45;
      return {
        x: Math.random() * (w + 240) - 120,
        y: anyY ? Math.random() * h : -35 - Math.random() * 90,
        z,
        v: 0,
        len: 12 + z * 22,
        phase: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 1.6,
      };
    };

    const createLightningBolt = (): LightningBolt => {
      const segments: LightningBolt['segments'] = [];
      const startX = w * (0.18 + Math.random() * 0.64);
      const endY = h * (0.48 + Math.random() * 0.35);
      let cx = startX;
      let cy = -10;
      const steps = 14 + Math.floor(Math.random() * 8);
      const dy = (endY - cy) / steps;

      for (let i = 0; i < steps; i++) {
        const nx = cx + (Math.random() - 0.48) * 52;
        const ny = cy + dy * (0.75 + Math.random() * 0.5);
        segments.push({ x1: cx, y1: cy, x2: nx, y2: ny, width: Math.max(1.2, 3.2 - (i / steps) * 2) });

        // Occasional fork branch
        if (i > 2 && i < steps - 3 && Math.random() < 0.34) {
          let bx = nx;
          let by = ny;
          const bSteps = 4 + Math.floor(Math.random() * 4);
          const dir = Math.random() < 0.5 ? -1 : 1;
          for (let j = 0; j < bSteps; j++) {
            const bnx = bx + dir * (14 + Math.random() * 24);
            const bny = by + dy * (0.65 + Math.random() * 0.4);
            segments.push({ x1: bx, y1: by, x2: bnx, y2: bny, width: Math.max(0.6, 1.5 - j * 0.25) });
            bx = bnx;
            by = bny;
          }
        }
        cx = nx;
        cy = ny;
      }
      return { segments, alpha: 1 };
    };

    const syncPool = (cond: Condition) => {
      const dens = DENSITY[cond] ?? 1;
      const target = Math.min(380, Math.round(((w * h) / 8200) * dens));
      while (drops.length < target) drops.push(spawn(true));
      if (drops.length > target) drops.length = target;
    };

    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      el.width = w * dpr;
      el.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      syncPool(activeCondition);
    };
    resize();
    window.addEventListener('resize', resize);

    let last = performance.now();
    let nextBolt = performance.now() + 2200 + Math.random() * 4500;
    let boltSeq: number[] = [];

    const drawSnowCrystal = (x: number, y: number, r: number, rot: number, alpha: number, dark: boolean) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = dark ? '#eef5ff' : '#ffffff';
      ctx.lineWidth = Math.max(0.9, r * 0.28);
      ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI) / 3;
        const dx = Math.cos(a) * r;
        const dy = Math.sin(a) * r;
        ctx.moveTo(-dx, -dy);
        ctx.lineTo(dx, dy);
      }
      ctx.stroke();

      // Central core
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const { condition: c, theme: th, windKmh: wind, reduced: red } = live.current;
      const wantActive = !red && DENSITY[c] != null;

      if (wantActive && c !== activeCondition) {
        activeCondition = c;
        syncPool(activeCondition);
      }

      const targetFade = wantActive ? 1 : 0;
      fade += (targetFade - fade) * (1 - Math.exp(-dt * 3.5));

      ctx.clearRect(0, 0, w, h);

      if (fade <= 0.01 && !wantActive) {
        fade = 0;
        running = false;
        return;
      }

      const renderCond = wantActive ? c : activeCondition;
      const snow = renderCond === 'snow';
      const storm = renderCond === 'storm';
      const slant = Math.max(-0.45, Math.min(0.45, wind / 85)) + (storm ? 0.16 : 0.08);
      const dark = th === 'dark';
      ctx.lineCap = 'round';

      for (const d of drops) {
        if (snow) {
          const speed = 34 + d.z * 74;
          d.y += speed * dt;
          d.phase += dt * (0.9 + d.z * 0.75);
          d.rot += d.spin * dt;
          // Aerodynamic horizontal sway
          d.x += (Math.sin(d.phase) * 24 + Math.cos(d.phase * 2.1) * 7 + slant * 42) * dt;
          const r = 1.15 + d.z * 3.6;
          const alpha = (0.52 + d.z * 0.46) * fade;

          // Mid-to-near flakes with distinct 6-spoke crystal structure
          if (d.z > 0.42 && d.z <= 0.78) {
            drawSnowCrystal(d.x, d.y, r * 1.15, d.rot, alpha, dark);
          } else {
            // Soft downy snow pellets and foreground bokeh flakes
            ctx.globalAlpha = alpha;
            ctx.fillStyle = dark ? '#eef5ff' : '#ffffff';

            if (d.z > 0.78) {
              ctx.globalAlpha = alpha * 0.34;
              ctx.beginPath();
              ctx.arc(d.x, d.y, r * 1.65, 0, Math.PI * 2);
              ctx.fill();
              ctx.globalAlpha = alpha;
            }

            ctx.beginPath();
            ctx.arc(d.x, d.y, r, 0, Math.PI * 2);
            ctx.fill();

            if (!dark) {
              ctx.strokeStyle = `rgba(100, 140, 192, ${(0.3 + d.z * 0.34) * fade})`;
              ctx.lineWidth = 0.75;
              ctx.stroke();
            }
          }
        } else {
          const speed = (renderCond === 'drizzle' ? 540 : storm ? 1120 : 920) + d.z * 720;
          d.y += speed * dt;
          d.x += speed * slant * dt;
          const len = renderCond === 'drizzle' ? d.len * 0.55 : storm ? d.len * 1.25 : d.len;
          ctx.globalAlpha = ((renderCond === 'drizzle' ? 0.24 : storm ? 0.34 : 0.28) + d.z * 0.4) * fade;
          ctx.strokeStyle = dark ? '#bfd2f5' : '#dce8f8';
          ctx.lineWidth = (storm ? 0.85 : 0.7) + d.z * 1.0;
          ctx.beginPath();
          ctx.moveTo(d.x, d.y);
          ctx.lineTo(d.x - slant * len, d.y - len);
          ctx.stroke();
        }
        if (d.y - 35 > h || d.x < -140 || d.x > w + 140) Object.assign(d, spawn(false));
      }

      // Render active lightning bolts during thunderstorms
      if (bolts.length > 0) {
        for (let i = bolts.length - 1; i >= 0; i--) {
          const b = bolts[i];
          b.alpha -= dt * 4.2;
          if (b.alpha <= 0) {
            bolts.splice(i, 1);
            continue;
          }
          // Outer electric glow
          ctx.globalAlpha = b.alpha * 0.45 * fade;
          ctx.strokeStyle = '#93c5fd';
          for (const seg of b.segments) {
            ctx.lineWidth = seg.width * 3.2;
            ctx.beginPath();
            ctx.moveTo(seg.x1, seg.y1);
            ctx.lineTo(seg.x2, seg.y2);
            ctx.stroke();
          }
          // Inner white-hot core
          ctx.globalAlpha = b.alpha * 0.92 * fade;
          ctx.strokeStyle = '#ffffff';
          for (const seg of b.segments) {
            ctx.lineWidth = seg.width;
            ctx.beginPath();
            ctx.moveTo(seg.x1, seg.y1);
            ctx.lineTo(seg.x2, seg.y2);
            ctx.stroke();
          }
        }
      }
      ctx.globalAlpha = 1;

      if (wantActive && c === 'storm') {
        if (now > nextBolt && boltSeq.length === 0) {
          boltSeq = [now, now + 110];
          nextBolt = now + 4200 + Math.random() * 5500;
        }
        if (boltSeq.length && now >= boltSeq[0]) {
          fx.flash = 0.65 + Math.random() * 0.35;
          if (bolts.length < 2) bolts.push(createLightningBolt());
          boltSeq.shift();
        }
      }
      raf = requestAnimationFrame(loop);
    };

    const wake = () => {
      if (!running) {
        running = true;
        last = performance.now();
        raf = requestAnimationFrame(loop);
      }
    };
    wakeRef.current = wake;
    if (!live.current.reduced && DENSITY[live.current.condition] != null) {
      wake();
    }

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  useEffect(() => {
    wakeRef.current?.();
  }, [condition, theme, reduced]);

  return <canvas ref={ref} className="precip-canvas" aria-hidden="true" />;
}
