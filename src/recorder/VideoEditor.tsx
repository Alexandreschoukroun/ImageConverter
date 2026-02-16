import { useRef, useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  Play,
  Pause,
  Download,
  ArrowLeft,
  Plus,
  Trash2,
  RotateCcw,
} from 'lucide-react';
import { useRecorderStore } from './store';
import { easeInOutCubic, clamp } from './easing';
import type { ZoomKeyframe, TrackedMouseEvent } from './types';

/* ────────────────────────────────────────────────
 * Helper: find the nearest mouse-move event to a given timestamp
 * ──────────────────────────────────────────────── */
function findNearestMouse(events: TrackedMouseEvent[], timeMs: number) {
  if (events.length === 0) return null;
  let lo = 0;
  let hi = events.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (events[mid].timestamp < timeMs) lo = mid + 1;
    else hi = mid;
  }
  const a = events[Math.max(0, lo - 1)];
  const b = events[lo];
  if (!a) return b;
  if (!b) return a;
  return Math.abs(a.timestamp - timeMs) <= Math.abs(b.timestamp - timeMs)
    ? a
    : b;
}

/* ────────────────────────────────────────────────
 * Helper: compute zoom at a given time from keyframes
 * ──────────────────────────────────────────────── */
function computeZoom(
  timeMs: number,
  keyframes: ZoomKeyframe[],
): { zoom: number; cx: number; cy: number } {
  for (const kf of keyframes) {
    const zoomInEnd = kf.time + kf.zoomInDuration;
    const holdEnd = zoomInEnd + kf.holdDuration;
    const zoomOutEnd = holdEnd + kf.zoomOutDuration;

    if (timeMs >= kf.time && timeMs < zoomOutEnd) {
      let zoom: number;
      if (timeMs < zoomInEnd) {
        const t = (timeMs - kf.time) / kf.zoomInDuration;
        zoom = 1 + (kf.zoomLevel - 1) * easeInOutCubic(t);
      } else if (timeMs < holdEnd) {
        zoom = kf.zoomLevel;
      } else {
        const t = (timeMs - holdEnd) / kf.zoomOutDuration;
        zoom = kf.zoomLevel - (kf.zoomLevel - 1) * easeInOutCubic(t);
      }
      return { zoom, cx: kf.x, cy: kf.y };
    }
  }
  return { zoom: 1, cx: 0.5, cy: 0.5 };
}

/* ════════════════════════════════════════════════
 *                  VIDEO EDITOR
 * ════════════════════════════════════════════════ */
