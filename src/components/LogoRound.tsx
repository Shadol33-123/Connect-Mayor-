import React from 'react';

type Props = {
  className?: string;
  title?: string;
};

// Inline SVG to avoid public-path issues and ensure consistent rendering
export default function LogoRound({ className, title = 'Ilustración Connect' }: Props) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 512 512"
      role="img"
      aria-label={title}
      className={className}
      width="100%"
      height="100%"
    >
      <defs>
        <radialGradient id="bg" cx="50%" cy="40%" r="70%">
          <stop offset="0%" stopColor="#e0f2fe" />
          <stop offset="100%" stopColor="#93c5fd" />
        </radialGradient>
        <filter id="soft" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="1" />
        </filter>
        <linearGradient id="mark" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0%" stopColor="#22d3ee" />
          <stop offset="100%" stopColor="#6366f1" />
        </linearGradient>
      </defs>
      <circle cx="256" cy="256" r="220" fill="url(#bg)" />
      <circle cx="256" cy="256" r="220" fill="none" stroke="#ffffff" strokeOpacity="0.85" strokeWidth="8" />
      <g>
        <circle cx="186" cy="210" r="34" fill="#ffffff" />
        <circle cx="326" cy="302" r="34" fill="#ffffff" />
        <path d="M214 232 C 240 252, 266 270, 294 286" fill="none" stroke="url(#mark)" strokeWidth="18" strokeLinecap="round" />
      </g>
      <circle cx="190" cy="200" r="70" fill="#fff" opacity="0.15" filter="url(#soft)" />
      <circle cx="330" cy="300" r="70" fill="#fff" opacity="0.10" filter="url(#soft)" />
      <title>{title}</title>
    </svg>
  );
}
