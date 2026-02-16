export interface TrackedMouseEvent {
  x: number;         // normalized 0-1 (screen coords)
  y: number;         // normalized 0-1
  timestamp: number; // ms since recording start
  type: 'move' | 'click';
}

export interface ZoomKeyframe {
  id: string;
  time: number;            // ms from video start
  x: number;               // 0-1 normalized position
  y: number;               // 0-1 normalized position
  zoomLevel: number;       // 1.0 - 4.0
  zoomInDuration: number;  // ms
  holdDuration: number;    // ms
  zoomOutDuration: number; // ms
}

export interface RecorderConfig {
  defaultZoomLevel: number;
  zoomInDuration: number;
  holdDuration: number;
  zoomOutDuration: number;
  cursorHighlight: boolean;
  cursorSize: number;
  cursorColor: string;
}

export type RecorderPhase =
  | 'idle'
  | 'preview'
  | 'countdown'
  | 'recording'
  | 'paused'
  | 'editing'
  | 'exporting';

export const DEFAULT_RECORDER_CONFIG: RecorderConfig = {
  defaultZoomLevel: 2,
  zoomInDuration: 300,
  holdDuration: 800,
  zoomOutDuration: 400,
  cursorHighlight: true,
  cursorSize: 30,
  cursorColor: '#ffd700',
};
