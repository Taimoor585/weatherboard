import { useId } from 'react';
import type { Condition } from '../lib/conditions';

interface Props {
  condition: Condition;
  isDay?: boolean;
  size?: number;
  className?: string;
  title?: string;
  /** static = no looping animation (dense lists) */
  still?: boolean;
}

const CLOUD = 'M19 48H46A9 9 0 0 0 47.5 30.1A13 13 0 0 0 23.6 27.4A10.5 10.5 0 0 0 19 48Z';

/**
 * Hand-built animated SVG weather icons. Every part animates with CSS
 * (transform/opacity only, so it stays on the compositor).
 */
export function WeatherIcon({ condition, isDay = true, size = 64, className = '', title, still }: Props) {
  const uid = useId().replace(/:/g, '');
  const id = (n: string) => `${n}-${uid}`;

  const precip = condition === 'rain' || condition === 'drizzle' || condition === 'storm' || condition === 'snow';
  const showSun = isDay && (condition === 'clear' || condition === 'partly');
  const showMoon = !isDay && (condition === 'clear' || condition === 'partly');
  const showCloud = condition !== 'clear';
  const cloudTone =
    condition === 'storm' ? 'storm' : condition === 'rain' || condition === 'drizzle' ? 'rain' : 'soft';

  const sunTransform = condition === 'partly' ? 'translate(-9 -9) scale(0.78)' : undefined;
  const sunOrigin = condition === 'partly' ? undefined : undefined;
  const cloudTransform = precip ? 'translate(0 -7)' : condition === 'partly' ? 'translate(3 3)' : condition === 'fog' ? 'translate(0 -6)' : undefined;

  const useShadowFilter = size >= 56;

  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={`wi ${still ? 'wi--still' : ''} ${className}`}
      role="img"
      aria-label={title ?? condition}
    >
      <defs>
        <radialGradient id={id('sun')} cx="40%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#ffe9a3" />
          <stop offset="55%" stopColor="#ffc35c" />
          <stop offset="100%" stopColor="#ff9142" />
        </radialGradient>
        <radialGradient id={id('glow')} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffcf73" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#ffcf73" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id('moon')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#eef3ff" />
          <stop offset="45%" stopColor="#a7befa" />
          <stop offset="100%" stopColor="#6987e3" />
        </linearGradient>
        <linearGradient id={id('cloud-soft')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#d9e3f3" />
        </linearGradient>
        <linearGradient id={id('cloud-rain')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#eef2f8" />
          <stop offset="100%" stopColor="#a8b6cb" />
        </linearGradient>
        <linearGradient id={id('cloud-storm')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#c4ccda" />
          <stop offset="100%" stopColor="#6c7891" />
        </linearGradient>
        <linearGradient id={id('drop')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#7fb2ff" stopOpacity="0.2" />
          <stop offset="100%" stopColor="#4c86f0" />
        </linearGradient>
        <linearGradient id={id('flake-core')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#e0edff" />
        </linearGradient>
        <linearGradient id={id('bolt')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fff3a8" />
          <stop offset="100%" stopColor="#ffb22e" />
        </linearGradient>
        <mask id={id('crescent')}>
          <rect width="64" height="64" fill="#fff" />
          <circle cx="40" cy="23" r="11" fill="#000" />
        </mask>
        {useShadowFilter && (
          <filter id={id('shadow')} x="-20%" y="-20%" width="140%" height="160%">
            <feDropShadow dx="0" dy="2.5" stdDeviation="2.2" floodColor="#2a3d66" floodOpacity="0.18" />
          </filter>
        )}
      </defs>

      {showSun && (
        <g transform={sunTransform} style={{ transformOrigin: sunOrigin }}>
          <circle cx="32" cy="32" r="24" fill={`url(#${id('glow')})`} className="wi-glow" />
          <g className="wi-rays">
            {Array.from({ length: 8 }).map((_, i) => (
              <line
                key={i}
                x1="32"
                y1="9"
                x2="32"
                y2="13.5"
                stroke="#ffb547"
                strokeWidth="2.6"
                strokeLinecap="round"
                transform={`rotate(${i * 45} 32 32)`}
              />
            ))}
          </g>
          <circle cx="32" cy="32" r="11.5" fill={`url(#${id('sun')})`} className="wi-sun-core" />
        </g>
      )}

      {showMoon && (
        <g transform={condition === 'partly' ? 'translate(-8 -9) scale(0.8)' : undefined}>
          <circle cx="32" cy="32" r="22" fill="#6b8cf5" opacity="0.16" className="wi-glow" />
          <circle
            cx="32"
            cy="30"
            r="14"
            fill={`url(#${id('moon')})`}
            mask={`url(#${id('crescent')})`}
            filter={useShadowFilter ? `url(#${id('shadow')})` : undefined}
            className="wi-moon"
          />
          <circle className="wi-star" cx="48" cy="38" r="1.4" fill="#f6b94d" />
          <circle className="wi-star wi-star--2" cx="14" cy="18" r="1.15" fill="#7c9df7" />
          <circle className="wi-star wi-star--3" cx="50" cy="14" r="1.05" fill="#f6b94d" />
        </g>
      )}

      {showCloud && (
        <g transform={cloudTransform}>
          {condition === 'cloudy' && (
            <path d={CLOUD} transform="translate(9 -7) scale(0.72)" fill={`url(#${id('cloud-rain')})`} opacity="0.85" className="wi-cloud wi-cloud--back" />
          )}
          <path d={CLOUD} fill={`url(#${id('cloud-' + cloudTone)})`} filter={useShadowFilter ? `url(#${id('shadow')})` : undefined} className="wi-cloud" />
        </g>
      )}

      {(condition === 'rain' || condition === 'storm') && (
        <g>
          {[22, 31, 40].map((x, i) => (
            <line
              key={x}
              x1={x}
              y1="45"
              x2={x - 2.5}
              y2="52"
              stroke={`url(#${id('drop')})`}
              strokeWidth="2.6"
              strokeLinecap="round"
              className="wi-drop"
              style={{ animationDelay: `${i * 0.28}s` }}
            />
          ))}
        </g>
      )}

      {condition === 'drizzle' &&
        [21, 28, 35, 42].map((x, i) => (
          <circle key={x} cx={x} cy={47 + (i % 2) * 3} r="1.5" fill="#5b8ff2" className="wi-drop wi-drop--fine" style={{ animationDelay: `${i * 0.22}s` }} />
        ))}

      {condition === 'snow' && (
        <g className="wi-snow-wrap">
          {/* Flake 1 - Left */}
          <g className="wi-flake wi-flake--1">
            <g transform="translate(23 45)">
              <circle cx="0" cy="0" r="1.3" fill={`url(#${id('flake-core')})`} />
              <line x1="0" y1="-3.4" x2="0" y2="3.4" stroke="#689ff3" strokeWidth="1.2" strokeLinecap="round" />
              <line x1="-2.94" y1="-1.7" x2="2.94" y2="1.7" stroke="#689ff3" strokeWidth="1.2" strokeLinecap="round" />
              <line x1="-2.94" y1="1.7" x2="2.94" y2="-1.7" stroke="#689ff3" strokeWidth="1.2" strokeLinecap="round" />
            </g>
          </g>
          {/* Flake 2 - Center Main */}
          <g className="wi-flake wi-flake--2">
            <g transform="translate(33 46)">
              <circle cx="0" cy="0" r="1.5" fill={`url(#${id('flake-core')})`} />
              <line x1="0" y1="-4" x2="0" y2="4" stroke="#5291f0" strokeWidth="1.3" strokeLinecap="round" />
              <line x1="-3.46" y1="-2" x2="3.46" y2="2" stroke="#5291f0" strokeWidth="1.3" strokeLinecap="round" />
              <line x1="-3.46" y1="2" x2="3.46" y2="-2" stroke="#5291f0" strokeWidth="1.3" strokeLinecap="round" />
              {/* Delicate crystalline accent tips */}
              <circle cx="0" cy="-4" r="0.65" fill="#7eb3f8" />
              <circle cx="0" cy="4" r="0.65" fill="#7eb3f8" />
              <circle cx="-3.46" cy="-2" r="0.65" fill="#7eb3f8" />
              <circle cx="3.46" cy="2" r="0.65" fill="#7eb3f8" />
              <circle cx="-3.46" cy="2" r="0.65" fill="#7eb3f8" />
              <circle cx="3.46" cy="-2" r="0.65" fill="#7eb3f8" />
            </g>
          </g>
          {/* Flake 3 - Right */}
          <g className="wi-flake wi-flake--3">
            <g transform="translate(43 45)">
              <circle cx="0" cy="0" r="1.3" fill={`url(#${id('flake-core')})`} />
              <line x1="0" y1="-3.4" x2="0" y2="3.4" stroke="#689ff3" strokeWidth="1.2" strokeLinecap="round" />
              <line x1="-2.94" y1="-1.7" x2="2.94" y2="1.7" stroke="#689ff3" strokeWidth="1.2" strokeLinecap="round" />
              <line x1="-2.94" y1="1.7" x2="2.94" y2="-1.7" stroke="#689ff3" strokeWidth="1.2" strokeLinecap="round" />
            </g>
          </g>
          {/* Soft floating snow flurries */}
          <circle cx="28" cy="52" r="1.1" fill="#8cbcf8" className="wi-flake wi-flake--dot1" />
          <circle cx="38" cy="51" r="1.1" fill="#8cbcf8" className="wi-flake wi-flake--dot2" />
        </g>
      )}

      {condition === 'storm' && (
        <path d="M34 36 L26 48 H32 L28.5 59 L39.5 44.5 H33.5 L37 36 Z" fill={`url(#${id('bolt')})`} className="wi-bolt" />
      )}

      {condition === 'fog' &&
        [44, 50, 56].map((y, i) => (
          <line
            key={y}
            x1={14 + i * 3}
            y1={y}
            x2={50 - i * 2}
            y2={y}
            stroke="#a9b6c9"
            strokeWidth="2.6"
            strokeLinecap="round"
            className="wi-fogline"
            style={{ animationDelay: `${i * 0.5}s` }}
          />
        ))}
    </svg>
  );
}
