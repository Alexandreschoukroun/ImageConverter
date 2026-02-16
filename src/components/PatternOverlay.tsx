import type { BackgroundPattern } from '../types';

interface PatternOverlayProps {
  pattern: BackgroundPattern;
  opacity: number;
  size: number;
}

function getPatternSVG(pattern: BackgroundPattern, size: number): string {
  switch (pattern) {
    case 'dots':
      return `<svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg"><circle cx="${size / 2}" cy="${size / 2}" r="1.5" fill="white"/></svg>`;
    case 'grid':
      return `<svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg"><path d="M ${size} 0 L 0 0 0 ${size}" fill="none" stroke="white" stroke-width="0.5"/></svg>`;
    case 'lines':
      return `<svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg"><line x1="0" y1="${size}" x2="${size}" y2="0" stroke="white" stroke-width="0.5"/></svg>`;
    case 'cross':
      return `<svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg"><path d="M ${size / 2} 0 V ${size} M 0 ${size / 2} H ${size}" stroke="white" stroke-width="0.5" fill="none"/></svg>`;
    case 'diagonal':
      return `<svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg"><line x1="0" y1="0" x2="${size}" y2="${size}" stroke="white" stroke-width="0.5"/><line x1="${size}" y1="0" x2="0" y2="${size}" stroke="white" stroke-width="0.5"/></svg>`;
    default:
      return '';
  }
}

export default function PatternOverlay({ pattern, opacity, size }: PatternOverlayProps) {
  if (pattern === 'none') return null;

  const svg = getPatternSVG(pattern, size);
  const encoded = encodeURIComponent(svg);

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        backgroundImage: `url("data:image/svg+xml,${encoded}")`,
        backgroundRepeat: 'repeat',
        opacity: opacity / 100,
        pointerEvents: 'none',
      }}
    />
  );
}
