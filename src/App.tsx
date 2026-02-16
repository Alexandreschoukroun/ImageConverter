import { useAppStore } from './store';
import Sidebar from './components/Sidebar';
import Preview from './components/Preview';
import ImageUpload from './components/ImageUpload';
import { motion } from 'framer-motion';
import './index.css';

function App() {
  const image = useAppStore((s) => s.image);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-dark-900">
      <Sidebar />
      <main className="flex-1 flex items-center justify-center overflow-auto bg-dark-900 relative">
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
      </main>
    </div>
  );
}

export default App;
