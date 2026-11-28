import type { Condition } from './conditions';
import type { Theme } from '../hooks/useTheme';

export interface SkyPalette {
  top: string;
  horizon: string;
  bottom: string;
  cloud: string;
  shadow: string;
  cover: number; // 0..1 cloud coverage
  speed: number; // drift multiplier
  stars: number; // 0..1
  sun: string; // glow colour (sun or moon)
  sunStrength: number;
  sunPos: [number, number]; // normalized [x, y] celestial position
}

type Table = Record<Condition, SkyPalette>;

const light: Table = {
  clear: {
    top: '#2e6ec2',
    horizon: '#6ca6e6',
    bottom: '#c6dff8',
    cloud: '#ffffff',
    shadow: '#84b0e0',
    cover: 0.16,
    speed: 0.65,
    stars: 0,
    sun: '#fff3cf',
    sunStrength: 0.55,
    sunPos: [0.22, 0.86],
  },
  partly: {
    top: '#3876c7',
    horizon: '#78aee8',
    bottom: '#cde2f7',
    cloud: '#ffffff',
    shadow: '#7aa0cf'.replace('', ''),
    cover: 0.44,
    speed: 0.82,
    stars: 0,
    sun: '#ffeec4',
    sunStrength: 0.44,
    sunPos: [0.26, 0.84],
  },
  cloudy: {
    top: '#587296',
    horizon: '#889fb8',
    bottom: '#c4d2e1',
    cloud: '#f6f9fd',
    shadow: '#657c9c',
    cover: 0.76,
    speed: 0.78,
    stars: 0,
    sun: '#f5ead6',
    sunStrength: 0.18,
    sunPos: [0.34, 0.83],
  },
  fog: {
    top: '#6d85a1',
    horizon: '#9ab0c7',
    bottom: '#d2dde8',
    cloud: '#eef3f8',
    shadow: '#7c92ab',
    cover: 0.68,
    speed: 0.38,
    stars: 0,
    sun: '#f7eedc',
    sunStrength: 0.15,
    sunPos: [0.38, 0.82],
  },
  drizzle: {
    top: '#4c6687',
    horizon: '#7790ae',
    bottom: '#b2c3d6',
    cloud: '#e4ecf5',
    shadow: '#566e8f',
    cover: 0.76,
    speed: 0.95,
    stars: 0,
    sun: '#e8eef5',
    sunStrength: 0.1,
    sunPos: [0.3, 0.84],
  },
  rain: {
    top: '#3a5270',
    horizon: '#627b99',
    bottom: '#9db1c8',
    cloud: '#d6e1ee',
    shadow: '#425978',
    cover: 0.86,
    speed: 1.2,
    stars: 0,
    sun: '#d8e4f2',
    sunStrength: 0.06,
    sunPos: [0.3, 0.84],
  },
  snow: {
    top: '#52739c',
    horizon: '#84a3c7',
    bottom: '#c5d9ed',
    cloud: '#ffffff',
    shadow: '#6b8ab0',
    cover: 0.82,
    speed: 0.58,
    stars: 0,
    sun: '#eef5ff',
    sunStrength: 0.18,
    sunPos: [0.28, 0.85],
  },
  storm: {
    top: '#273850',
    horizon: '#485c78',
    bottom: '#7d91ab',
    cloud: '#b3c2d4',
    shadow: '#2d3f59',
    cover: 0.92,
    speed: 1.55,
    stars: 0,
    sun: '#cbd8e8',
    sunStrength: 0.03,
    sunPos: [0.34, 0.84],
  },
};

const dark: Table = {
  clear: {
    top: '#04070f',
    horizon: '#0c1530',
    bottom: '#1c1b42',
    cloud: '#26315a',
    shadow: '#0a1022',
    cover: 0.14,
    speed: 0.6,
    stars: 1,
    sun: '#94adff',
    sunStrength: 0.42,
    sunPos: [0.78, 0.84],
  },
  partly: {
    top: '#060a14',
    horizon: '#0f1833',
    bottom: '#1c1e42',
    cloud: '#2c365e',
    shadow: '#0b1122',
    cover: 0.42,
    speed: 0.8,
    stars: 0.65,
    sun: '#94adff',
    sunStrength: 0.32,
    sunPos: [0.76, 0.83],
  },
  cloudy: {
    top: '#090d18',
    horizon: '#141b2e',
    bottom: '#1d2338',
    cloud: '#2c344f',
    shadow: '#0d111d',
    cover: 0.76,
    speed: 0.8,
    stars: 0.12,
    sun: '#8fa8ff',
    sunStrength: 0.1,
    sunPos: [0.74, 0.82],
  },
  fog: {
    top: '#0c1019',
    horizon: '#191e2b',
    bottom: '#232836',
    cloud: '#2f3647',
    shadow: '#151922',
    cover: 0.64,
    speed: 0.4,
    stars: 0.05,
    sun: '#8fa8ff',
    sunStrength: 0.08,
    sunPos: [0.72, 0.82],
  },
  drizzle: {
    top: '#070b14',
    horizon: '#121a2b',
    bottom: '#1a2334',
    cloud: '#273147',
    shadow: '#0a0f19',
    cover: 0.74,
    speed: 1,
    stars: 0.05,
    sun: '#8fa8ff',
    sunStrength: 0.05,
    sunPos: [0.74, 0.82],
  },
  rain: {
    top: '#060912',
    horizon: '#0f1727',
    bottom: '#172030',
    cloud: '#242e45',
    shadow: '#080c15',
    cover: 0.86,
    speed: 1.3,
    stars: 0,
    sun: '#8fa8ff',
    sunStrength: 0,
    sunPos: [0.74, 0.82],
  },
  snow: {
    top: '#050c18',
    horizon: '#0d182e',
    bottom: '#18243c',
    cloud: '#2c3d63',
    shadow: '#080e1c',
    cover: 0.8,
    speed: 0.6,
    stars: 0.12,
    sun: '#a9bcff',
    sunStrength: 0.12,
    sunPos: [0.75, 0.83],
  },
  storm: {
    top: '#03050b',
    horizon: '#0a0e1a',
    bottom: '#131929',
    cloud: '#1e2437',
    shadow: '#04060c',
    cover: 0.92,
    speed: 1.8,
    stars: 0,
    sun: '#8fa8ff',
    sunStrength: 0,
    sunPos: [0.74, 0.82],
  },
};

export function palette(theme: Theme, condition: Condition): SkyPalette {
  return (theme === 'dark' ? dark : light)[condition];
}

export function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

/** Shared, mutable effect state so the precipitation layer can trigger lightning in the sky shader. */
export const fx = { flash: 0 };
