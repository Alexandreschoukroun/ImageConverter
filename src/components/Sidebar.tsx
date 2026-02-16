import { motion, AnimatePresence } from 'framer-motion';
import {
  Monitor,
  Palette,
  Type,
  Download,
  RotateCcw,
  ChevronDown,
  ChevronRight,
  Clipboard,
  Grid3x3,
  Droplets,
  Ratio,
  Scaling,
} from 'lucide-react';
import { useState, useCallback } from 'react';
import { toPng, toJpeg } from 'html-to-image';
import { useAppStore } from '../store';
import {
  GRADIENT_PRESETS,
  SOLID_PRESETS,
  FONT_OPTIONS,
  SIZE_PRESETS,
} from '../types';
import type { WindowStyle, ExportFormat, BackgroundPattern, ExportScale, ImageAlignment } from '../types';
import ImageUpload from './ImageUpload';

/* ───────── Reusable slider ───────── */
function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  suffix = '',
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  suffix?: string;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-xs">
        <span className="text-dark-200">{label}</span>
        <span className="text-dark-300 tabular-nums">
          {value}
          {suffix}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full h-1.5 rounded-full appearance-none cursor-pointer bg-dark-500
          [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4
          [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-accent-500
          [&::-webkit-slider-thumb]:shadow-lg [&::-webkit-slider-thumb]:cursor-pointer
          [&::-webkit-slider-thumb]:transition-transform [&::-webkit-slider-thumb]:hover:scale-110"
      />
    </div>
  );
}

/* ───────── Toggle switch ───────── */
function Toggle({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between">
      <label className="text-xs text-dark-200">{label}</label>
      <button
        onClick={() => onChange(!value)}
        className={`w-9 h-5 rounded-full transition-colors cursor-pointer ${
          value ? 'bg-accent-500' : 'bg-dark-500'
        }`}
      >
        <div
          className={`w-4 h-4 rounded-full bg-white shadow transition-transform ${
            value ? 'translate-x-4.5' : 'translate-x-0.5'
          }`}
        />
      </button>
    </div>
  );
}

/* ───────── Pill selector ───────── */
function PillSelect<T extends string>({
  options,
  value,
  onChange,
  labels,
  columns = options.length,
}: {
  options: T[];
  value: T;
  onChange: (v: T) => void;
  labels?: Record<T, string>;
  columns?: number;
}) {
  return (
    <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}>
      {options.map((opt) => (
        <button
          key={opt}
          onClick={() => onChange(opt)}
          className={`px-2 py-1.5 text-xs rounded-lg border transition-colors cursor-pointer ${
            value === opt
              ? 'border-accent-500 bg-accent-500/10 text-accent-400'
              : 'border-dark-500 bg-dark-700 text-dark-200 hover:border-dark-400'
          }`}
        >
          {labels ? labels[opt] : opt}
        </button>
      ))}
    </div>
  );
}

