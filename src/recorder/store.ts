import { create } from 'zustand';
import type {
  RecorderPhase,
  RecorderConfig,
  ZoomKeyframe,
  TrackedMouseEvent,
} from './types';
import { DEFAULT_RECORDER_CONFIG } from './types';

interface RecorderStore {
  phase: RecorderPhase;
  config: RecorderConfig;
  recordedBlob: Blob | null;
  mouseEvents: TrackedMouseEvent[];
  zoomKeyframes: ZoomKeyframe[];
  duration: number;       // total recording duration in ms
  videoWidth: number;
  videoHeight: number;

  setPhase: (phase: RecorderPhase) => void;
  updateConfig: (updates: Partial<RecorderConfig>) => void;
  setRecordedBlob: (blob: Blob | null) => void;
  setMouseEvents: (events: TrackedMouseEvent[]) => void;
  setZoomKeyframes: (keyframes: ZoomKeyframe[]) => void;
  addZoomKeyframe: (kf: ZoomKeyframe) => void;
  removeZoomKeyframe: (id: string) => void;
  updateZoomKeyframe: (id: string, updates: Partial<ZoomKeyframe>) => void;
  setDuration: (ms: number) => void;
  setVideoDimensions: (w: number, h: number) => void;
  resetRecorder: () => void;
}

export const useRecorderStore = create<RecorderStore>((set) => ({
  phase: 'idle',
  config: DEFAULT_RECORDER_CONFIG,
  recordedBlob: null,
  mouseEvents: [],
  zoomKeyframes: [],
  duration: 0,
  videoWidth: 0,
  videoHeight: 0,

  setPhase: (phase) => set({ phase }),
  updateConfig: (updates) =>
    set((s) => ({ config: { ...s.config, ...updates } })),
  setRecordedBlob: (recordedBlob) => set({ recordedBlob }),
  setMouseEvents: (mouseEvents) => set({ mouseEvents }),
  setZoomKeyframes: (zoomKeyframes) => set({ zoomKeyframes }),
  addZoomKeyframe: (kf) =>
    set((s) => ({
      zoomKeyframes: [...s.zoomKeyframes, kf].sort((a, b) => a.time - b.time),
    })),
  removeZoomKeyframe: (id) =>
    set((s) => ({
      zoomKeyframes: s.zoomKeyframes.filter((k) => k.id !== id),
    })),
  updateZoomKeyframe: (id, updates) =>
    set((s) => ({
      zoomKeyframes: s.zoomKeyframes.map((k) =>
        k.id === id ? { ...k, ...updates } : k,
      ),
    })),
  setDuration: (duration) => set({ duration }),
  setVideoDimensions: (videoWidth, videoHeight) =>
    set({ videoWidth, videoHeight }),
  resetRecorder: () =>
    set({
      phase: 'idle',
      recordedBlob: null,
      mouseEvents: [],
      zoomKeyframes: [],
      duration: 0,
      videoWidth: 0,
      videoHeight: 0,
    }),
}));
