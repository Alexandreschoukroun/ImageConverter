import { useCallback, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Upload, ImageIcon, Clipboard } from 'lucide-react';
import { useAppStore } from '../store';

export default function ImageUpload() {
  const { image, setImage } = useAppStore();

  const handleFile = useCallback(
    (file: File) => {
      if (!file.type.startsWith('image/')) return;
      const reader = new FileReader();
      reader.onload = (e) => {
        setImage(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    },
    [setImage],
  );

  /* ── Ctrl+V paste from clipboard ── */
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          e.preventDefault();
          const file = item.getAsFile();
          if (file) handleFile(file);
          return;
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [handleFile]);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const file = e.dataTransfer.files[0];
      if (file) handleFile(file);
    },
    [handleFile],
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
  }, []);

  const handleClick = useCallback(() => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) handleFile(file);
    };
    input.click();
  }, [handleFile]);

  if (image) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="flex flex-col gap-2"
      >
        <button
          onClick={handleClick}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-dark-600 hover:bg-dark-500 border border-dark-400/50 text-dark-200 text-sm transition-colors cursor-pointer w-full"
        >
          <ImageIcon size={16} />
          Change image
        </button>
        <p className="text-[10px] text-dark-400 text-center">or press Ctrl+V to paste</p>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3 }}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onClick={handleClick}
      className="flex flex-col items-center justify-center w-full max-w-lg mx-auto p-12 border-2 border-dashed border-dark-400 rounded-2xl cursor-pointer hover:border-accent-500 hover:bg-dark-700/50 transition-all duration-300 group"
    >
      <motion.div
        whileHover={{ scale: 1.1 }}
        className="flex items-center justify-center w-16 h-16 rounded-2xl bg-dark-600 group-hover:bg-accent-500/20 transition-colors mb-4"
      >
        <Upload className="w-8 h-8 text-dark-300 group-hover:text-accent-400 transition-colors" />
      </motion.div>
      <p className="text-lg font-medium text-dark-200 mb-1">
        Drop your screenshot here
      </p>
      <p className="text-sm text-dark-300">or click to browse files</p>
      <div className="flex items-center gap-1.5 mt-3 text-xs text-dark-400">
        <Clipboard size={12} />
        <span>Ctrl+V to paste from clipboard</span>
      </div>
      <p className="text-xs text-dark-400 mt-1">PNG, JPG, WEBP supported</p>
    </motion.div>
  );
}