export default function VideoEditor() {
  const {
    recordedBlob,
    zoomKeyframes,
    duration,
    config,
    videoWidth,
    videoHeight,
    mouseEvents,
    removeZoomKeyframe,
    updateConfig,
    resetRecorder,
    setZoomKeyframes,
    addZoomKeyframe,
    setPhase,
  } = useRecorderStore();

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [selectedKeyframe, setSelectedKeyframe] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);

  /* ─── Load video from blob ─── */
  useEffect(() => {
    if (!recordedBlob || !videoRef.current) return;
    const url = URL.createObjectURL(recordedBlob);
    videoRef.current.src = url;
    videoRef.current.load();
    return () => URL.revokeObjectURL(url);
  }, [recordedBlob]);

  /* ─── Render one frame with zoom ─── */
  const renderFrame = useCallback(
    (timeSec: number) => {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas || video.readyState < 2) return;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Retina-aware sizing
      const dpr = window.devicePixelRatio || 1;
      const displayW = canvas.clientWidth;
      const displayH = canvas.clientHeight;
      if (canvas.width !== displayW * dpr || canvas.height !== displayH * dpr) {
        canvas.width = displayW * dpr;
        canvas.height = displayH * dpr;
      }

      const vw = video.videoWidth || videoWidth;
      const vh = video.videoHeight || videoHeight;
      const timeMs = timeSec * 1000;

      const { zoom, cx, cy } = computeZoom(timeMs, zoomKeyframes);

      // Source rect
      const sw = vw / zoom;
      const sh = vh / zoom;
      let sx = cx * vw - sw / 2;
      let sy = cy * vh - sh / 2;
      sx = clamp(sx, 0, vw - sw);
      sy = clamp(sy, 0, vh - sh);

      ctx.drawImage(video, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);

      // Cursor glow
      if (config.cursorHighlight && mouseEvents.length > 0) {
        const nearest = findNearestMouse(mouseEvents, timeMs);
        if (nearest && Math.abs(nearest.timestamp - timeMs) < 200) {
          const mx = ((nearest.x * vw - sx) / sw) * canvas.width;
          const my = ((nearest.y * vh - sy) / sh) * canvas.height;

          if (mx >= 0 && mx <= canvas.width && my >= 0 && my <= canvas.height) {
            const r = config.cursorSize * dpr;
            const grad = ctx.createRadialGradient(mx, my, 0, mx, my, r);
            grad.addColorStop(0, config.cursorColor + '60');
            grad.addColorStop(0.7, config.cursorColor + '20');
            grad.addColorStop(1, config.cursorColor + '00');
            ctx.beginPath();
            ctx.arc(mx, my, r, 0, Math.PI * 2);
            ctx.fillStyle = grad;
            ctx.fill();

            ctx.beginPath();
            ctx.arc(mx, my, r * 0.4, 0, Math.PI * 2);
            ctx.strokeStyle = config.cursorColor + '80';
            ctx.lineWidth = 2 * dpr;
            ctx.stroke();
          }
        }
      }
    },
    [zoomKeyframes, config, mouseEvents, videoWidth, videoHeight],
  );

  /* ─── Playback loop ─── */
  useEffect(() => {
    if (!isPlaying) return;
    const video = videoRef.current;
    if (!video) return;

    video.play();
    const tick = () => {
      setCurrentTime(video.currentTime);
      renderFrame(video.currentTime);
      if (!video.paused && !video.ended) {
        animRef.current = requestAnimationFrame(tick);
      } else {
        setIsPlaying(false);
      }
    };
    animRef.current = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(animRef.current);
      video.pause();
    };
  }, [isPlaying, renderFrame]);

  /* ─── Re-render on seek or keyframe change while paused ─── */
  useEffect(() => {
    if (isPlaying) return;
    // Wait for video to be seeked, then render
    const video = videoRef.current;
    if (!video) return;
    const onSeeked = () => renderFrame(video.currentTime);
    video.addEventListener('seeked', onSeeked);
    // Also render immediately if already at the right time
    renderFrame(currentTime);
    return () => video.removeEventListener('seeked', onSeeked);
  }, [currentTime, isPlaying, renderFrame, zoomKeyframes]);

  /* ─── Seek ─── */
  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = +e.target.value;
    setCurrentTime(time);
    if (videoRef.current) {
      videoRef.current.currentTime = time;
    }
  };

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.ended) {
      video.currentTime = 0;
      setCurrentTime(0);
    }
    setIsPlaying(!isPlaying);
  };

  /* ─── Add keyframe ─── */
  const addKeyframeAtCurrentTime = () => {
    const timeMs = currentTime * 1000;
    let x = 0.5;
    let y = 0.5;

    // Snap to nearest click
    const clicks = mouseEvents.filter((e) => e.type === 'click');
    if (clicks.length > 0) {
      const nearest = clicks.reduce((a, b) =>
        Math.abs(a.timestamp - timeMs) < Math.abs(b.timestamp - timeMs) ? a : b,
      );
      if (Math.abs(nearest.timestamp - timeMs) < 2000) {
        x = nearest.x;
        y = nearest.y;
      }
    }

    addZoomKeyframe({
      id: `manual-${Date.now()}`,
      time: timeMs,
      x,
      y,
      zoomLevel: config.defaultZoomLevel,
      zoomInDuration: config.zoomInDuration,
      holdDuration: config.holdDuration,
      zoomOutDuration: config.zoomOutDuration,
    });
  };

  /* ─── Export with zoom baked in ─── */
  const handleExport = async () => {
    const video = videoRef.current;
    if (!video || !recordedBlob) return;

    setIsExporting(true);
    setExportProgress(0);
    setPhase('exporting');

    // Offscreen canvas at full resolution
    const expCanvas = document.createElement('canvas');
    expCanvas.width = videoWidth;
    expCanvas.height = videoHeight;
    const expCtx = expCanvas.getContext('2d')!;

    const canvasStream = expCanvas.captureStream(30);
    const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      ? 'video/webm;codecs=vp9'
      : 'video/webm';
    const mediaRecorder = new MediaRecorder(canvasStream, {
      mimeType,
      videoBitsPerSecond: 8_000_000,
    });

    const chunks: Blob[] = [];
    mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };

    mediaRecorder.onstop = () => {
      const exportBlob = new Blob(chunks, { type: mimeType });
      const url = URL.createObjectURL(exportBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `screencraft-demo-${Date.now()}.webm`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setIsExporting(false);
      setPhase('editing');
    };

    mediaRecorder.start(100);

    // Play video from start
    video.currentTime = 0;
    await new Promise<void>((resolve) => {
      video.onseeked = () => resolve();
    });
    video.play();

    const durationSec = duration / 1000;
    const renderExport = () => {
      if (video.ended || video.paused) {
        mediaRecorder.stop();
        return;
      }

      const timeSec = video.currentTime;
      setExportProgress(timeSec / Math.max(durationSec, 0.01));
      setCurrentTime(timeSec);

      const vw = video.videoWidth;
      const vh = video.videoHeight;
      const timeMs = timeSec * 1000;
      const { zoom, cx, cy } = computeZoom(timeMs, zoomKeyframes);

      const sw = vw / zoom;
      const sh = vh / zoom;
      let sx = cx * vw - sw / 2;
      let sy = cy * vh - sh / 2;
      sx = clamp(sx, 0, vw - sw);
      sy = clamp(sy, 0, vh - sh);

      expCtx.drawImage(video, sx, sy, sw, sh, 0, 0, expCanvas.width, expCanvas.height);

      // Cursor in export
      if (config.cursorHighlight && mouseEvents.length > 0) {
        const nearest = findNearestMouse(mouseEvents, timeMs);
        if (nearest && Math.abs(nearest.timestamp - timeMs) < 200) {
          const mx = ((nearest.x * vw - sx) / sw) * expCanvas.width;
          const my = ((nearest.y * vh - sy) / sh) * expCanvas.height;
          if (mx >= 0 && mx <= expCanvas.width && my >= 0 && my <= expCanvas.height) {
            const r = config.cursorSize * 2;
            const grad = expCtx.createRadialGradient(mx, my, 0, mx, my, r);
            grad.addColorStop(0, config.cursorColor + '60');
            grad.addColorStop(0.7, config.cursorColor + '20');
            grad.addColorStop(1, config.cursorColor + '00');
            expCtx.beginPath();
            expCtx.arc(mx, my, r, 0, Math.PI * 2);
            expCtx.fillStyle = grad;
            expCtx.fill();
          }
        }
      }

      requestAnimationFrame(renderExport);
    };

    requestAnimationFrame(renderExport);
  };

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
  };

  const durationSec = duration / 1000;

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden relative">
      {/* ─── Header ─── */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-dark-600 bg-dark-800 shrink-0">
        <button
          onClick={resetRecorder}
          className="flex items-center gap-2 text-sm text-dark-300 hover:text-dark-100 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> New Recording
        </button>
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={handleExport}
          disabled={isExporting}
          className="px-4 py-2 bg-gradient-to-r from-accent-500 to-purple-600 rounded-lg text-white text-sm font-semibold flex items-center gap-2 shadow-lg shadow-accent-500/20 disabled:opacity-50"
        >
          <Download className="w-4 h-4" />
          {isExporting
            ? `Exporting ${Math.round(exportProgress * 100)}%`
            : 'Export Video'}
        </motion.button>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* ─── Video & Timeline ─── */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Canvas */}
          <div className="flex-1 flex items-center justify-center p-6 bg-dark-900 min-h-0">
            <div className="relative w-full max-w-4xl rounded-xl overflow-hidden shadow-2xl border border-dark-600">
              <canvas
                ref={canvasRef}
                className="w-full"
                style={{
                  aspectRatio: `${videoWidth || 16} / ${videoHeight || 9}`,
                }}
              />
              <video
                ref={videoRef}
                className="hidden"
                playsInline
                preload="auto"
                muted
              />
            </div>
          </div>

          {/* Timeline ─── */}
          <div className="px-6 py-4 border-t border-dark-600 bg-dark-800 shrink-0 space-y-3">
            {/* Play controls row */}
            <div className="flex items-center gap-3">
              <button
                onClick={togglePlay}
                disabled={isExporting}
                className="w-8 h-8 rounded-full bg-dark-700 flex items-center justify-center text-dark-100 hover:bg-dark-600 transition-colors disabled:opacity-50"
              >
                {isPlaying ? (
                  <Pause className="w-4 h-4" />
                ) : (
                  <Play className="w-4 h-4 ml-0.5" />
                )}
              </button>
              <span className="text-xs text-dark-300 font-mono w-28">
                {formatTime(currentTime)} / {formatTime(durationSec)}
              </span>
              <button
                onClick={addKeyframeAtCurrentTime}
                disabled={isExporting}
                className="text-xs text-accent-400 hover:text-accent-300 flex items-center gap-1 transition-colors disabled:opacity-50"
              >
                <Plus className="w-3 h-3" /> Add Zoom Point
              </button>
            </div>

            {/* Seek range */}
            <div className="relative">
              <input
                type="range"
                min={0}
                max={durationSec || 1}
                step={0.01}
                value={currentTime}
                onChange={handleSeek}
                disabled={isExporting}
                className="w-full accent-accent-500"
              />
              {/* Keyframe dots on timeline */}
              {durationSec > 0 && (
                <div className="relative h-4 mt-1">
                  {zoomKeyframes.map((kf) => (
                    <button
                      key={kf.id}
                      onClick={() => {
                        setSelectedKeyframe(
                          kf.id === selectedKeyframe ? null : kf.id,
                        );
                        setCurrentTime(kf.time / 1000);
                        if (videoRef.current)
                          videoRef.current.currentTime = kf.time / 1000;
                      }}
                      className={`absolute top-0 w-3 h-3 rounded-full -translate-x-1/2 transition-all ${
                        kf.id === selectedKeyframe
                          ? 'bg-accent-400 scale-125 ring-2 ring-accent-500/30'
                          : 'bg-red-500 hover:scale-110'
                      }`}
                      style={{
                        left: `${(kf.time / duration) * 100}%`,
                      }}
                      title={`Zoom at ${formatTime(kf.time / 1000)}`}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ─── Settings sidebar ─── */}
        <div className="w-72 border-l border-dark-600 bg-dark-800 overflow-y-auto p-4 space-y-5 shrink-0">
          <div className="text-xs font-semibold text-dark-200 uppercase tracking-wider">
            Zoom Settings
          </div>

          <div className="space-y-3">
            {/* Zoom level */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-dark-300">Zoom Level</span>
                <span className="text-dark-100">
                  {config.defaultZoomLevel}x
                </span>
              </div>
              <input
                type="range"
                min={1.2}
                max={4}
                step={0.1}
                value={config.defaultZoomLevel}
                onChange={(e) =>
                  updateConfig({ defaultZoomLevel: +e.target.value })
                }
                className="w-full accent-accent-500"
              />
            </div>

            {/* Zoom in speed */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-dark-300">Zoom In</span>
                <span className="text-dark-100">
                  {config.zoomInDuration}ms
                </span>
              </div>
              <input
                type="range"
                min={100}
                max={800}
                step={50}
                value={config.zoomInDuration}
                onChange={(e) =>
                  updateConfig({ zoomInDuration: +e.target.value })
                }
                className="w-full accent-accent-500"
              />
            </div>

            {/* Hold */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-dark-300">Hold Duration</span>
                <span className="text-dark-100">{config.holdDuration}ms</span>
              </div>
              <input
                type="range"
                min={200}
                max={2000}
                step={100}
                value={config.holdDuration}
                onChange={(e) =>
                  updateConfig({ holdDuration: +e.target.value })
                }
                className="w-full accent-accent-500"
              />
            </div>

            {/* Zoom out speed */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-dark-300">Zoom Out</span>
                <span className="text-dark-100">
                  {config.zoomOutDuration}ms
                </span>
              </div>
              <input
                type="range"
                min={100}
                max={800}
                step={50}
                value={config.zoomOutDuration}
                onChange={(e) =>
                  updateConfig({ zoomOutDuration: +e.target.value })
                }
                className="w-full accent-accent-500"
              />
            </div>

            {/* Cursor highlight */}
            <label className="flex items-center gap-2 text-xs text-dark-200 cursor-pointer">
              <input
                type="checkbox"
                checked={config.cursorHighlight}
                onChange={(e) =>
                  updateConfig({ cursorHighlight: e.target.checked })
                }
                className="accent-accent-500"
              />
              Cursor highlight
            </label>

            {config.cursorHighlight && (
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-dark-300">Cursor Size</span>
                  <span className="text-dark-100">{config.cursorSize}px</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={60}
                  step={2}
                  value={config.cursorSize}
                  onChange={(e) =>
                    updateConfig({ cursorSize: +e.target.value })
                  }
                  className="w-full accent-accent-500"
                />
              </div>
            )}
          </div>

          {/* ─── Keyframe list ─── */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="text-xs font-semibold text-dark-200 uppercase tracking-wider">
                Zoom Points
              </div>
              <span className="text-[10px] text-dark-400">
                {zoomKeyframes.length} points
              </span>
            </div>

            <div className="space-y-1.5 max-h-60 overflow-y-auto">
              {zoomKeyframes.map((kf, i) => (
                <div
                  key={kf.id}
                  className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs cursor-pointer transition-colors ${
                    kf.id === selectedKeyframe
                      ? 'bg-accent-500/20 border border-accent-500/30'
                      : 'bg-dark-700 hover:bg-dark-600 border border-transparent'
                  }`}
                  onClick={() => {
                    setSelectedKeyframe(kf.id);
                    setCurrentTime(kf.time / 1000);
                    if (videoRef.current)
                      videoRef.current.currentTime = kf.time / 1000;
                  }}
                >
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-red-500" />
                    <span className="text-dark-100">Zoom {i + 1}</span>
                    <span className="text-dark-400">
                      {formatTime(kf.time / 1000)}
                    </span>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      removeZoomKeyframe(kf.id);
                    }}
                    className="text-dark-400 hover:text-red-400 transition-colors"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}

              {zoomKeyframes.length === 0 && (
                <p className="text-[10px] text-dark-400 text-center py-3">
                  No zoom points. Click &quot;Add Zoom Point&quot; or record
                  with clicks to auto-detect.
                </p>
              )}
            </div>
          </div>

          {/* Reset */}
          <button
            onClick={() => setZoomKeyframes([])}
            className="w-full text-xs text-dark-400 hover:text-dark-200 flex items-center justify-center gap-1.5 py-2 transition-colors"
          >
            <RotateCcw className="w-3 h-3" /> Reset All Zoom Points
          </button>
        </div>
      </div>

      {/* ─── Export overlay ─── */}
      {isExporting && (
        <div className="absolute inset-0 bg-dark-900/80 flex items-center justify-center z-50">
          <div className="bg-dark-800 rounded-xl p-6 shadow-2xl border border-dark-600 space-y-4 w-80">
            <div className="text-center space-y-1">
              <h3 className="text-dark-50 font-semibold">Exporting Video</h3>
              <p className="text-dark-400 text-xs">
                Rendering zoom effects at full resolution…
              </p>
            </div>
            <div className="w-full bg-dark-700 rounded-full h-2 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-accent-500 to-purple-600 rounded-full transition-all duration-300"
                style={{
                  width: `${Math.round(exportProgress * 100)}%`,
                }}
              />
            </div>
            <div className="text-center text-xs text-dark-300">
              {Math.round(exportProgress * 100)}%
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
