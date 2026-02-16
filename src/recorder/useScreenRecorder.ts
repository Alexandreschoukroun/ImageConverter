import { useRef, useCallback, useEffect } from 'react';
import { useRecorderStore } from './store';
import type { TrackedMouseEvent } from './types';

/**
 * Core hook that manages screen capture, recording, and mouse tracking.
 * Uses getDisplayMedia + MediaRecorder + pointer event listeners.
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

  /* ─── Mouse tracking handlers ─── */
  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!startTimeRef.current) return;
    mouseEventsRef.current.push({
      x: e.screenX / screen.width,
      y: e.screenY / screen.height,
      timestamp: performance.now() - startTimeRef.current,
      type: 'move',
    });
  }, []);

  const handleMouseClick = useCallback((e: MouseEvent) => {
    if (!startTimeRef.current) return;
    mouseEventsRef.current.push({
      x: e.screenX / screen.width,
      y: e.screenY / screen.height,
      timestamp: performance.now() - startTimeRef.current,
      type: 'click',
    });
  }, []);

  /* ─── Start screen capture ─── */
  const startCapture = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: 30 },
        audio: true,
      });
      streamRef.current = stream;

      const videoTrack = stream.getVideoTracks()[0];
      const settings = videoTrack.getSettings();
      store.getState().setVideoDimensions(
        settings.width || 1920,
        settings.height || 1080,
      );

      // Handle user clicking browser "Stop sharing"
      videoTrack.addEventListener('ended', () => {
        const phase = store.getState().phase;
        if (phase === 'recording' || phase === 'paused') {
          stopRecording();
        } else {
          cancelCapture();
        }
      });

      store.getState().setPhase('preview');
      return stream;
    } catch {
      console.warn('Screen capture cancelled or denied');
      return null;
    }
  }, []);

  /* ─── Choose best supported mime type ─── */
  const pickMimeType = () => {
    const candidates = [
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/webm',
    ];
    for (const mime of candidates) {
      if (MediaRecorder.isTypeSupported(mime)) return mime;
    }
    return '';
  };

  /* ─── Start recording ─── */
  const startRecording = useCallback(() => {
    const stream = streamRef.current;
    if (!stream) return;

    chunksRef.current = [];
    mouseEventsRef.current = [];
    durationRef.current = 0;

    const mimeType = pickMimeType();
    const mediaRecorder = new MediaRecorder(stream, {
      ...(mimeType ? { mimeType } : {}),
      videoBitsPerSecond: 5_000_000,
    });

    mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data);
    };

    mediaRecorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: mimeType || 'video/webm' });
      const state = store.getState();
      state.setRecordedBlob(blob);
      state.setMouseEvents(mouseEventsRef.current);
      state.setDuration(durationRef.current);

      // Auto-generate zoom keyframes from detected clicks
      const clicks = mouseEventsRef.current.filter((e) => e.type === 'click');
      const config = state.config;
      const keyframes = clicks.map((click, i) => ({
        id: `auto-${i}`,
        time: click.timestamp,
        x: click.x,
        y: click.y,
        zoomLevel: config.defaultZoomLevel,
        zoomInDuration: config.zoomInDuration,
        holdDuration: config.holdDuration,
        zoomOutDuration: config.zoomOutDuration,
      }));
      state.setZoomKeyframes(keyframes);
      state.setPhase('editing');
    };

    // Track mouse
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('click', handleMouseClick);

    // Timer
    startTimeRef.current = performance.now();
    timerRef.current = window.setInterval(() => {
      durationRef.current = performance.now() - startTimeRef.current;
    }, 100);

    mediaRecorder.start(100);
    recorderRef.current = mediaRecorder;
    store.getState().setPhase('recording');
  }, [handleMouseMove, handleMouseClick]);

  /* ─── Pause ─── */
  const pauseRecording = useCallback(() => {
    if (recorderRef.current?.state === 'recording') {
      recorderRef.current.pause();
      store.getState().setPhase('paused');
    }
  }, []);

  /* ─── Resume ─── */
  const resumeRecording = useCallback(() => {
    if (recorderRef.current?.state === 'paused') {
      recorderRef.current.resume();
      store.getState().setPhase('recording');
    }
  }, []);

  /* ─── Stop recording ─── */
  const stopRecording = useCallback(() => {
    window.removeEventListener('mousemove', handleMouseMove);
    window.removeEventListener('click', handleMouseClick);
    clearInterval(timerRef.current);
    durationRef.current = performance.now() - startTimeRef.current;

    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }

    // Stop all tracks
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, [handleMouseMove, handleMouseClick]);

  /* ─── Cancel without recording ─── */
  const cancelCapture = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    store.getState().setPhase('idle');
  }, []);

  /* ─── Cleanup on unmount ─── */
  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('click', handleMouseClick);
      clearInterval(timerRef.current);
    };
  }, [handleMouseMove, handleMouseClick]);

  return {
    streamRef,
    startCapture,
    startRecording,
    pauseRecording,
    resumeRecording,
    stopRecording,
    cancelCapture,
  };
}
