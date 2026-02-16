import type { WatermarkConfig } from '../types';

interface WatermarkOverlayProps {
  config: WatermarkConfig;
}

const positionStyles: Record<WatermarkConfig['position'], React.CSSProperties> = {
  'bottom-right': { bottom: '12px', right: '16px', textAlign: 'right' },
  'bottom-left': { bottom: '12px', left: '16px', textAlign: 'left' },
  'top-right': { top: '12px', right: '16px', textAlign: 'right' },
  'top-left': { top: '12px', left: '16px', textAlign: 'left' },
  center: { top: '50%', left: '50%', transform: 'translate(-50%, -50%)', textAlign: 'center' },
};

export default function WatermarkOverlay({ config }: WatermarkOverlayProps) {
  if (!config.visible || !config.text) return null;

  return (
    <div
      style={{
        position: 'absolute',
        ...positionStyles[config.position],
        fontSize: `${config.fontSize}px`,
        color: config.color,
        opacity: config.opacity / 100,
        fontFamily: "'Inter', sans-serif",
        fontWeight: 500,
        pointerEvents: 'none',
        userSelect: 'none',
        letterSpacing: '0.02em',
        whiteSpace: 'nowrap',
      }}
    >
      {config.text}
    </div>
  );
}
