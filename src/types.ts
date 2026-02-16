export type WindowStyle = 'macos' | 'windows' | 'browser' | 'none';

export type ExportFormat = 'png' | 'jpeg';

export type BackgroundPattern = 'none' | 'dots' | 'grid' | 'lines' | 'cross' | 'diagonal';

export type ImageAlignment = 'center' | 'top' | 'bottom';

export type ExportScale = 1 | 2 | 3;

export interface SizePreset {
  name: string;
  width: number;
  height: number;
  label: string;
}

export interface TextConfig {
  title: string;
  subtitle: string;
  fontFamily: string;
  titleSize: number;
  subtitleSize: number;
  color: string;
  position: 'above' | 'below';
  visible: boolean;
}

export interface WatermarkConfig {
  text: string;
  visible: boolean;
  opacity: number;
  fontSize: number;
  position: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left' | 'center';
  color: string;
}

export interface CanvasConfig {
  backgroundType: 'solid' | 'gradient';
  backgroundColor: string;
  gradientFrom: string;
  gradientTo: string;
  gradientAngle: number;
  padding: number;
  pattern: BackgroundPattern;
  patternOpacity: number;
  patternSize: number;
  sizePreset: string | null;
}

export interface WindowConfig {
  style: WindowStyle;
  borderRadius: number;
  shadowIntensity: number;
  perspective: boolean;
  perspectiveAngle: number;
  imageScale: number;
  alignment: ImageAlignment;
  insetShadow: boolean;
  browserUrl: string;
  windowTitle: string;
  imageOffsetX: number;
  imageOffsetY: number;
  frameOffsetX: number;
  frameOffsetY: number;
}

export interface AppState {
  image: string | null;
  canvas: CanvasConfig;
  window: WindowConfig;
  text: TextConfig;
  watermark: WatermarkConfig;
  exportScale: ExportScale;
}

export const SIZE_PRESETS: SizePreset[] = [
  { name: 'auto', width: 0, height: 0, label: 'Auto' },
  { name: 'twitter', width: 1600, height: 900, label: 'Twitter / X' },
  { name: 'linkedin', width: 1200, height: 627, label: 'LinkedIn' },
  { name: 'instagram', width: 1080, height: 1080, label: 'Instagram' },
  { name: 'producthunt', width: 1270, height: 760, label: 'Product Hunt' },
  { name: 'og', width: 1200, height: 630, label: 'OG Image' },
  { name: 'dribbble', width: 1600, height: 1200, label: 'Dribbble' },
  { name: 'youtube', width: 1280, height: 720, label: 'YouTube' },
];

export const GRADIENT_PRESETS = [
  { name: 'Purple Dream', from: '#6c5ce7', to: '#a29bfe' },
  { name: 'Sunset', from: '#fd79a8', to: '#fdcb6e' },
  { name: 'Ocean', from: '#0984e3', to: '#00cec9' },
  { name: 'Forest', from: '#00b894', to: '#55efc4' },
  { name: 'Fire', from: '#e17055', to: '#fdcb6e' },
  { name: 'Night', from: '#2d3436', to: '#636e72' },
  { name: 'Berry', from: '#e84393', to: '#6c5ce7' },
  { name: 'Sky', from: '#74b9ff', to: '#a29bfe' },
  { name: 'Mint', from: '#00cec9', to: '#81ecec' },
  { name: 'Coral', from: '#ff7675', to: '#fab1a0' },
  { name: 'Indigo', from: '#6c5ce7', to: '#0984e3' },
  { name: 'Aurora', from: '#00b894', to: '#6c5ce7' },
];

export const SOLID_PRESETS = [
  '#6c5ce7', '#0984e3', '#00b894', '#fdcb6e',
  '#e17055', '#e84393', '#2d3436', '#636e72',
  '#dfe6e9', '#ffeaa7', '#fab1a0', '#74b9ff',
];

export const FONT_OPTIONS = [
  'Inter',
  'Roboto',
  'Open Sans',
  'Montserrat',
  'Poppins',
  'Raleway',
  'Playfair Display',
  'Lato',
  'Oswald',
  'Source Sans 3',
];

export const DEFAULT_STATE: AppState = {
  image: null,
  canvas: {
    backgroundType: 'gradient',
    backgroundColor: '#6c5ce7',
    gradientFrom: '#6c5ce7',
    gradientTo: '#a29bfe',
    gradientAngle: 135,
    padding: 64,
    pattern: 'none',
    patternOpacity: 15,
    patternSize: 24,
    sizePreset: null,
  },
  window: {
    style: 'macos',
    borderRadius: 12,
    shadowIntensity: 50,
    perspective: false,
    perspectiveAngle: 5,
    imageScale: 100,
    alignment: 'center',
    insetShadow: false,
    browserUrl: 'https://yourapp.com',
    windowTitle: 'Screenshot',
    imageOffsetX: 0,
    imageOffsetY: 0,
    frameOffsetX: 0,
    frameOffsetY: 0,
  },
  text: {
    title: '',
    subtitle: '',
    fontFamily: 'Inter',
    titleSize: 32,
    subtitleSize: 18,
    color: '#ffffff',
    position: 'above',
    visible: false,
  },
  watermark: {
    text: '',
    visible: false,
    opacity: 30,
    fontSize: 14,
    position: 'bottom-right',
    color: '#ffffff',
  },
  exportScale: 2,
};
