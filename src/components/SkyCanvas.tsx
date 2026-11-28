import { useEffect, useRef } from 'react';
import type { Condition } from '../lib/conditions';
import { fx, hexToRgb, palette } from '../lib/sky';
import type { Theme } from '../hooks/useTheme';

const VERT = `
attribute vec2 p;
varying vec2 vUv;
void main(){ vUv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }
`;

const FRAG = `
precision mediump float;
varying vec2 vUv;
uniform vec2 uRes;
uniform float uTime;
uniform vec3 uTop, uHorizon, uBottom, uCloud, uShadow, uSun;
uniform float uCover, uSpeed, uStars, uSunStrength, uScroll, uFlash;
uniform vec2 uMouse, uSunPos;

float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm4(vec2 p){
  float v = 0.0, a = 0.5;
  mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 4; i++){ v += a * noise(p); p = m * p; a *= 0.5; }
  return v;
}
float fbm3(vec2 p){
  float v = 0.0, a = 0.5;
  mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 3; i++){ v += a * noise(p); p = m * p; a *= 0.5; }
  return v;
}

void main(){
  vec2 uv = vUv;
  float aspect = uRes.x / uRes.y;
  vec2 p = vec2(uv.x * aspect, uv.y);

  // Realistic atmospheric vertical gradient with Rayleigh horizon scattering
  float y = clamp(uv.y + uScroll * 0.05, 0.0, 1.0);
  vec3 col = mix(uBottom, uHorizon, smoothstep(0.0, 0.48, y));
  col = mix(col, uTop, smoothstep(0.36, 1.0, y));

  // Celestial sun / moon glow with broad atmospheric Mie scattering
  vec2 sp = vec2(uSunPos.x * aspect, uSunPos.y) + uMouse * 0.014;
  float d = length(p - sp);
  float sunHalo = 0.34 * exp(-d * 1.65) + 0.24 * exp(-d * 4.5);
  float moonDisc = 0.45 * smoothstep(0.068, 0.054, d) * step(0.45, uStars);
  col += uSun * uSunStrength * (sunHalo + moonDisc);

  // Subtle crepuscular sunbeams in daytime clear/partly skies
  float angle = atan(p.y - sp.y, p.x - sp.x);
  float rays = (0.5 + 0.5 * sin(angle * 7.0 + uTime * 0.08)) * (0.5 + 0.5 * sin(angle * 13.0 - uTime * 0.05));
  col += uSun * uSunStrength * (1.0 - step(0.2, uStars)) * rays * 0.09 * exp(-d * 2.1);

  // Twinkling starfield (dark theme)
  if (uStars > 0.01) {
    vec2 g = (p + uMouse * 0.004) * 145.0;
    vec2 id = floor(g);
    float h = hash(id);
    float s = step(0.986, h) * smoothstep(0.42, 0.0, length(fract(g) - 0.5));
    float tw = 0.55 + 0.45 * sin(uTime * (1.2 + h * 2.0) + h * 60.0);
    col += s * tw * uStars * smoothstep(0.25, 0.95, uv.y) * 0.9;
  }

  // Far volumetric cloud layer with domain warping and top/base lighting
  float t = uTime * uSpeed;
  vec2 q = p * vec2(1.05, 2.15) + vec2(t * 0.016, uScroll * 0.1) + uMouse * 0.022;
  float warp = fbm3(q * 0.72 + t * 0.005);
  float n1 = fbm4(q * 1.35 + warp * 0.85);
  float c1 = smoothstep(0.98 - uCover * 0.95, 1.24 - uCover * 0.58, n1);
  c1 *= smoothstep(-0.15, 0.58, uv.y + uCover * 0.38);
  // Top edges of clouds catch direct light; lower bellies take ambient shadow
  float lightGrad1 = smoothstep(0.24, 0.84, n1 + (uv.y - 0.46) * 0.34);
  vec3 cloud1 = mix(uShadow, uCloud, lightGrad1);
  col = mix(col, cloud1, c1 * 0.84);

  // Near cumulus cloud layer — richer parallax and sculptural depth
  vec2 q2 = p * vec2(0.72, 1.45) + vec2(t * 0.028 + 7.3, uScroll * 0.22 + 2.1) + uMouse * 0.048;
  float n2 = fbm4(q2 * 1.12);
  float c2 = smoothstep(1.02 - uCover * 0.82, 1.28 - uCover * 0.52, n2);
  c2 *= smoothstep(0.04, 0.78, uv.y + uCover * 0.25);
  float lightGrad2 = smoothstep(0.28, 0.88, n2 + (uv.y - 0.48) * 0.36);
  vec3 cloud2 = mix(uShadow, uCloud, lightGrad2);
  col = mix(col, cloud2, c2 * 0.64);

  // Silver lining specular rim toward the sun/moon
  col += uSun * uSunStrength * 0.22 * (c1 * 0.7 + c2 * 0.3) * exp(-d * 2.5);

  // Sheet lightning illumination during thunderstorms
  col = mix(col, vec3(0.93, 0.95, 1.0), uFlash * 0.55 * (0.55 + 0.45 * c1));

  // Subtle atmospheric vignette + dithering to prevent 8-bit banding
  col *= 1.0 - 0.05 * length(uv - vec2(0.5, 0.58));
  col += (hash(gl_FragCoord.xy + fract(uTime) * 91.0) - 0.5) / 255.0 * 1.8;
  gl_FragColor = vec4(col, 1.0);
}
`;