/* ───────── Collapsible section ───────── */
function Section({
  title,
  icon: Icon,
  children,
  defaultOpen = true,
}: {
  title: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-dark-600">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 w-full px-5 py-3.5 text-sm font-medium text-dark-100 hover:bg-dark-700/50 transition-colors cursor-pointer"
      >
        <Icon size={16} className="text-accent-400" />
        <span className="flex-1 text-left">{title}</span>
        {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
      </button>
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="px-5 pb-4 space-y-4">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ───────── Main Sidebar ───────── */
export default function Sidebar() {
  const {
    image,
    canvas,
    window: win,
    text,
    watermark,
    exportScale,
    updateCanvas,
    updateWindow,
    updateText,
    updateWatermark,
    setExportScale,
    reset,
  } = useAppStore();
  const [exportFormat, setExportFormat] = useState<ExportFormat>('png');
  const [exporting, setExporting] = useState(false);
  const [copying, setCopying] = useState(false);

  /* ── Export options ── */
  const getExportOptions = useCallback(() => ({
    quality: 1,
    pixelRatio: exportScale,
    cacheBust: true,
  }), [exportScale]);

  /* ── Export handler ── */
  const handleExport = useCallback(async () => {
    const node = document.getElementById('capture-area');
    if (!node) return;
    setExporting(true);
    try {
      const opts = getExportOptions();
      const dataUrl =
        exportFormat === 'png'
          ? await toPng(node, opts)
          : await toJpeg(node, { ...opts, quality: 0.95 });
      const link = document.createElement('a');
      link.download = `screenshot-promo.${exportFormat}`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('Export failed:', err);
    } finally {
      setExporting(false);
    }
  }, [exportFormat, getExportOptions]);

  /* ── Copy to clipboard ── */
  const handleCopyToClipboard = useCallback(async () => {
    const node = document.getElementById('capture-area');
    if (!node) return;
    setCopying(true);
    try {
      const opts = getExportOptions();
      const dataUrl = await toPng(node, opts);
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      await navigator.clipboard.write([
        new ClipboardItem({ 'image/png': blob }),
      ]);
    } catch (err) {
      console.error('Copy failed:', err);
    } finally {
      setCopying(false);
    }
  }, [getExportOptions]);

  return (
    <aside className="w-80 min-w-80 h-screen bg-dark-800 border-r border-dark-600 flex flex-col overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 border-b border-dark-600 flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-accent-500 flex items-center justify-center">
          <Monitor size={18} className="text-white" />
        </div>
        <div>
          <h1 className="text-sm font-bold text-white tracking-tight">
            ScreenCraft
          </h1>
          <p className="text-[11px] text-dark-300">Screenshot beautifier</p>
        </div>
      </div>

      {/* Scrollable controls */}
      <div className="flex-1 overflow-y-auto">
        {/* Upload */}
        <div className="px-5 py-4 border-b border-dark-600">
          <ImageUpload />
        </div>

        {/* ── Window Settings ── */}
        <Section title="Window" icon={Monitor}>
          {/* Style */}
          <div className="space-y-2">
            <label className="text-xs text-dark-200">Title bar</label>
            <PillSelect
              options={['macos', 'windows', 'browser', 'none'] as WindowStyle[]}
              value={win.style}
              onChange={(v) => updateWindow({ style: v })}
              labels={{ macos: 'macOS', windows: 'Windows', browser: 'Browser', none: 'None' }}
              columns={4}
            />
          </div>

          {/* Browser URL */}
          {win.style === 'browser' && (
            <div className="space-y-1">
              <label className="text-xs text-dark-200">URL</label>
              <input
                type="text"
                value={win.browserUrl}
                onChange={(e) => updateWindow({ browserUrl: e.target.value })}
                placeholder="https://yourapp.com"
                className="w-full px-3 py-1.5 text-xs bg-dark-700 border border-dark-500 rounded-lg text-dark-100 placeholder:text-dark-400 focus:outline-none focus:border-accent-500"
              />
            </div>
          )}

          {/* Window Title */}
          {win.style !== 'none' && (
            <div className="space-y-1">
              <label className="text-xs text-dark-200">Window title</label>
              <input
                type="text"
                value={win.windowTitle}
                onChange={(e) => updateWindow({ windowTitle: e.target.value })}
                placeholder="My App"
                className="w-full px-3 py-1.5 text-xs bg-dark-700 border border-dark-500 rounded-lg text-dark-100 placeholder:text-dark-400 focus:outline-none focus:border-accent-500"
              />
            </div>
          )}

          <Slider
            label="Border Radius"
            value={win.borderRadius}
            min={0}
            max={32}
            onChange={(v) => updateWindow({ borderRadius: v })}
            suffix="px"
          />
          <Slider
            label="Shadow"
            value={win.shadowIntensity}
            min={0}
            max={100}
            onChange={(v) => updateWindow({ shadowIntensity: v })}
          />
          <Slider
            label="Image Scale"
            value={win.imageScale}
            min={50}
            max={100}
            onChange={(v) => updateWindow({ imageScale: v })}
            suffix="%"
          />

          {/* Image position offset */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs text-dark-200">Image Position</label>
              {(win.imageOffsetX !== 0 || win.imageOffsetY !== 0) && (
                <button
                  onClick={() => updateWindow({ imageOffsetX: 0, imageOffsetY: 0 })}
                  className="text-[10px] text-accent-400 hover:text-accent-300 transition-colors"
                >
                  Reset
                </button>
              )}
            </div>
            <p className="text-[10px] text-dark-400">Drag the image area to reposition</p>
            <div className="grid grid-cols-2 gap-2">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] text-dark-400 w-3">X</span>
                <input
                  type="number"
                  value={Math.round(win.imageOffsetX)}
                  onChange={(e) => updateWindow({ imageOffsetX: Number(e.target.value) })}
                  className="w-full px-2 py-1 text-xs bg-dark-700 border border-dark-500 rounded text-dark-100 focus:outline-none focus:border-accent-500"
                />
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] text-dark-400 w-3">Y</span>
                <input
                  type="number"
                  value={Math.round(win.imageOffsetY)}
                  onChange={(e) => updateWindow({ imageOffsetY: Number(e.target.value) })}
                  className="w-full px-2 py-1 text-xs bg-dark-700 border border-dark-500 rounded text-dark-100 focus:outline-none focus:border-accent-500"
                />
              </div>
            </div>
          </div>

          {/* Frame position offset */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs text-dark-200">Frame Position</label>
              {(win.frameOffsetX !== 0 || win.frameOffsetY !== 0) && (
                <button
                  onClick={() => updateWindow({ frameOffsetX: 0, frameOffsetY: 0 })}
                  className="text-[10px] text-accent-400 hover:text-accent-300 transition-colors"
                >
                  Reset
                </button>
              )}
            </div>
            <p className="text-[10px] text-dark-400">Drag the title bar to move the window</p>
            <div className="grid grid-cols-2 gap-2">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] text-dark-400 w-3">X</span>
                <input
                  type="number"
                  value={Math.round(win.frameOffsetX)}
                  onChange={(e) => updateWindow({ frameOffsetX: Number(e.target.value) })}
                  className="w-full px-2 py-1 text-xs bg-dark-700 border border-dark-500 rounded text-dark-100 focus:outline-none focus:border-accent-500"
                />
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] text-dark-400 w-3">Y</span>
                <input
                  type="number"
                  value={Math.round(win.frameOffsetY)}
                  onChange={(e) => updateWindow({ frameOffsetY: Number(e.target.value) })}
                  className="w-full px-2 py-1 text-xs bg-dark-700 border border-dark-500 rounded text-dark-100 focus:outline-none focus:border-accent-500"
                />
              </div>
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-xs text-dark-200">Alignment</label>
            <PillSelect
              options={['top', 'center', 'bottom'] as ImageAlignment[]}
              value={win.alignment}
              onChange={(v) => updateWindow({ alignment: v })}
              labels={{ top: 'Top', center: 'Center', bottom: 'Bottom' }}
              columns={3}
            />
          </div>
          <Toggle
            label="Inset Shadow"
            value={win.insetShadow}
            onChange={(v) => updateWindow({ insetShadow: v })}
          />
          <div className="space-y-2">
            <Toggle
              label="3D Perspective"
              value={win.perspective}
              onChange={(v) => updateWindow({ perspective: v })}
            />
            {win.perspective && (
              <Slider
                label="Angle"
                value={win.perspectiveAngle}
                min={-15}
                max={15}
                onChange={(v) => updateWindow({ perspectiveAngle: v })}
                suffix="°"
              />
            )}
          </div>
        </Section>

        {/* ── Background ── */}
        <Section title="Background" icon={Palette}>
          <PillSelect
            options={['solid', 'gradient']}
            value={canvas.backgroundType}
            onChange={(v) => updateCanvas({ backgroundType: v as 'solid' | 'gradient' })}
            labels={{ solid: 'Solid', gradient: 'Gradient' }}
            columns={2}
          />

          {canvas.backgroundType === 'solid' ? (
            <div className="space-y-2">
              <div className="grid grid-cols-6 gap-2">
                {SOLID_PRESETS.map((color) => (
                  <button
                    key={color}
                    onClick={() => updateCanvas({ backgroundColor: color })}
                    className={`w-full aspect-square rounded-lg border-2 cursor-pointer transition-transform hover:scale-110 ${
                      canvas.backgroundColor === color
                        ? 'border-white'
                        : 'border-transparent'
                    }`}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={canvas.backgroundColor}
                  onChange={(e) =>
                    updateCanvas({ backgroundColor: e.target.value })
                  }
                  className="w-8 h-8 rounded-lg border border-dark-500 cursor-pointer bg-transparent"
                />
                <input
                  type="text"
                  value={canvas.backgroundColor}
                  onChange={(e) =>
                    updateCanvas({ backgroundColor: e.target.value })
                  }
                  className="flex-1 px-3 py-1.5 text-xs bg-dark-700 border border-dark-500 rounded-lg text-dark-100 focus:outline-none focus:border-accent-500"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-4 gap-2">
                {GRADIENT_PRESETS.map((g) => (
                  <button
                    key={g.name}
                    title={g.name}
                    onClick={() =>
                      updateCanvas({
                        gradientFrom: g.from,
                        gradientTo: g.to,
                      })
                    }
                    className={`w-full aspect-square rounded-lg border-2 cursor-pointer transition-transform hover:scale-110 ${
                      canvas.gradientFrom === g.from &&
                      canvas.gradientTo === g.to
                        ? 'border-white'
                        : 'border-transparent'
                    }`}
                    style={{
                      background: `linear-gradient(135deg, ${g.from}, ${g.to})`,
                    }}
                  />
                ))}
              </div>
              <div className="flex gap-2">
                <div className="flex-1 space-y-1">
                  <label className="text-[10px] text-dark-300">From</label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={canvas.gradientFrom}
                      onChange={(e) =>
                        updateCanvas({ gradientFrom: e.target.value })
                      }
                      className="w-7 h-7 rounded border border-dark-500 cursor-pointer bg-transparent"
                    />
                    <input
                      type="text"
                      value={canvas.gradientFrom}
                      onChange={(e) =>
                        updateCanvas({ gradientFrom: e.target.value })
                      }
                      className="flex-1 px-2 py-1 text-[10px] bg-dark-700 border border-dark-500 rounded text-dark-100 focus:outline-none focus:border-accent-500"
                    />
                  </div>
                </div>
                <div className="flex-1 space-y-1">
                  <label className="text-[10px] text-dark-300">To</label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={canvas.gradientTo}
                      onChange={(e) =>
                        updateCanvas({ gradientTo: e.target.value })
                      }
                      className="w-7 h-7 rounded border border-dark-500 cursor-pointer bg-transparent"
                    />
                    <input
                      type="text"
                      value={canvas.gradientTo}
                      onChange={(e) =>
                        updateCanvas({ gradientTo: e.target.value })
                      }
                      className="flex-1 px-2 py-1 text-[10px] bg-dark-700 border border-dark-500 rounded text-dark-100 focus:outline-none focus:border-accent-500"
                    />
                  </div>
                </div>
              </div>
              <Slider
                label="Angle"
                value={canvas.gradientAngle}
                min={0}
                max={360}
                onChange={(v) => updateCanvas({ gradientAngle: v })}
                suffix="°"
              />
            </div>
          )}

          <Slider
            label="Padding"
            value={canvas.padding}
            min={16}
            max={128}
            onChange={(v) => updateCanvas({ padding: v })}
            suffix="px"
          />
        </Section>

        {/* ── Pattern ── */}
        <Section title="Pattern" icon={Grid3x3} defaultOpen={false}>
          <div className="space-y-2">
            <label className="text-xs text-dark-200">Style</label>
            <PillSelect
              options={['none', 'dots', 'grid', 'lines', 'cross', 'diagonal'] as BackgroundPattern[]}
              value={canvas.pattern}
              onChange={(v) => updateCanvas({ pattern: v })}
              labels={{ none: 'None', dots: 'Dots', grid: 'Grid', lines: 'Lines', cross: 'Cross', diagonal: 'Diagonal' }}
              columns={3}
            />
          </div>
          {canvas.pattern !== 'none' && (
            <>
              <Slider
                label="Opacity"
                value={canvas.patternOpacity}
                min={5}
                max={50}
                onChange={(v) => updateCanvas({ patternOpacity: v })}
                suffix="%"
              />
              <Slider
                label="Size"
                value={canvas.patternSize}
                min={8}
                max={64}
                onChange={(v) => updateCanvas({ patternSize: v })}
                suffix="px"
              />
            </>
          )}
        </Section>

        {/* ── Size Presets ── */}
        <Section title="Size" icon={Ratio} defaultOpen={false}>
          <div className="grid grid-cols-2 gap-1.5">
            {SIZE_PRESETS.map((p) => (
              <button
                key={p.name}
                onClick={() =>
                  updateCanvas({
                    sizePreset: canvas.sizePreset === p.name ? null : p.name,
                  })
                }
                className={`px-2 py-2 text-xs rounded-lg border transition-colors cursor-pointer ${
                  canvas.sizePreset === p.name
                    ? 'border-accent-500 bg-accent-500/10 text-accent-400'
                    : 'border-dark-500 bg-dark-700 text-dark-200 hover:border-dark-400'
                }`}
              >
                <div className="font-medium">{p.label}</div>
                {p.width > 0 && (
                  <div className="text-[10px] text-dark-300 mt-0.5">
                    {p.width}×{p.height}
                  </div>
                )}
              </button>
            ))}
          </div>
        </Section>

        {/* ── Text ── */}
        <Section title="Text" icon={Type} defaultOpen={false}>
          <Toggle
            label="Show text"
            value={text.visible}
            onChange={(v) => updateText({ visible: v })}
          />
          {text.visible && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="space-y-3"
            >
              <div className="space-y-1">
                <label className="text-xs text-dark-200">Title</label>
                <input
                  type="text"
                  value={text.title}
                  onChange={(e) => updateText({ title: e.target.value })}
                  placeholder="Your awesome title"
                  className="w-full px-3 py-2 text-sm bg-dark-700 border border-dark-500 rounded-lg text-dark-100 placeholder:text-dark-400 focus:outline-none focus:border-accent-500"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-dark-200">Subtitle</label>
                <input
                  type="text"
                  value={text.subtitle}
                  onChange={(e) => updateText({ subtitle: e.target.value })}
                  placeholder="A catchy description"
                  className="w-full px-3 py-2 text-sm bg-dark-700 border border-dark-500 rounded-lg text-dark-100 placeholder:text-dark-400 focus:outline-none focus:border-accent-500"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-dark-200">Font</label>
                <select
                  value={text.fontFamily}
                  onChange={(e) => updateText({ fontFamily: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-dark-700 border border-dark-500 rounded-lg text-dark-100 focus:outline-none focus:border-accent-500 cursor-pointer"
                >
                  {FONT_OPTIONS.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-xs text-dark-200">Position</label>
                <PillSelect
                  options={['above', 'below']}
                  value={text.position}
                  onChange={(v) => updateText({ position: v as 'above' | 'below' })}
                  labels={{ above: 'Above', below: 'Below' }}
                  columns={2}
                />
              </div>
              <Slider
                label="Title size"
                value={text.titleSize}
                min={16}
                max={64}
                onChange={(v) => updateText({ titleSize: v })}
                suffix="px"
              />
              <Slider
                label="Subtitle size"
                value={text.subtitleSize}
                min={12}
                max={36}
                onChange={(v) => updateText({ subtitleSize: v })}
                suffix="px"
              />
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={text.color}
                  onChange={(e) => updateText({ color: e.target.value })}
                  className="w-8 h-8 rounded-lg border border-dark-500 cursor-pointer bg-transparent"
                />
                <span className="text-xs text-dark-200">Text color</span>
              </div>
            </motion.div>
          )}
        </Section>

        {/* ── Watermark ── */}
        <Section title="Watermark" icon={Droplets} defaultOpen={false}>
          <Toggle
            label="Show watermark"
            value={watermark.visible}
            onChange={(v) => updateWatermark({ visible: v })}
          />
          {watermark.visible && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="space-y-3"
            >
              <div className="space-y-1">
                <label className="text-xs text-dark-200">Text</label>
                <input
                  type="text"
                  value={watermark.text}
                  onChange={(e) =>
                    updateWatermark({ text: e.target.value })
                  }
                  placeholder="yourlogo.com"
                  className="w-full px-3 py-2 text-sm bg-dark-700 border border-dark-500 rounded-lg text-dark-100 placeholder:text-dark-400 focus:outline-none focus:border-accent-500"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs text-dark-200">Position</label>
                <PillSelect
                  options={['top-left', 'top-right', 'center', 'bottom-left', 'bottom-right']}
                  value={watermark.position}
                  onChange={(v) => updateWatermark({ position: v as typeof watermark.position })}
                  labels={{
                    'top-left': 'TL',
                    'top-right': 'TR',
                    center: 'Center',
                    'bottom-left': 'BL',
                    'bottom-right': 'BR',
                  }}
                  columns={5}
                />
              </div>
              <Slider
                label="Opacity"
                value={watermark.opacity}
                min={5}
                max={100}
                onChange={(v) => updateWatermark({ opacity: v })}
                suffix="%"
              />
              <Slider
                label="Font size"
                value={watermark.fontSize}
                min={10}
                max={48}
                onChange={(v) => updateWatermark({ fontSize: v })}
                suffix="px"
              />
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={watermark.color}
                  onChange={(e) =>
                    updateWatermark({ color: e.target.value })
                  }
                  className="w-8 h-8 rounded-lg border border-dark-500 cursor-pointer bg-transparent"
                />
                <span className="text-xs text-dark-200">Color</span>
              </div>
            </motion.div>
          )}
        </Section>

        {/* ── Export Settings ── */}
        <Section title="Export" icon={Scaling} defaultOpen={false}>
          <div className="space-y-2">
            <label className="text-xs text-dark-200">Scale (quality)</label>
            <PillSelect
              options={['1', '2', '3']}
              value={String(exportScale)}
              onChange={(v) => setExportScale(Number(v) as ExportScale)}
              labels={{ '1': '1x', '2': '2x', '3': '3x' }}
              columns={3}
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs text-dark-200">Format</label>
            <PillSelect
              options={['png', 'jpeg'] as ExportFormat[]}
              value={exportFormat}
              onChange={(v) => setExportFormat(v)}
              labels={{ png: 'PNG', jpeg: 'JPEG' }}
              columns={2}
            />
          </div>
        </Section>
      </div>

      {/* Bottom actions */}
      <div className="p-4 border-t border-dark-600 space-y-2">
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={handleExport}
          disabled={!image || exporting}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-accent-500 hover:bg-accent-600 text-white font-medium text-sm transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          <Download size={16} />
          {exporting ? 'Exporting…' : 'Download'}
        </motion.button>
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={handleCopyToClipboard}
          disabled={!image || copying}
          className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-dark-600 hover:bg-dark-500 border border-dark-400/50 text-dark-100 text-sm transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          <Clipboard size={16} />
          {copying ? 'Copying…' : 'Copy to clipboard'}
        </motion.button>
        <button
          onClick={reset}
          className="w-full flex items-center justify-center gap-2 px-4 py-1.5 rounded-xl text-dark-300 hover:text-dark-200 hover:bg-dark-700 text-xs transition-colors cursor-pointer"
        >
          <RotateCcw size={12} />
          Reset all
        </button>
      </div>
    </aside>
  );
}
