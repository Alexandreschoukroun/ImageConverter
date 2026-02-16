import { useRef, useCallback, useEffect } from 'react';
import { useRecorderStore } from './store';
import type { TrackedMouseEvent } from './types';

/**
 * Core hook — screen capture, MediaRecorder, mouse tracking.
 *
 * Mouse coordinates are tracked relative to the live <video> preview element
 * (normalized 0‑1), so they match perfectly with the captured content regardless
 * of whether a tab, window or full screen is being shared.
 */
export function useScreenRecorder() {
  const store = useRecorderStore;
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const startTimeRef = useRef(0);
  const mouseEventsRef = useRef<TrackedMouseEvent[]>([]);
  const timerRef = useRef<number>(0);
  const durationRef = useRef(0);
  const previewVideoRef = useRef<HTMLVideoElement | null>(null);

  /** Attach the live‑preview <video> so we can compute relative coords */
  const setPreviewVideo = useCallback((el: HTMLVideoElement | null) => {
    previewVideoRef.current = el;
  }, []);

  /* ── Pointer tracking relative to video preview ── */
  const trackPointer = useCallback(
    (e: PointerEvent, type: 'move' | 'click') => {
      if (!startTimeRef.current) return;
      const vid = previewVideoRef.current;
      if (!vid) return;
      const rect = vid.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const x = (e.clientX - rect.left) / rect.width;
      const y = (e.clientY - rect.top) / rect.height;
      if (x < -0.05 || x > 1.05 || y < -0.05 || y > 1.05) return; // small tolerance
      mouseEventsRef.current.push({
        x: Math.max(0, Math.min(1, x)),
        y: Math.max(0, Math.min(1, y)),
        timestamp: performance.now() - startTimeRef.current,
        type,
      });
    },
    [],
  );

  const onPointerMove = useCallback(
    (e: PointerEvent) => trackPointer(e, 'move'),
    [trackPointer],
  );
  const onPointerDown = useCallback(
    (e: PointerEvent) => trackPointer(e, 'click'),
    [trackPointer],
  );

  /* ── Start screen capture ── */
  const startCapture = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: { ideal: 30 }, width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: true,
      });
      streamRef.current = stream;
      const track = stream.getVideoTracks()[0];
      const s = track.getSettings();
      store.getState().setVideoDimensions(s.width || 1920, s.height || 1080);
      track.addEventListener('ended', () => {
        const ph = store.getState().phase;
        if (ph === 'recording' || ph === 'paused') stopRecording();
        else cancelCapture();
      });
      store.getState().setPhase('preview');
      return stream;
    } catch {
      return null;
    }
  }, []);

  const pickMime = () => {
    for (const m of [
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8,opus',
      'video/webm',
    ]) {
      if (MediaRecorder.isTypeSupported(m)) return m;
    }
    return '';
  };

  /* ── Start recording ── */
  const startRecording = useCallback(() => {
    const stream = streamRef.current;
    if (!stream) return;
    chunksRef.current = [];
    mouseEventsRef.current = [];
    durationRef.current = 0;

    const mime = pickMime();
    const mr = new MediaRecorder(stream, {
      ...(mime ? { mimeType: mime } : {}),
      videoBitsPerSecond: 8_000_000,
    });
    mr.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
    mr.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: mime || 'video/webm' });
      const st = store.getState();
      st.setRecordedBlob(blob);
      st.setMouseEvents(mouseEventsRef.current);
      st.setDuration(durationRef.current);

      // Auto-detect click zoom keyframes
      const clicks = mouseEventsRef.current.filter((ev) => ev.type === 'click');
      const cfg = st.config;
      const gap = cfg.zoomInDuration + cfg.holdDuration + cfg.zoomOutDuration;
      const unique: typeof clicks = [];
      for (const c of clicks) {
        if (!unique.length || c.timestamp - unique[unique.length - 1].timestamp >= gap) unique.push(c);
      }
      st.setZoomKeyframes(
        unique.map((c, i) => ({
          id: `auto-${i}`,
          time: Math.max(0, c.timestamp - cfg.zoomInDuration * 0.25),
          x: c.x,
          y: c.y,
          zoomLevel: cfg.defaultZoomLevel,
          zoomInDuration: cfg.zoomInDuration,
          holdDuration: cfg.holdDuration,
          zoomOutDuration: cfg.zoomOutDuration,
        })),
      );
      st.setPhase('editing');
    };

    document.addEventListener('pointermove', onPointerMove);
    document.addEventListener('pointerdown', onPointerDown);
    startTimeRef.current = performance.now();
    timerRef.current = window.setInterval(() => {
      durationRef.current = performance.now() - startTimeRef.current;
    }, 50);
    mr.start(100);
    recorderRef.current = mr;
    store.getState().setPhase('recording');
  }, [onPointerMove, onPointerDown]);

  const pauseRecording = useCallback(() => {
    if (recorderRef.current?.state === 'recording') {
      recorderRef.current.pause();
      store.getState().setPhase('paused');
    }
  }, []);

  const resumeRecording = useCallback(() => {
    if (recorderRef.current?.state === 'paused') {
      recorderRef.current.resume();
      store.getState().setPhase('recording');
    }
  }, []);

  const stopRecording = useCallback(() => {
    document.removeEventListener('pointermove', onPointerMove);
    document.removeEventListener('pointerdown', onPointerDown);
    clearInterval(timerRef.current);
    durationRef.current = performance.now() - startTimeRef.current;
    if (recorderRef.current && recorderRef.current.state !== 'inactive') recorderRef.current.stop();
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, [onPointerMove, onPointerDown]);

  const cancelCapture = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    store.getState().setPhase('idle');
  }, []);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      document.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerdown', onPointerDown);
      clearInterval(timerRef.current);
    };
  }, [onPointerMove, onPointerDown]);

  return {
    streamRef,
    setPreviewVideo,
    startCapture,
    startRecording,
    pauseRecording,
    resumeRecording,
    stopRecording,
    cancelCapture,
  };
}
