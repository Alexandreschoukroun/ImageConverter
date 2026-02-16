import { useRef, useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Video,
  Circle,
  Square,
  Pause,
  Play,
  X,
  Settings,
  MonitorUp,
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

  /* ─── Set video srcObject when stream is ready ─── */
  useEffect(() => {
    if (
      (phase === 'preview' || phase === 'countdown' || phase === 'recording' || phase === 'paused') &&
      videoRef.current &&
      recorder.streamRef.current
    ) {
      videoRef.current.srcObject = recorder.streamRef.current;
    }
  }, [phase, recorder.streamRef]);

  /* ─── Elapsed timer during recording ─── */
  useEffect(() => {
    if (phase === 'recording') {
      const start = Date.now() - elapsedRef.current;
      const interval = setInterval(() => {
        const ms = Date.now() - start;
        elapsedRef.current = ms;
        setElapsed(ms);
      }, 100);
      return () => clearInterval(interval);
    }
  }, [phase]);

  const handleStartCapture = async () => {
    const stream = await recorder.startCapture();
    if (stream && videoRef.current) {
      videoRef.current.srcObject = stream;
    }
  };

  const handleStartRecording = () => {
    let count = 3;
    setCountdown(count);
    useRecorderStore.getState().setPhase('countdown');

    const interval = setInterval(() => {
      count -= 1;
      if (count <= 0) {
        clearInterval(interval);
        setCountdown(0);
        elapsedRef.current = 0;
        setElapsed(0);
        recorder.startRecording();
      } else {
        setCountdown(count);
      }
    }, 1000);
  };

  const handleStop = () => {
    recorder.stopRecording();
    elapsedRef.current = 0;
    setElapsed(0);
  };

  const formatTime = (ms: number) => {
    const s = Math.floor(ms / 1000);
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
  };

  /* ─── Show video editor after recording ─── */
  if (phase === 'editing' || phase === 'exporting') {
    return <VideoEditor />;
  }

  /* ─── Capture phases share a single video element ─── */
  const isCapturing =
    phase === 'preview' ||
    phase === 'countdown' ||
    phase === 'recording' ||
    phase === 'paused';

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-8 gap-6 relative overflow-auto">
      {/* ═══ IDLE ═══ */}
      {phase === 'idle' && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center gap-8 max-w-lg w-full"
        >
          {/* Hero icon */}
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-red-500 to-pink-600 flex items-center justify-center shadow-lg shadow-red-500/20">
            <Video className="w-10 h-10 text-white" />
          </div>

          <div className="text-center space-y-2">
            <h2 className="text-2xl font-bold text-dark-50">
              Smart Screen Recorder
            </h2>
            <p className="text-dark-300 text-sm leading-relaxed max-w-md">
              Record your screen and automatically create smooth zoom effects on
              every click — perfect for product demos, tutorials, and
              presentations.
            </p>
          </div>

          {/* Settings card */}
          <div className="w-full space-y-4 bg-dark-800 rounded-xl p-5 border border-dark-600">
            <div className="flex items-center gap-2 text-dark-200 text-xs font-medium uppercase tracking-wider">
              <Settings className="w-3.5 h-3.5" />
              Recording Settings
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

              {/* Zoom speed */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-dark-300">Zoom Speed</span>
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
                    updateConfig({
                      zoomInDuration: +e.target.value,
                      zoomOutDuration: Math.round(+e.target.value * 1.3),
                    })
                  }
                  className="w-full accent-accent-500"
                />
              </div>

              {/* Hold duration */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-dark-300">Hold Duration</span>
                  <span className="text-dark-100">
                    {config.holdDuration}ms
                  </span>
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
                Cursor highlight glow
              </label>
            </div>
          </div>

          {/* Start button */}
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleStartCapture}
            className="w-full py-3 bg-gradient-to-r from-red-500 to-pink-600 rounded-xl text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-red-500/20 hover:shadow-red-500/30 transition-shadow"
          >
            <MonitorUp className="w-4 h-4" />
            Select Screen to Record
          </motion.button>
        </motion.div>
      )}

      {/* ═══ CAPTURE PHASES (preview / countdown / recording / paused) ═══ */}
      {isCapturing && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex flex-col items-center gap-4 w-full max-w-4xl"
        >
          {/* Recording indicator */}
          {(phase === 'recording' || phase === 'paused') && (
            <div className="flex items-center gap-3">
              <div
                className={`w-3 h-3 rounded-full ${
                  phase === 'recording'
                    ? 'bg-red-500 animate-pulse'
                    : 'bg-yellow-500'
                }`}
              />
              <span className="text-dark-100 text-sm font-medium">
                {phase === 'recording' ? 'Recording' : 'Paused'}
              </span>
              <span className="text-dark-300 text-sm font-mono">
                {formatTime(elapsed)}
              </span>
            </div>
          )}

          {/* Video preview */}
          <div className="relative w-full rounded-xl overflow-hidden border border-dark-600 shadow-2xl">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full bg-black"
            />

            {/* Countdown overlay */}
            {phase === 'countdown' && (
              <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                <motion.div
                  key={countdown}
                  initial={{ scale: 2, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.4, ease: 'easeOut' }}
                  className="text-8xl font-bold text-white drop-shadow-2xl"
                >
                  {countdown}
                </motion.div>
              </div>
            )}

            {/* Paused overlay */}
            {phase === 'paused' && (
              <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                <span className="text-white text-lg font-semibold">
                  Paused
                </span>
              </div>
            )}
          </div>

          {/* Controls */}
          <div className="flex gap-3">
            {phase === 'preview' && (
              <>
                <button
                  onClick={recorder.cancelCapture}
                  className="px-5 py-2.5 bg-dark-700 border border-dark-500 rounded-lg text-dark-200 text-sm hover:bg-dark-600 transition-colors flex items-center gap-2"
                >
                  <X className="w-4 h-4" /> Cancel
                </button>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleStartRecording}
                  className="px-6 py-2.5 bg-red-500 rounded-lg text-white font-semibold text-sm flex items-center gap-2 shadow-lg shadow-red-500/20"
                >
                  <Circle className="w-4 h-4 fill-current" /> Start Recording
                </motion.button>
              </>
            )}

            {phase === 'recording' && (
              <>
                <button
                  onClick={recorder.pauseRecording}
                  className="px-5 py-2.5 bg-dark-700 border border-dark-500 rounded-lg text-dark-200 text-sm hover:bg-dark-600 transition-colors flex items-center gap-2"
                >
                  <Pause className="w-4 h-4" /> Pause
                </button>
                <button
                  onClick={handleStop}
                  className="px-5 py-2.5 bg-red-500 rounded-lg text-white font-semibold text-sm flex items-center gap-2 shadow-lg shadow-red-500/20"
                >
                  <Square className="w-4 h-4 fill-current" /> Stop
                </button>
              </>
            )}

            {phase === 'paused' && (
              <>
                <button
                  onClick={recorder.resumeRecording}
                  className="px-5 py-2.5 bg-dark-700 border border-dark-500 rounded-lg text-dark-200 text-sm hover:bg-dark-600 transition-colors flex items-center gap-2"
                >
                  <Play className="w-4 h-4" /> Resume
                </button>
                <button
                  onClick={handleStop}
                  className="px-5 py-2.5 bg-red-500 rounded-lg text-white font-semibold text-sm flex items-center gap-2 shadow-lg shadow-red-500/20"
                >
                  <Square className="w-4 h-4 fill-current" /> Stop
                </button>
              </>
            )}
          </div>
        </motion.div>
      )}
    </div>
  );
}
