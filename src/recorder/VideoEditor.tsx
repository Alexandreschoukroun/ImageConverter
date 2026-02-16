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
  MousePointer2,
} from 'lucide-react';
import { useRecorderStore } from './store';
import { easeInOutCubic, clamp } from './easing';
import type { ZoomKeyframe, TrackedMouseEvent } from './types';

/* ─── Binary-search nearest mouse event ─── */
function nearestMouse(events: TrackedMouseEvent[], ms: number) {
  if (!events.length) return null;
  let lo = 0, hi = events.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (events[mid].timestamp < ms) lo = mid + 1; else hi = mid;
  }
  const a = events[Math.max(0, lo - 1)];
  const b = events[lo];
  return Math.abs((a?.timestamp ?? Infinity) - ms) <= Math.abs((b?.timestamp ?? Infinity) - ms) ? a : b;
}

/* ─── Compute zoom state at a given time ─── */
function computeZoom(ms: number, keyframes: ZoomKeyframe[]) {
  for (const kf of keyframes) {
    const t1 = kf.time;
    const t2 = t1 + kf.zoomInDuration;
    const t3 = t2 + kf.holdDuration;
    const t4 = t3 + kf.zoomOutDuration;
    if (ms < t1 || ms >= t4) continue;
    let zoom: number;
    if (ms < t2) {
      zoom = 1 + (kf.zoomLevel - 1) * easeInOutCubic((ms - t1) / kf.zoomInDuration);
    } else if (ms < t3) {
      zoom = kf.zoomLevel;
    } else {
      zoom = kf.zoomLevel - (kf.zoomLevel - 1) * easeInOutCubic((ms - t3) / kf.zoomOutDuration);
    }
    return { zoom, cx: kf.x, cy: kf.y };
  }
  return { zoom: 1, cx: 0.5, cy: 0.5 };
}