const KEYS = ['top', 'horizon', 'bottom', 'cloud', 'shadow', 'sun'] as const;

interface Props {
  theme: Theme;
  condition: Condition;
  reduced: boolean;
}

/**
 * Full-viewport WebGL sky: layered volumetric clouds, sun/moon glow, twinkling stars,
 * and smooth palette interpolation across both weather condition changes and theme switches.
 */
export function SkyCanvas({ theme, condition, reduced }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const target = useRef({ theme, condition });
  const themeMorphing = useRef(false);
  const snap = useRef(true);

  useEffect(() => {
    if (target.current.theme !== theme) {
      // Smoothly interpolate sky colors on theme switch instead of jarring snap
      themeMorphing.current = true;
    }
    target.current = { theme, condition };
  }, [theme, condition]);

  useEffect(() => {
    const el = canvas.current!;
    const gl = el.getContext('webgl', {
      antialias: false,
      alpha: false,
      depth: false,
      stencil: false,
      powerPreference: 'low-power',
      preserveDrawingBuffer: false,
    });
    if (!gl) {
      el.style.display = 'none';
      return;
    }
    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
      return s;
    };
    let prog: WebGLProgram;
    try {
      prog = gl.createProgram()!;
      gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
      gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(prog);
      gl.useProgram(prog);
    } catch (e) {
      console.warn('[sky] WebGL unavailable, using CSS gradient', e);
      el.style.display = 'none';
      return;
    }
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const u = (n: string) => gl.getUniformLocation(prog, n);
    const U = {
      res: u('uRes'), time: u('uTime'), top: u('uTop'), horizon: u('uHorizon'), bottom: u('uBottom'),
      cloud: u('uCloud'), shadow: u('uShadow'), sun: u('uSun'), cover: u('uCover'), speed: u('uSpeed'),
      stars: u('uStars'), sunStrength: u('uSunStrength'), scroll: u('uScroll'), flash: u('uFlash'),
      mouse: u('uMouse'), sunPos: u('uSunPos'),
    };

    const p0 = palette(target.current.theme, target.current.condition);
    const cur = {
      top: hexToRgb(p0.top), horizon: hexToRgb(p0.horizon), bottom: hexToRgb(p0.bottom),
      cloud: hexToRgb(p0.cloud), shadow: hexToRgb(p0.shadow), sun: hexToRgb(p0.sun),
      cover: p0.cover, speed: p0.speed, stars: p0.stars, sunStrength: p0.sunStrength,
      sunPos: [...p0.sunPos] as [number, number],
    };
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    let scroll = 0;
    let flash = 0;

    const resize = () => {
      // Render at half-resolution: clouds are naturally soft, keeping GPU usage ultra-light on low-end devices
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const scale = dpr * (window.innerWidth < 768 ? 0.42 : 0.5);
      el.width = Math.max(1, Math.floor(window.innerWidth * scale));
      el.height = Math.max(1, Math.floor(window.innerHeight * scale));
      gl.viewport(0, 0, el.width, el.height);
    };
    resize();
    window.addEventListener('resize', resize);
    const onMove = (e: PointerEvent) => {
      mouse.tx = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.ty = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener('pointermove', onMove, { passive: true });

    let raf = 0;
    let last = performance.now();
    const start = last - Math.random() * 50000;
    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const tgt = palette(target.current.theme, target.current.condition);
      const rate = themeMorphing.current ? 5.2 : 2.4;
      const k = snap.current ? 1 : 1 - Math.exp(-dt * rate);
      snap.current = false;

      let maxDiff = 0;
      for (const key of KEYS) {
        const to = hexToRgb(tgt[key]);
        const c = cur[key];
        for (let i = 0; i < 3; i++) {
          const diff = to[i] - c[i];
          c[i] += diff * k;
          maxDiff = Math.max(maxDiff, Math.abs(diff));
        }
      }
      if (maxDiff < 0.005) themeMorphing.current = false;

      cur.cover += (tgt.cover - cur.cover) * k;
      cur.speed += (tgt.speed - cur.speed) * k;
      cur.stars += (tgt.stars - cur.stars) * k;
      cur.sunStrength += (tgt.sunStrength - cur.sunStrength) * k;
      cur.sunPos[0] += (tgt.sunPos[0] - cur.sunPos[0]) * k;
      cur.sunPos[1] += (tgt.sunPos[1] - cur.sunPos[1]) * k;

      mouse.x += (mouse.tx - mouse.x) * (1 - Math.exp(-dt * 2.5));
      mouse.y += (mouse.ty - mouse.y) * (1 - Math.exp(-dt * 2.5));
      flash = Math.max(fx.flash, flash * Math.exp(-dt * 7));
      fx.flash = 0;

      gl.uniform2f(U.res, el.width, el.height);
      gl.uniform1f(U.time, (now - start) / 1000);
      gl.uniform3fv(U.top, cur.top);
      gl.uniform3fv(U.horizon, cur.horizon);
      gl.uniform3fv(U.bottom, cur.bottom);
      gl.uniform3fv(U.cloud, cur.cloud);
      gl.uniform3fv(U.shadow, cur.shadow);
      gl.uniform3fv(U.sun, cur.sun);
      gl.uniform1f(U.cover, cur.cover);
      gl.uniform1f(U.speed, cur.speed);
      gl.uniform1f(U.stars, cur.stars);
      gl.uniform1f(U.sunStrength, cur.sunStrength);
      gl.uniform1f(U.scroll, scroll);
      gl.uniform1f(U.flash, flash);
      gl.uniform2f(U.mouse, mouse.x, mouse.y);
      gl.uniform2f(U.sunPos, cur.sunPos[0], cur.sunPos[1]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!reduced) raf = requestAnimationFrame(draw);
    };
    if (reduced) {
      const id = window.setInterval(() => {
        snap.current = true;
        draw(performance.now());
      }, 400);
      draw(performance.now());
      return () => {
        window.clearInterval(id);
        window.removeEventListener('resize', resize);
        window.removeEventListener('pointermove', onMove);
      };
    }
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
    };
  }, [reduced]);

  return <canvas ref={canvas} className="sky-canvas" aria-hidden="true" />;
}
