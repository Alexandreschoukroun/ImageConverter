import { useRef, useCallback } from 'react';
import type { WindowStyle, ImageAlignment } from '../types';

interface WindowFrameProps {
  style: WindowStyle;
  borderRadius: number;
  shadowIntensity: number;
  perspective: boolean;
  perspectiveAngle: number;
  imageSrc: string;
  imageScale: number;
  alignment: ImageAlignment;
  insetShadow: boolean;
  browserUrl: string;
  windowTitle: string;
  imageOffsetX: number;
  imageOffsetY: number;
  onImageOffsetChange?: (offsetX: number, offsetY: number) => void;
}

function MacOSBar({ title }: { title: string }) {
  return (
    <div className="flex items-center gap-2 px-4 py-3 bg-[#1e1e1e] rounded-t-[inherit]">
      <div className="w-3 h-3 rounded-full bg-[#ff5f57]" />
      <div className="w-3 h-3 rounded-full bg-[#febc2e]" />
      <div className="w-3 h-3 rounded-full bg-[#28c840]" />
      <div className="flex-1 text-center text-xs text-gray-500 select-none truncate">
        {title}
      </div>
    </div>
  );
}

function WindowsBar({ title }: { title: string }) {
  return (
    <div className="flex items-center justify-between px-3 py-2 bg-[#1e1e1e] rounded-t-[inherit]">
      <div className="flex items-center gap-2">
        <div className="w-4 h-4 rounded bg-[#3a3a58]" />
        <span className="text-xs text-gray-400 select-none truncate">{title}</span>
      </div>
      <div className="flex items-center gap-0">
        <div className="px-3 py-1 text-gray-400 text-xs">─</div>
        <div className="px-3 py-1 text-gray-400 text-xs">□</div>
        <div className="px-3 py-1 text-gray-400 text-xs">✕</div>
      </div>
    </div>
  );
}

function BrowserBar({ url, title }: { url: string; title: string }) {
  return (
    <div className="flex flex-col bg-[#1e1e1e] rounded-t-[inherit]">
      {/* Tab row */}
      <div className="flex items-center gap-2 px-4 pt-2.5 pb-0">
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-full bg-[#ff5f57]" />
          <div className="w-3 h-3 rounded-full bg-[#febc2e]" />
          <div className="w-3 h-3 rounded-full bg-[#28c840]" />
        </div>
        <div className="ml-3 px-3 py-1 bg-[#2a2a2a] rounded-t-md text-xs text-gray-400 select-none truncate max-w-[200px]">
          {title}
        </div>
      </div>
      {/* URL bar row */}
      <div className="flex items-center gap-2 px-4 py-2">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#666" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="15 18 9 12 15 6" />
        </svg>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="9 18 15 12 9 6" />
        </svg>
        <div className="flex-1 flex items-center bg-[#2a2a2a] rounded-md px-3 py-1.5">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#666" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-2 shrink-0">
            <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
          <span className="text-xs text-gray-400 truncate select-none">{url}</span>
        </div>
      </div>
    </div>
  );
}

export default function WindowFrame({
  style,
  borderRadius,
  shadowIntensity,
  perspective,
  perspectiveAngle,
  imageSrc,
  imageScale,
  alignment,
  insetShadow,
  browserUrl,
  windowTitle,
  imageOffsetX,
  imageOffsetY,
  onImageOffsetChange,
}: WindowFrameProps) {
  const shadow = `0 ${shadowIntensity * 0.4}px ${shadowIntensity * 1.5}px rgba(0,0,0,${shadowIntensity * 0.008}), 0 ${shadowIntensity * 0.1}px ${shadowIntensity * 0.5}px rgba(0,0,0,${shadowIntensity * 0.006})`;

  const transform = perspective
    ? `perspective(1200px) rotateY(${perspectiveAngle}deg) rotateX(${perspectiveAngle * 0.3}deg)`
    : 'none';

  const alignMap: Record<ImageAlignment, string> = {
    center: 'center',
    top: 'flex-start',
    bottom: 'flex-end',
  };

  // Drag state
  const isDragging = useRef(false);
  const dragStart = useRef({ x: 0, y: 0 });
  const offsetStart = useRef({ x: 0, y: 0 });

  const handlePointerDown = useCallback(
    (e: React.PointerEvent) => {
      if (!onImageOffsetChange) return;
      e.stopPropagation(); // prevent frame drag
      isDragging.current = true;
      dragStart.current = { x: e.clientX, y: e.clientY };
      offsetStart.current = { x: imageOffsetX, y: imageOffsetY };
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
    },
    [onImageOffsetChange, imageOffsetX, imageOffsetY],
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!isDragging.current || !onImageOffsetChange) return;
      const dx = e.clientX - dragStart.current.x;
      const dy = e.clientY - dragStart.current.y;
      onImageOffsetChange(offsetStart.current.x + dx, offsetStart.current.y + dy);
    },
    [onImageOffsetChange],
  );

  const handlePointerUp = useCallback(() => {
    isDragging.current = false;
  }, []);

  return (
    <div
      style={{
        borderRadius: `${borderRadius}px`,
        boxShadow: shadow,
        transform,
        transition: 'transform 0.4s ease, box-shadow 0.3s ease',
        overflow: 'hidden',
        maxWidth: '100%',
      }}
    >
      {style === 'macos' && <MacOSBar title={windowTitle} />}
      {style === 'windows' && <WindowsBar title={windowTitle} />}
      {style === 'browser' && <BrowserBar url={browserUrl} title={windowTitle} />}
      <div
        style={{
          position: 'relative',
          overflow: 'hidden',
          display: 'flex',
          justifyContent: 'center',
          alignItems: alignMap[alignment],
          borderRadius:
            style === 'none'
              ? `${borderRadius}px`
              : `0 0 ${borderRadius}px ${borderRadius}px`,
          cursor: onImageOffsetChange ? 'grab' : 'default',
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        <img
          src={imageSrc}
          alt="Screenshot"
          style={{
            display: 'block',
            width: `${imageScale}%`,
            maxWidth: '800px',
            borderRadius:
              style === 'none'
                ? `${borderRadius}px`
                : undefined,
            transform: `translate(${imageOffsetX}px, ${imageOffsetY}px)`,
            transition: isDragging.current ? 'none' : 'transform 0.15s ease',
          }}
          draggable={false}
        />
        {/* Inset shadow overlay */}
        {insetShadow && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              boxShadow: 'inset 0 2px 20px rgba(0,0,0,0.3), inset 0 0 4px rgba(0,0,0,0.15)',
              pointerEvents: 'none',
              borderRadius: 'inherit',
            }}
          />
        )}
      </div>
    </div>
  );
}
