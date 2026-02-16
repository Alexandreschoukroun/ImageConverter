import { useAppStore } from '../store';
import WindowFrame from './WindowFrame';
import PatternOverlay from './PatternOverlay';
import WatermarkOverlay from './WatermarkOverlay';
import { SIZE_PRESETS } from '../types';

export default function Preview() {
  const { image, canvas, window: win, text, watermark, updateWindow } = useAppStore();

  const background =
    canvas.backgroundType === 'gradient'
      ? `linear-gradient(${canvas.gradientAngle}deg, ${canvas.gradientFrom}, ${canvas.gradientTo})`
      : canvas.backgroundColor;

  const preset = SIZE_PRESETS.find((p) => p.name === canvas.sizePreset);
  const hasFixedSize = preset && preset.width > 0;

  return (
    <div className="flex-1 flex items-center justify-center p-8 overflow-auto">
      <div
        id="capture-area"
        style={{
          background,
          padding: `${canvas.padding}px`,
          display: 'inline-flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative',
          gap: '24px',
          ...(hasFixedSize
            ? { width: `${preset.width}px`, height: `${preset.height}px`, minWidth: `${preset.width}px` }
            : { minWidth: '400px' }),
        }}
      >
        {/* Background pattern */}
        <PatternOverlay
          pattern={canvas.pattern}
          opacity={canvas.patternOpacity}
          size={canvas.patternSize}
        />

        {/* Title above */}
        {text.visible && text.position === 'above' && (
          <div className="text-center relative z-10" style={{ maxWidth: '700px' }}>
            {text.title && (
              <h2
                style={{
                  fontFamily: `'${text.fontFamily}', sans-serif`,
                  fontSize: `${text.titleSize}px`,
                  color: text.color,
                  fontWeight: 700,
                  margin: 0,
                  lineHeight: 1.3,
                }}
              >
                {text.title}
              </h2>
            )}
            {text.subtitle && (
              <p
                style={{
                  fontFamily: `'${text.fontFamily}', sans-serif`,
                  fontSize: `${text.subtitleSize}px`,
                  color: text.color,
                  opacity: 0.8,
                  margin: '8px 0 0 0',
                  lineHeight: 1.5,
                }}
              >
                {text.subtitle}
              </p>
            )}
          </div>
        )}

        {/* Window Frame with Image */}
        {image && (
          <div className="relative z-10">
            <WindowFrame
              style={win.style}
              borderRadius={win.borderRadius}
              shadowIntensity={win.shadowIntensity}
              perspective={win.perspective}
              perspectiveAngle={win.perspectiveAngle}
              imageSrc={image}
              imageScale={win.imageScale}
              alignment={win.alignment}
              insetShadow={win.insetShadow}
              browserUrl={win.browserUrl}
              windowTitle={win.windowTitle}
              imageOffsetX={win.imageOffsetX}
              imageOffsetY={win.imageOffsetY}
              onImageOffsetChange={(x, y) => updateWindow({ imageOffsetX: x, imageOffsetY: y })}
            />
          </div>
        )}

        {/* Title below */}
        {text.visible && text.position === 'below' && (
          <div className="text-center relative z-10" style={{ maxWidth: '700px' }}>
            {text.title && (
              <h2
                style={{
                  fontFamily: `'${text.fontFamily}', sans-serif`,
                  fontSize: `${text.titleSize}px`,
                  color: text.color,
                  fontWeight: 700,
                  margin: 0,
                  lineHeight: 1.3,
                }}
              >
                {text.title}
              </h2>
            )}
            {text.subtitle && (
              <p
                style={{
                  fontFamily: `'${text.fontFamily}', sans-serif`,
                  fontSize: `${text.subtitleSize}px`,
                  color: text.color,
                  opacity: 0.8,
                  margin: '8px 0 0 0',
                  lineHeight: 1.5,
                }}
              >
                {text.subtitle}
              </p>
            )}
          </div>
        )}

        {/* Watermark */}
        <WatermarkOverlay config={watermark} />
      </div>
    </div>
  );
}
  
