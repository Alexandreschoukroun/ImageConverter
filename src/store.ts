import { create } from 'zustand';
import type { AppState, CanvasConfig, WindowConfig, TextConfig, WatermarkConfig, ExportScale } from './types';
import { DEFAULT_STATE } from './types';

interface AppStore extends AppState {
  setImage: (image: string | null) => void;
  updateCanvas: (updates: Partial<CanvasConfig>) => void;
  updateWindow: (updates: Partial<WindowConfig>) => void;
  updateText: (updates: Partial<TextConfig>) => void;
  updateWatermark: (updates: Partial<WatermarkConfig>) => void;
  setExportScale: (scale: ExportScale) => void;
  reset: () => void;
}

export const useAppStore = create<AppStore>((set) => ({
  ...DEFAULT_STATE,
  setImage: (image) => set({ image }),
  updateCanvas: (updates) =>
    set((state) => ({ canvas: { ...state.canvas, ...updates } })),
  updateWindow: (updates) =>
    set((state) => ({ window: { ...state.window, ...updates } })),
  updateText: (updates) =>
    set((state) => ({ text: { ...state.text, ...updates } })),
  updateWatermark: (updates) =>
    set((state) => ({ watermark: { ...state.watermark, ...updates } })),
  setExportScale: (exportScale) => set({ exportScale }),
  reset: () => set(DEFAULT_STATE),
}));
