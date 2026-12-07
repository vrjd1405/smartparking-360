import React from 'react';
import type { VehicleType } from '../types/parking';

interface CartoonVehicleProps {
  type?: VehicleType;
  color?: string;
  size?: 'sm' | 'md' | 'lg';
  facing?: 'up' | 'down';
  className?: string;
}

/**
 * Stylized, glossy top-down cartoon SVG vehicles for occupied parking bays.
 * Supports Sedan ('car'), Electric ('ev'), Compact ('compact'), SUV ('suv'),
 * Accessible ('handicap'), and Scooter ('scooter').
 */
export const CartoonVehicle: React.FC<CartoonVehicleProps> = ({
  type = 'car',
  color = '#f43f5e',
  size = 'md',
  facing = 'up',
  className = '',
}) => {
  const dimensions =
    size === 'sm'
      ? 'w-11 h-20'
      : size === 'lg'
      ? 'w-16 h-28'
      : 'w-14 h-24';

  const rotation = facing === 'down' ? 'rotate-180' : '';

  if (type === 'scooter') {
    return (
      <svg
        viewBox="0 0 80 130"
        className={`${dimensions} ${rotation} ${className} drop-shadow-[0_8px_12px_rgba(0,0,0,0.65)]`}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Ground shadow */}
        <ellipse cx="40" cy="68" rx="18" ry="48" fill="rgba(0,0,0,0.45)" />
        {/* Rear & Front Tires */}
        <rect x="33" y="14" width="14" height="24" rx="7" fill="#1e293b" stroke="#0f172a" strokeWidth="2" />
        <rect x="32" y="92" width="16" height="24" rx="7" fill="#1e293b" stroke="#0f172a" strokeWidth="2" />
        {/* Scooter Body */}
        <path
          d="M25 52 C25 32, 55 32, 55 52 L57 88 C57 104, 23 104, 23 88 Z"
          fill={color}
          stroke="#0f172a"
          strokeWidth="2.5"
        />
        {/* Handlebars */}
        <rect x="13" y="34" width="54" height="7" rx="3.5" fill="#334155" stroke="#0f172a" strokeWidth="2" />
        <circle cx="15" cy="37.5" r="3" fill="#94a3b8" />
        <circle cx="65" cy="37.5" r="3" fill="#94a3b8" />
        {/* Cartoon Headlight */}
        <ellipse cx="40" cy="28" rx="7" ry="5" fill="#fef08a" stroke="#f59e0b" strokeWidth="1.5" />
        {/* Windshield */}
        <path d="M27 36 Q40 24 53 36" stroke="#bae6fd" strokeWidth="3.5" strokeLinecap="round" opacity="0.85" />
        {/* Seat */}
        <rect x="29" y="58" width="22" height="30" rx="9" fill="#1e293b" stroke="#334155" strokeWidth="1.5" />
        {/* Taillight */}
        <rect x="34" y="101" width="12" height="4" rx="2" fill="#ef4444" />
      </svg>
    );
  }

  const isCompact = type === 'compact';
  const isSuv = type === 'suv' || type === 'handicap';
  const isEv = type === 'ev';

  const bodyPath = isCompact
    ? 'M18 32 C18 14, 62 14, 62 32 L63 98 C63 114, 17 114, 17 98 Z'
    : isSuv
    ? 'M15 26 C15 10, 65 10, 65 26 L66 106 C66 118, 14 118, 14 106 Z'
    : 'M16 28 C16 11, 64 11, 64 28 L64 102 C64 117, 16 117, 16 102 Z';

  return (
    <svg
      viewBox="0 0 80 130"
      className={`${dimensions} ${rotation} ${className} drop-shadow-[0_10px_14px_rgba(0,0,0,0.65)]`}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Ambient Ground Shadow */}
      <rect x="11" y="14" width="58" height="106" rx="20" fill="rgba(0,0,0,0.45)" />

      {/* Four Chunky Cartoon Tires */}
      <rect x="10" y="24" width="8" height="20" rx="4" fill="#0f172a" />
      <rect x="62" y="24" width="8" height="20" rx="4" fill="#0f172a" />
      <rect x="10" y="84" width="8" height="20" rx="4" fill="#0f172a" />
      <rect x="62" y="84" width="8" height="20" rx="4" fill="#0f172a" />

      {/* Main Car Chassis */}
      <path d={bodyPath} fill={color} stroke="#0f172a" strokeWidth="2.5" />

      {/* Glossy Side Highlight */}
      <path
        d="M21 30 L21 98"
        stroke="rgba(255,255,255,0.28)"
        strokeWidth="2.5"
        strokeLinecap="round"
      />

      {/* Side Mirrors */}
      <path d="M16 44 L8 47 L9 52 L16 50 Z" fill={color} stroke="#0f172a" strokeWidth="1.8" />
      <path d="M64 44 L72 47 L71 52 L64 50 Z" fill={color} stroke="#0f172a" strokeWidth="1.8" />

      {/* Hood Accent Lines */}
      {!isCompact && (
        <>
          <path d="M27 20 L29 36" stroke="rgba(15,23,42,0.28)" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M53 20 L51 36" stroke="rgba(15,23,42,0.28)" strokeWidth="1.8" strokeLinecap="round" />
        </>
      )}

      {/* Front Windshield */}
      <path
        d="M22 40 C26 33, 54 33, 58 40 L55 56 C46 53, 34 53, 25 56 Z"
        fill="#0f172a"
        stroke="#334155"
        strokeWidth="1.5"
      />
      {/* Windshield Cartoon Reflection */}
      <path d="M27 42 L35 51" stroke="rgba(186,230,253,0.48)" strokeWidth="3" strokeLinecap="round" />
      <path d="M34 40 L39 46" stroke="rgba(186,230,253,0.3)" strokeWidth="2" strokeLinecap="round" />

      {/* Roof Section */}
      {isCompact ? (
        <rect x="24" y="57" width="32" height="30" rx="8" fill="#f8fafc" stroke="rgba(15,23,42,0.25)" strokeWidth="1.5" />
      ) : isEv ? (
        <rect x="24" y="57" width="32" height="33" rx="7" fill="#0f172a" stroke="#22d3ee" strokeWidth="1.5" />
      ) : (
        <rect x="24" y="57" width="32" height="32" rx="7" fill={color} stroke="rgba(15,23,42,0.22)" strokeWidth="1.5" />
      )}

      {/* Sunroof / Roof Rails / EV Bolt */}
      {type === 'car' && (
        <rect x="29" y="62" width="22" height="16" rx="4" fill="#1e293b" opacity="0.85" />
      )}
      {isEv && (
        <path
          d="M42 64 L35 74 H40 L38 83 L46 72 H41 Z"
          fill="#22d3ee"
        />
      )}
      {isSuv && (
        <>
          <line x1="25" y1="56" x2="25" y2="94" stroke="#1e293b" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="55" y1="56" x2="55" y2="94" stroke="#1e293b" strokeWidth="2.5" strokeLinecap="round" />
        </>
      )}
      {type === 'handicap' && (
        <circle cx="40" cy="73" r="8" fill="#0284c7" stroke="#e0f2fe" strokeWidth="1.2" />
      )}

      {/* Rear Window */}
      <path
        d="M25 91 C33 88, 47 88, 55 91 L57 101 C47 104, 33 104, 23 101 Z"
        fill="#0f172a"
        stroke="#334155"
        strokeWidth="1.5"
      />

      {/* Glowing Cartoon Headlights */}
      {isEv ? (
        <path d="M23 17 Q40 13 57 17" stroke="#67e8f9" strokeWidth="3.5" strokeLinecap="round" />
      ) : (
        <>
          <ellipse cx="25" cy="18" rx="5" ry="3" fill="#fef08a" />
          <ellipse cx="55" cy="18" rx="5" ry="3" fill="#fef08a" />
        </>
      )}

      {/* Glowing Brake / Taillights */}
      <rect x="20" y="109" width="11" height="3.5" rx="1.7" fill="#ef4444" />
      <rect x="49" y="109" width="11" height="3.5" rx="1.7" fill="#ef4444" />
    </svg>
  );
};

/**
 * Cute cartoon traffic cone for reserved bays
 */
export const ReservedConeIcon: React.FC<{ className?: string }> = ({ className = 'w-12 h-12' }) => (
  <svg viewBox="0 0 64 64" className={`${className} drop-shadow-[0_6px_10px_rgba(0,0,0,0.5)]`} fill="none">
    {/* Base plate */}
    <rect x="12" y="48" width="40" height="8" rx="3" fill="#d97706" stroke="#0f172a" strokeWidth="2" />
    {/* Cone body */}
    <path d="M19 48 L27 14 C27.5 12, 36.5 12, 37 14 L45 48 Z" fill="#f97316" stroke="#0f172a" strokeWidth="2" />
    {/* Reflective white stripes */}
    <path d="M23.5 30 L40.5 30 L42 36 L22 36 Z" fill="#f8fafc" />
    <path d="M25.5 20 L38.5 20 L39.5 25 L24.5 25 Z" fill="#f8fafc" />
    {/* Highlight */}
    <path d="M29 16 L24 44" stroke="rgba(255,255,255,0.35)" strokeWidth="2" strokeLinecap="round" />
  </svg>
);