/* ═══════════════════ VIDEO EDITOR ═══════════════════ */
export default function VideoEditor() {
  const {
    recordedBlob, zoomKeyframes, duration, config, videoWidth, videoHeight,
    mouseEvents, removeZoomKeyframe, updateConfig, resetRecorder,
    setZoomKeyframes, addZoomKeyframe, setPhase,
  } = useRecorderStore();

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const animRef = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [curTime, setCurTime] = useState(0);
  const [selKf, setSelKf] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [exportPct, setExportPct] = useState(0);
  const [addingClickMode, setAddingClickMode] = useState(false);

  const durSec = duration / 1000;

  /* ── Load video blob ── */
  useEffect(() => {
    if (!recordedBlob || !videoRef.current) return;
    const url = URL.createObjectURL(recordedBlob);
    videoRef.current.src = url;
    videoRef.current.load();
    return () => URL.revokeObjectURL(url);
  }, [recordedBlob]);

  /* ── Render one frame on the canvas ── */
  const renderFrame = useCallback((sec: number) => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.readyState < 2) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Size canvas to fill its CSS container at device pixel ratio
    const dpr = window.devicePixelRatio || 1;
    const cw = canvas.clientWidth;
    const ch = canvas.clientHeight;
    if (canvas.width !== cw * dpr || canvas.height !== ch * dpr) {
      canvas.width = cw * dpr;
      canvas.height = ch * dpr;
    }

    const vw = video.videoWidth || videoWidth;
    const vh = video.videoHeight || videoHeight;
    const ms = sec * 1000;
    const { zoom, cx, cy } = computeZoom(ms, zoomKeyframes);

    const sw = vw / zoom;
    const sh = vh / zoom;
    let sx = cx * vw - sw / 2;
    let sy = cy * vh - sh / 2;
    sx = clamp(sx, 0, vw - sw);
    sy = clamp(sy, 0, vh - sh);

    ctx.drawImage(video, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);

    // ── Cursor highlight ──
    if (config.cursorHighlight && mouseEvents.length > 0) {
      const m = nearestMouse(mouseEvents, ms);
      if (m && Math.abs(m.timestamp - ms) < 300) {
        const mx = ((m.x * vw - sx) / sw) * canvas.width;
        const my = ((m.y * vh - sy) / sh) * canvas.height;
        if (mx >= 0 && mx <= canvas.width && my >= 0 && my <= canvas.height) {
          // Scale cursor relative to canvas, not just dpr
          // cursorSize=30 should feel like ~30px on the visible canvas
          const baseR = config.cursorSize * (canvas.width / 900); // responsive
          const r = Math.max(baseR, 8 * dpr);

          // Outer glow
          const grad = ctx.createRadialGradient(mx, my, 0, mx, my, r);
          grad.addColorStop(0, config.cursorColor + '70');
          grad.addColorStop(0.5, config.cursorColor + '30');
          grad.addColorStop(1, config.cursorColor + '00');
          ctx.beginPath();
          ctx.arc(mx, my, r, 0, Math.PI * 2);
          ctx.fillStyle = grad;
          ctx.fill();

          // Inner ring
          ctx.beginPath();
          ctx.arc(mx, my, r * 0.35, 0, Math.PI * 2);
          ctx.strokeStyle = config.cursorColor + 'aa';
          ctx.lineWidth = Math.max(2 * dpr, 3);
          ctx.stroke();

          // Center dot
          ctx.beginPath();
          ctx.arc(mx, my, r * 0.12, 0, Math.PI * 2);
          ctx.fillStyle = config.cursorColor + 'dd';
          ctx.fill();
        }
      }
    }
  }, [zoomKeyframes, config, mouseEvents, videoWidth, videoHeight]);

  /* ── Playback loop ── */
  useEffect(() => {
    if (!playing) return;
    const v = videoRef.current;
    if (!v) return;
    v.play();
    const tick = () => {
      setCurTime(v.currentTime);
      renderFrame(v.currentTime);
      if (!v.paused && !v.ended) animRef.current = requestAnimationFrame(tick);
      else setPlaying(false);
    };
    animRef.current = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(animRef.current); v.pause(); };
  }, [playing, renderFrame]);

  /* ── Re-render when paused (seek / keyframe changes / config changes) ── */
  useEffect(() => {
    if (playing) return;
    const v = videoRef.current;
    if (!v) return;
    const onSeeked = () => renderFrame(v.currentTime);
    v.addEventListener('seeked', onSeeked);
    // Immediately render current frame (covers config changes)
    if (v.readyState >= 2) renderFrame(v.currentTime);
    return () => v.removeEventListener('seeked', onSeeked);
  }, [curTime, playing, renderFrame, zoomKeyframes, config]);

  /* ── Seek ── */
  const seek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const t = +e.target.value;
    setCurTime(t);
    if (videoRef.current) videoRef.current.currentTime = t;
  };

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.ended) { v.currentTime = 0; setCurTime(0); }
    setPlaying(!playing);
  };

  /* ── Click on canvas to add zoom point at that position ── */
  const handleCanvasClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!addingClickMode) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    addZoomKeyframe({
      id: `click-${Date.now()}`,
      time: curTime * 1000,
      x: clamp(x, 0, 1),
      y: clamp(y, 0, 1),
      zoomLevel: config.defaultZoomLevel,
      zoomInDuration: config.zoomInDuration,
      holdDuration: config.holdDuration,
      zoomOutDuration: config.zoomOutDuration,
    });
    setAddingClickMode(false);
  }, [addingClickMode, curTime, config, addZoomKeyframe]);

  /* ── Add keyframe (snap to nearest click or center) ── */
  const addKfAtTime = () => {
    const ms = curTime * 1000;
    let x = 0.5, y = 0.5;
    const clicks = mouseEvents.filter((c) => c.type === 'click');
    if (clicks.length) {
      const best = clicks.reduce((a, b) =>
        Math.abs(a.timestamp - ms) < Math.abs(b.timestamp - ms) ? a : b,
      );
      if (Math.abs(best.timestamp - ms) < 3000) { x = best.x; y = best.y; }
    }
    addZoomKeyframe({
      id: `manual-${Date.now()}`,
      time: ms,
      x, y,
      zoomLevel: config.defaultZoomLevel,
      zoomInDuration: config.zoomInDuration,
      holdDuration: config.holdDuration,
      zoomOutDuration: config.zoomOutDuration,
    });
  };

  /* ── Export ── */
  const handleExport = async () => {
    const video = videoRef.current;
    if (!video || !recordedBlob) return;
    setExporting(true); setExportPct(0); setPhase('exporting');

    const oc = document.createElement('canvas');
    oc.width = videoWidth; oc.height = videoHeight;
    const octx = oc.getContext('2d')!;

    const cs = oc.captureStream(30);
    const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      ? 'video/webm;codecs=vp9' : 'video/webm';
    const mr = new MediaRecorder(cs, { mimeType: mime, videoBitsPerSecond: 10_000_000 });
    const chunks: Blob[] = [];
    mr.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
    mr.onstop = () => {
      const blob = new Blob(chunks, { type: mime });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `screencraft-${Date.now()}.webm`;
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      URL.revokeObjectURL(a.href);
      setExporting(false); setPhase('editing');
    };
    mr.start(100);

    video.currentTime = 0;
    await new Promise<void>((r) => { video.onseeked = () => r(); });
    video.play();

    const loop = () => {
      if (video.ended || video.paused) { mr.stop(); return; }
      const sec = video.currentTime;
      setExportPct(sec / Math.max(durSec, 0.01)); setCurTime(sec);
      const vw2 = video.videoWidth, vh2 = video.videoHeight;
      const ms2 = sec * 1000;
      const { zoom, cx, cy } = computeZoom(ms2, zoomKeyframes);
      const sw = vw2 / zoom, sh = vh2 / zoom;
      let sx2 = cx * vw2 - sw / 2, sy2 = cy * vh2 - sh / 2;
      sx2 = clamp(sx2, 0, vw2 - sw); sy2 = clamp(sy2, 0, vh2 - sh);
      octx.drawImage(video, sx2, sy2, sw, sh, 0, 0, oc.width, oc.height);

      if (config.cursorHighlight && mouseEvents.length) {
        const m = nearestMouse(mouseEvents, ms2);
        if (m && Math.abs(m.timestamp - ms2) < 300) {
          const mx2 = ((m.x * vw2 - sx2) / sw) * oc.width;
          const my2 = ((m.y * vh2 - sy2) / sh) * oc.height;
          if (mx2 >= 0 && mx2 <= oc.width && my2 >= 0 && my2 <= oc.height) {
            const rr = config.cursorSize * (oc.width / 900);
            const gr = octx.createRadialGradient(mx2, my2, 0, mx2, my2, rr);
            gr.addColorStop(0, config.cursorColor + '70');
            gr.addColorStop(0.5, config.cursorColor + '30');
            gr.addColorStop(1, config.cursorColor + '00');
            octx.beginPath(); octx.arc(mx2, my2, rr, 0, Math.PI * 2);
            octx.fillStyle = gr; octx.fill();
          }
        }
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  };

  const fmtTime = (s: number) => {
    const m = Math.floor(s / 60);
    return `${m.toString().padStart(2, '0')}:${Math.floor(s % 60).toString().padStart(2, '0')}`;
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden relative">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-2.5 border-b border-dark-600 bg-dark-800 shrink-0">
        <button onClick={resetRecorder} className="flex items-center gap-2 text-sm text-dark-300 hover:text-dark-100 transition-colors">
          <ArrowLeft className="w-4 h-4" /> New Recording
        </button>
        <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={handleExport} disabled={exporting}
          className="px-4 py-2 bg-gradient-to-r from-accent-500 to-purple-600 rounded-lg text-white text-sm font-semibold flex items-center gap-2 shadow-lg shadow-accent-500/20 disabled:opacity-50">
          <Download className="w-4 h-4" />
          {exporting ? `Exporting ${Math.round(exportPct * 100)}%` : 'Export Video'}
        </motion.button>
      </div>

      <div className="flex-1 flex overflow-hidden min-h-0">
        {/* ────── Video & Timeline ────── */}
        <div className="flex-1 flex flex-col overflow-hidden min-w-0">
          {/* Canvas — fills all available space */}
          <div ref={wrapperRef} className="flex-1 flex items-center justify-center bg-black min-h-0 p-2 overflow-hidden">
            <canvas
              ref={canvasRef}
              onClick={handleCanvasClick}
              className="max-w-full max-h-full rounded-lg"
              style={{
                aspectRatio: `${videoWidth || 16} / ${videoHeight || 9}`,
                width: '100%',
                height: '100%',
                objectFit: 'contain',
                cursor: addingClickMode ? 'crosshair' : 'default',
              }}
            />
            <video ref={videoRef} className="hidden" playsInline preload="auto" muted />
          </div>

          {/* Timeline */}
          <div className="px-4 py-3 border-t border-dark-600 bg-dark-800 shrink-0 space-y-2">
            <div className="flex items-center gap-3">
              <button onClick={togglePlay} disabled={exporting}
                className="w-8 h-8 rounded-full bg-dark-700 flex items-center justify-center text-dark-100 hover:bg-dark-600 transition-colors disabled:opacity-50 shrink-0">
                {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
              </button>
              <span className="text-xs text-dark-300 font-mono w-28 shrink-0">
                {fmtTime(curTime)} / {fmtTime(durSec)}
              </span>
              <button onClick={addKfAtTime} disabled={exporting}
                className="text-xs text-accent-400 hover:text-accent-300 flex items-center gap-1 transition-colors disabled:opacity-50 shrink-0">
                <Plus className="w-3 h-3" /> Add Zoom
              </button>
              <button
                onClick={() => setAddingClickMode(!addingClickMode)}
                disabled={exporting}
                className={`text-xs flex items-center gap-1 transition-colors disabled:opacity-50 shrink-0 ${addingClickMode ? 'text-yellow-400' : 'text-dark-400 hover:text-dark-200'}`}>
                <MousePointer2 className="w-3 h-3" /> {addingClickMode ? 'Click on video…' : 'Pick Position'}
              </button>
            </div>

            {/* Seek bar + keyframe markers */}
            <div className="relative">
              <input type="range" min={0} max={durSec || 1} step={0.01} value={curTime} onChange={seek}
                disabled={exporting} className="w-full accent-accent-500" />
              {durSec > 0 && (
                <div className="relative h-3 mt-0.5">
                  {zoomKeyframes.map((kf) => {
                    const kfDur = kf.zoomInDuration + kf.holdDuration + kf.zoomOutDuration;
                    const leftPct = (kf.time / duration) * 100;
                    const widthPct = (kfDur / duration) * 100;
                    return (
                      <div key={kf.id} className="absolute top-0 h-full" style={{ left: `${leftPct}%`, width: `${widthPct}%` }}>
                        {/* Zoom duration bar */}
                        <div className={`absolute inset-0 rounded-full ${kf.id === selKf ? 'bg-accent-500/40' : 'bg-red-500/20'}`} />
                        {/* Dot */}
                        <button
                          onClick={() => {
                            setSelKf(kf.id === selKf ? null : kf.id);
                            setCurTime(kf.time / 1000);
                            if (videoRef.current) videoRef.current.currentTime = kf.time / 1000;
                          }}
                          className={`absolute top-0 left-0 w-3 h-3 rounded-full -translate-x-1/2 transition-all ${
                            kf.id === selKf ? 'bg-accent-400 scale-125 ring-2 ring-accent-500/30' : 'bg-red-500 hover:scale-110'
                          }`}
                          title={`Zoom ${fmtTime(kf.time / 1000)}`}
                        />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ────── Sidebar ────── */}
        <div className="w-64 border-l border-dark-600 bg-dark-800 overflow-y-auto p-4 space-y-4 shrink-0">
          <div className="text-xs font-semibold text-dark-200 uppercase tracking-wider">Zoom Settings</div>

          {/* Zoom level */}
          <Sld label="Zoom Level" value={config.defaultZoomLevel} min={1.2} max={4} step={0.1}
            suffix="x" onChange={(v) => updateConfig({ defaultZoomLevel: v })} />
          <Sld label="Zoom In" value={config.zoomInDuration} min={100} max={800} step={50}
            suffix="ms" onChange={(v) => updateConfig({ zoomInDuration: v })} />
          <Sld label="Hold" value={config.holdDuration} min={200} max={2000} step={100}
            suffix="ms" onChange={(v) => updateConfig({ holdDuration: v })} />
          <Sld label="Zoom Out" value={config.zoomOutDuration} min={100} max={800} step={50}
            suffix="ms" onChange={(v) => updateConfig({ zoomOutDuration: v })} />

          {/* Cursor */}
          <label className="flex items-center gap-2 text-xs text-dark-200 cursor-pointer">
            <input type="checkbox" checked={config.cursorHighlight}
              onChange={(e) => updateConfig({ cursorHighlight: e.target.checked })} className="accent-accent-500" />
            Cursor glow
          </label>
          {config.cursorHighlight && (
            <>
              <Sld label="Cursor Size" value={config.cursorSize} min={10} max={80} step={2}
                suffix="px" onChange={(v) => updateConfig({ cursorSize: v })} />
              <div className="space-y-1">
                <span className="text-xs text-dark-300">Cursor Color</span>
                <input type="color" value={config.cursorColor}
                  onChange={(e) => updateConfig({ cursorColor: e.target.value })}
                  className="w-full h-8 rounded cursor-pointer bg-dark-700 border border-dark-500" />
              </div>
            </>
          )}

          {/* Keyframe list */}
          <div className="space-y-2 pt-2 border-t border-dark-600">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-dark-200 uppercase tracking-wider">Zoom Points</span>
              <span className="text-[10px] text-dark-400">{zoomKeyframes.length}</span>
            </div>

            <div className="space-y-1 max-h-48 overflow-y-auto">
              {zoomKeyframes.map((kf, i) => (
                <div key={kf.id}
                  className={`flex items-center justify-between px-2 py-1.5 rounded-lg text-xs cursor-pointer transition-colors ${
                    kf.id === selKf ? 'bg-accent-500/20 border border-accent-500/30' : 'bg-dark-700 hover:bg-dark-600 border border-transparent'
                  }`}
                  onClick={() => { setSelKf(kf.id); setCurTime(kf.time / 1000); if (videoRef.current) videoRef.current.currentTime = kf.time / 1000; }}>
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-red-500" />
                    <span className="text-dark-100">Zoom {i + 1}</span>
                    <span className="text-dark-400">{fmtTime(kf.time / 1000)}</span>
                  </div>
                  <button onClick={(ev) => { ev.stopPropagation(); removeZoomKeyframe(kf.id); }}
                    className="text-dark-400 hover:text-red-400 transition-colors"><Trash2 className="w-3 h-3" /></button>
                </div>
              ))}
              {!zoomKeyframes.length && (
                <p className="text-[10px] text-dark-400 text-center py-3">
                  No zoom points yet. Use &quot;Add Zoom&quot; or &quot;Pick Position&quot; to create one.
                </p>
              )}
            </div>

            {zoomKeyframes.length > 0 && (
              <button onClick={() => setZoomKeyframes([])}
                className="w-full text-xs text-dark-400 hover:text-dark-200 flex items-center justify-center gap-1.5 py-1.5 transition-colors">
                <RotateCcw className="w-3 h-3" /> Reset All
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Export overlay */}
      {exporting && (
        <div className="absolute inset-0 bg-dark-900/80 flex items-center justify-center z-50">
          <div className="bg-dark-800 rounded-xl p-6 shadow-2xl border border-dark-600 space-y-4 w-80">
            <div className="text-center space-y-1">
              <h3 className="text-dark-50 font-semibold">Exporting Video</h3>
              <p className="text-dark-400 text-xs">Rendering zoom effects at full resolution…</p>
            </div>
            <div className="w-full bg-dark-700 rounded-full h-2 overflow-hidden">
              <div className="h-full bg-gradient-to-r from-accent-500 to-purple-600 rounded-full transition-all duration-300"
                style={{ width: `${Math.round(exportPct * 100)}%` }} />
            </div>
            <div className="text-center text-xs text-dark-300">{Math.round(exportPct * 100)}%</div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Tiny slider helper ── */
function Sld({ label, value, min, max, step, suffix, onChange }: {
  label: string; value: number; min: number; max: number;
  step: number; suffix: string; onChange: (v: number) => void;
}) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <span className="text-dark-300">{label}</span>
        <span className="text-dark-100">{value}{suffix}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(+e.target.value)} className="w-full accent-accent-500" />
    </div>
  );
}
