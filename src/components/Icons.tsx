import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { C } from '../lib/theme';

type P = { size?: number; color?: string; width?: number };

export const Shield = ({ size = 22, color = C.patrol, width = 2.2 }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z" stroke={color} strokeWidth={width} strokeLinejoin="round" />
  </Svg>
);

// Road-sign style warning triangle: white fill, red border, dark exclamation mark.
export const HazardSign = ({ size = 24 }: P) => (
  <Svg width={size} height={size * 0.92} viewBox="0 0 24 22">
    <Path d="M12 2l10 18H2z" fill="#FFFFFF" stroke={C.hazard} strokeWidth={2.4} strokeLinejoin="round" />
    <Path d="M12 9v5M12 16.5v.5" stroke="#1A1A1A" strokeWidth={2} strokeLinecap="round" />
  </Svg>
);

export const Snowflake = ({ size = 22, color = C.ice, width = 2.2 }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 2v20M2 12h20M5 5l14 14M19 5L5 19" stroke={color} strokeWidth={width} strokeLinecap="round" />
  </Svg>
);

export const Fish = ({ size = 22, color = C.bite, width = 2.2 }: P) => (
  <Svg width={size * 1.08} height={size} viewBox="0 0 26 24" fill="none">
    <Path d="M2 12c4-5 9-6 14-3l6-4v14l-6-4c-5 3-10 2-14-3z" stroke={color} strokeWidth={width} strokeLinejoin="round" />
  </Svg>
);

export const Plus = ({ size = 22, color = C.reportInk, width = 2.6 }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 5v14M5 12h14" stroke={color} strokeWidth={width} strokeLinecap="round" />
  </Svg>
);

export const Pin = ({ size = 20, color = C.ink }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 21s7-6 7-12a7 7 0 10-14 0c0 6 7 12 7 12z" stroke={color} strokeWidth={2} />
    <Circle cx={12} cy={9} r={2.5} stroke={color} strokeWidth={2} />
  </Svg>
);

export const Star = ({ size = 20, color = C.ink, filled = false }: P & { filled?: boolean }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? color : 'none'}>
    <Path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" stroke={color} strokeWidth={2} strokeLinejoin="round" />
  </Svg>
);

export const RulesIcon = ({ size = 22, color = C.ink }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M5 4h11l3 3v13H5z" stroke={color} strokeWidth={2} strokeLinejoin="round" />
    <Path d="M8 10h8M8 14h8M8 18h5" stroke={color} strokeWidth={2} />
  </Svg>
);

export const Bell = ({ size = 22, color = C.ink }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M6 16V11a6 6 0 1112 0v5l2 2H4z" stroke={color} strokeWidth={2} strokeLinejoin="round" />
    <Path d="M10 20a2 2 0 004 0" stroke={color} strokeWidth={2} />
  </Svg>
);

export const MapIcon = ({ size = 22, color = C.ink }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z" stroke={color} strokeWidth={2} strokeLinejoin="round" />
    <Path d="M9 4v14M15 6v14" stroke={color} strokeWidth={2} />
  </Svg>
);

export const Layers = ({ size = 22, color = C.ink }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 3l9 5-9 5-9-5z" stroke={color} strokeWidth={2} strokeLinejoin="round" />
    <Path d="M3 13l9 5 9-5" stroke={color} strokeWidth={2} strokeLinejoin="round" />
  </Svg>
);

export const Locate = ({ size = 24, color = C.me }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx={12} cy={12} r={6} stroke={color} strokeWidth={2.2} />
    <Circle cx={12} cy={12} r={2} fill={color} />
    <Path d="M12 2v3M12 19v3M2 12h3M19 12h3" stroke={color} strokeWidth={2.2} strokeLinecap="round" />
  </Svg>
);

export const Search = ({ size = 20, color = C.muted }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx={11} cy={11} r={7} stroke={color} strokeWidth={2.2} />
    <Path d="M16.5 16.5L21 21" stroke={color} strokeWidth={2.2} strokeLinecap="round" />
  </Svg>
);

export const Globe = ({ size = 16, color = C.ink }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx={12} cy={12} r={9.5} stroke={color} strokeWidth={2} />
    <Path d="M2.5 12h19M12 2.5c3 3 3 16 0 19M12 2.5c-3 3-3 16 0 19" stroke={color} strokeWidth={2} />
  </Svg>
);

export const CloseIcon = ({ size = 20, color = C.ink }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M6 6l12 12M18 6L6 18" stroke={color} strokeWidth={2.4} strokeLinecap="round" />
  </Svg>
);

export const BackIcon = ({ size = 22, color = C.muted }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M15 5l-7 7 7 7" stroke={color} strokeWidth={2.2} strokeLinecap="round" />
  </Svg>
);

export const Ticket = ({ size = 22, color = '#FFFFFF' }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x={3} y={6} width={18} height={12} rx={2} stroke={color} strokeWidth={2} />
    <Path d="M8 6v12" stroke={color} strokeWidth={2} strokeDasharray="2 2" />
  </Svg>
);

export const Moon = ({ size = 20, color = C.muted }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M20 14A8 8 0 019 3a8 8 0 1011 11z" stroke={color} strokeWidth={2} />
  </Svg>
);

export const Check = ({ size = 22, color = '#FFFFFF' }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M5 12l5 5 9-10" stroke={color} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const Download = ({ size = 22, color = C.ink }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 4v11M7 10l5 5 5-5M5 20h14" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const External = ({ size = 16, color = C.ink }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5" stroke={color} strokeWidth={2.2} strokeLinecap="round" />
  </Svg>
);

export const Basket = ({ size = 22, color = C.ink }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M6 8h12l-1 12H7z" stroke={color} strokeWidth={2} strokeLinejoin="round" />
    <Path d="M9 8V6a3 3 0 016 0v2" stroke={color} strokeWidth={2} />
  </Svg>
);

export const FloatLogo = ({ size = 26, dark = true }: P & { dark?: boolean }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M12 2c3 0 5 3 5 7H7c0-4 2-7 5-7z" fill={C.brand} />
    <Path d="M7 9h10c0 5-2 9-5 9s-5-4-5-9z" fill={dark ? C.ink : '#FFFFFF'} />
    <Path d="M12 18v4" stroke={dark ? C.ink : '#FFFFFF'} strokeWidth={2} />
  </Svg>
);

export function TypeIcon({ type, size = 22, color }: { type: 'patrol' | 'hazard' | 'ice' | 'bite'; size?: number; color?: string }) {
  if (type === 'patrol') return <Shield size={size} color={color ?? C.patrol} />;
  if (type === 'hazard') return <HazardSign size={size} />;
  if (type === 'ice') return <Snowflake size={size} color={color ?? C.ice} />;
  return <Fish size={size} color={color ?? C.bite} />;
}

export const Lightbulb = ({ size = 22, color = C.report }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M9 18h6M10 21h4M12 3a6 6 0 00-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0012 3z" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);
