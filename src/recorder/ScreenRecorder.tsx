import { useRef, useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Monitor,
  Play,
  Pause,
  Square,
  Circle,
  Settings,
  Eye,
} from 'lucide-react';
import { useRecorderStore } from './store';
import { useScreenRecorder } from './useScreenRecorder';
import VideoEditor from './VideoEditor';

export default function ScreenRecorder() {
  const { phase, config, updateConfig } = useRecorderStore();
  const recorder = useScreenRecorder();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [countdown, setCountdown] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const elapsedRef = useRef(0);
  const timerRef = useRef(0);

  /* ── Wire stream → preview video and register for pointer tracking ── */
  useEffect(() => {
    if (!videoRef.current || !recorder.streamRef.current) return;
    const v = videoRef.current;
    v.srcObject = recorder.streamRef.current;
    v.play().catch(() => {});
    // Register element so useScreenRecorder can track pointer coords relative to it
    recorder.setPreviewVideo(v);
  }, [phase, recorder]);

  /* ── Cleanup ── */
  useEffect(() => () => { clearInterval(timerRef.current); }, []);

  /* ── Countdown then start ── */
  const beginCountdown = useCallback(() => {
    let n = 3;
    setCountdown(n);
    useRecorderStore.getState().setPhase('countdown');
    const iv = setInterval(() => {
      n -= 1;
      if (n <= 0) {
        clearInterval(iv);
        setCountdown(0);
        recorder.startRecording();
        elapsedRef.current = 0;
        setElapsed(0);
        timerRef.current = window.setInterval(() => {
          elapsedRef.current += 0.05;
          setElapsed(elapsedRef.current);
        }, 50);
      } else {
        setCountdown(n);
      }
    }, 1000);
  }, [recorder]);

  const handleStop = () => {
    clearInterval(timerRef.current);
    recorder.stopRecording();
  };

  const handlePause = () => { recorder.pauseRecording(); clearInterval(timerRef.current); };
  const handleResume = () => {
    recorder.resumeRecording();
    timerRef.current = window.setInterval(() => {
      elapsedRef.current += 0.05; setElapsed(elapsedRef.current);
    }, 50);
  };

  const fmtTime = (s: number) => {
    const m = Math.floor(s / 60);
    return `${m.toString().padStart(2, '0')}:${Math.floor(s % 60).toString().padStart(2, '0')}`;
  };

  // ── Editing / exporting → full editor ─────────────────────
  if (phase === 'editing' || phase === 'exporting') return <VideoEditor />;

  // ── Idle screen ────────────────────────────────────────────
  if (phase === 'idle') {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-8 p-8">
        <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 180 }}
          className="flex flex-col items-center gap-6 max-w-xl w-full">

          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-red-500/20 to-red-600/10 flex items-center justify-center border border-red-500/20">
            <Monitor className="w-10 h-10 text-red-400" />
          </div>
          <div className="text-center space-y-2">
            <h2 className="text-2xl font-bold text-dark-50">Smart Screen Recorder</h2>
            <p className="text-dark-400 text-sm leading-relaxed max-w-md">
              Record your screen, then add automatic zoom effects on clicks. Click on the live preview during recording to mark zoom points.
            </p>
          </div>

          {/* Config card */}
          <div className="w-full bg-dark-800 border border-dark-600 rounded-xl p-5 space-y-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-dark-200 uppercase tracking-wider">
              <Settings className="w-3.5 h-3.5" /> Default Settings
            </div>

            <Sld label="Zoom Level" value={config.defaultZoomLevel} min={1.2} max={4} step={0.1} suffix="x"
              onChange={(v) => updateConfig({ defaultZoomLevel: v })} />
            <Sld label="Zoom In" value={config.zoomInDuration} min={100} max={800} step={50} suffix="ms"
              onChange={(v) => updateConfig({ zoomInDuration: v })} />
            <Sld label="Hold" value={config.holdDuration} min={200} max={2000} step={100} suffix="ms"
              onChange={(v) => updateConfig({ holdDuration: v })} />
            <Sld label="Zoom Out" value={config.zoomOutDuration} min={100} max={800} step={50} suffix="ms"
              onChange={(v) => updateConfig({ zoomOutDuration: v })} />

            <label className="flex items-center gap-2 text-xs text-dark-200 cursor-pointer pt-1">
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
          </div>

          <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
            onClick={() => recorder.startCapture()}
            className="w-full py-3 bg-gradient-to-r from-red-500 to-red-600 rounded-xl text-white font-semibold flex items-center justify-center gap-2 shadow-lg shadow-red-500/20">
            <Circle className="w-4 h-4 fill-current" /> Start Screen Capture
          </motion.button>
        </motion.div>
      </div>
    );
  }

  // ── Preview / Countdown / Recording / Paused ──────────────
  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Live preview — large */}
      <div className="flex-1 flex items-center justify-center bg-black p-3 min-h-0 relative">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="max-w-full max-h-full rounded-lg"
          style={{ objectFit: 'contain' }}
        />

        {/* Countdown overlay */}
        <AnimatePresence>
          {phase === 'countdown' && countdown > 0 && (
            <motion.div key="cd" initial={{ scale: 2, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.5, opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="absolute inset-0 flex items-center justify-center bg-black/60 z-10">
              <span className="text-8xl font-black text-white drop-shadow-2xl">{countdown}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Recording indicator + hint */}
        {phase === 'recording' && (
          <div className="absolute top-3 left-3 flex flex-col gap-2 z-10">
            <div className="flex items-center gap-2 bg-dark-900/80 px-3 py-1.5 rounded-full border border-dark-600">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />
              <span className="text-xs text-dark-100 font-mono">{fmtTime(elapsed)}</span>
            </div>
            <div className="flex items-center gap-1.5 bg-dark-900/70 px-2.5 py-1 rounded-full text-[10px] text-dark-300">
              <Eye className="w-3 h-3" /> Click on the preview to mark zoom points
            </div>
          </div>
        )}
        {phase === 'paused' && (
          <div className="absolute top-3 left-3 z-10">
            <div className="flex items-center gap-2 bg-dark-900/80 px-3 py-1.5 rounded-full border border-yellow-500/30">
              <span className="w-2.5 h-2.5 rounded-full bg-yellow-500" />
              <span className="text-xs text-yellow-300 font-mono">Paused {fmtTime(elapsed)}</span>
            </div>
          </div>
        )}
      </div>

      {/* Controls bar */}
      <div className="shrink-0 flex items-center justify-center gap-3 px-4 py-3 bg-dark-800 border-t border-dark-600">
        {phase === 'preview' && (
          <>
            <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={beginCountdown}
              className="px-6 py-2.5 bg-gradient-to-r from-red-500 to-red-600 rounded-full text-white font-semibold flex items-center gap-2 shadow-lg shadow-red-500/20">
              <Play className="w-4 h-4" /> Start Recording
            </motion.button>
            <button onClick={() => recorder.cancelCapture()}
              className="px-4 py-2.5 bg-dark-700 hover:bg-dark-600 rounded-full text-dark-200 text-sm transition-colors">Cancel</button>
          </>
        )}

        {phase === 'recording' && (
          <>
            <button onClick={handlePause}
              className="w-10 h-10 rounded-full bg-yellow-500/20 text-yellow-400 hover:bg-yellow-500/30 flex items-center justify-center transition-colors">
              <Pause className="w-5 h-5" />
            </button>
            <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={handleStop}
              className="px-6 py-2.5 bg-gradient-to-r from-red-500 to-red-600 rounded-full text-white font-semibold flex items-center gap-2 shadow-lg shadow-red-500/20">
              <Square className="w-4 h-4 fill-current" /> Stop
            </motion.button>
          </>
        )}

        {phase === 'paused' && (
          <>
            <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={handleResume}
              className="px-5 py-2.5 bg-gradient-to-r from-accent-500 to-purple-600 rounded-full text-white font-semibold flex items-center gap-2 shadow-lg shadow-accent-500/20">
              <Play className="w-4 h-4" /> Resume
            </motion.button>
            <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={handleStop}
              className="px-5 py-2.5 bg-gradient-to-r from-red-500 to-red-600 rounded-full text-white font-semibold flex items-center gap-2 shadow-lg shadow-red-500/20">
              <Square className="w-4 h-4 fill-current" /> Stop
            </motion.button>
          </>
        )}
      </div>
    </div>
  );
}

/* ── Slider helper ── */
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
