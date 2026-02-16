import { useState } from 'react';
import { useAppStore } from './store';
import Sidebar from './components/Sidebar';
import Preview from './components/Preview';
import ImageUpload from './components/ImageUpload';
import ScreenRecorder from './recorder/ScreenRecorder';
import { motion } from 'framer-motion';
import { Camera, Video } from 'lucide-react';
import './index.css';

type AppMode = 'screenshot' | 'recorder';

function App() {
  const image = useAppStore((s) => s.image);
  const [mode, setMode] = useState<AppMode>('screenshot');

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-dark-900">
      {/* Sidebar – screenshot mode only */}
      {mode === 'screenshot' && <Sidebar />}

      <div className="flex-1 flex flex-col overflow-hidden">
        {/* ─── Top navigation bar ─── */}
        <div className="flex items-center gap-1 px-4 py-2 border-b border-dark-700 bg-dark-800 shrink-0">
          <button
            onClick={() => setMode('screenshot')}
            className={`px-4 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 ${
              mode === 'screenshot'
                ? 'bg-dark-600 text-dark-50 shadow-sm'
                : 'text-dark-400 hover:text-dark-200 hover:bg-dark-700'
            }`}
          >
            <Camera className="w-3.5 h-3.5" />
            Screenshot
          </button>
          <button
            onClick={() => setMode('recorder')}
            className={`px-4 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 ${
              mode === 'recorder'
                ? 'bg-dark-600 text-dark-50 shadow-sm'
                : 'text-dark-400 hover:text-dark-200 hover:bg-dark-700'
            }`}
          >
            <Video className="w-3.5 h-3.5" />
            Screen Recorder
          </button>
        </div>

        {/* ─── Main content ─── */}
        <main className="flex-1 flex items-center justify-center overflow-hidden bg-dark-900 relative">
          {mode === 'screenshot' ? (
            <>
              {/* Subtle grid pattern */}
              <div
                className="absolute inset-0 opacity-[0.03]"
                style={{
                  backgroundImage:
                    'radial-gradient(circle, #fff 1px, transparent 1px)',
                  backgroundSize: '24px 24px',
                }}
              />
              {image ? (
                <Preview />
              ) : (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5 }}
                  className="relative z-10"
                >
                  <ImageUpload />
                </motion.div>
              )}
            </>
          ) : (
            <ScreenRecorder />
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
