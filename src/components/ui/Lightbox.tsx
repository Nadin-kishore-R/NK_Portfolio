import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MdClose,
  MdZoomIn,
  MdZoomOut,
  MdOpenInNew,
  MdChevronLeft,
  MdChevronRight,
} from 'react-icons/md';

export interface LightboxImageItem {
  url: string;
  alt?: string;
}

interface LightboxProps {
  isOpen: boolean;
  onClose: () => void;
  /** Single image URL (backwards compatible) */
  imageUrl?: string;
  alt?: string;
  /** Optional multi-image gallery items */
  images?: LightboxImageItem[];
  initialIndex?: number;
}

export function Lightbox({
  isOpen,
  onClose,
  imageUrl,
  alt = 'Image',
  images,
  initialIndex = 0,
}: LightboxProps) {
  const gallery: LightboxImageItem[] = React.useMemo(() => {
    if (images && images.length > 0) return images;
    if (imageUrl) return [{ url: imageUrl, alt }];
    return [];
  }, [images, imageUrl, alt]);

  const [index, setIndex] = React.useState(initialIndex);
  const [zoom, setZoom] = React.useState(1);

  React.useEffect(() => {
    if (isOpen) {
      setIndex(Math.min(Math.max(0, initialIndex), Math.max(0, gallery.length - 1)));
      setZoom(1);
    }
  }, [isOpen, initialIndex, gallery.length]);

  const hasMultiple = gallery.length > 1;
  const activeItem = gallery[index];

  const goPrev = React.useCallback(() => {
    setZoom(1);
    setIndex((prev) => (prev - 1 + gallery.length) % gallery.length);
  }, [gallery.length]);

  const goNext = React.useCallback(() => {
    setZoom(1);
    setIndex((prev) => (prev + 1) % gallery.length);
  }, [gallery.length]);

  React.useEffect(() => {
    if (!isOpen) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (hasMultiple && e.key === 'ArrowLeft') goPrev();
      else if (hasMultiple && e.key === 'ArrowRight') goNext();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isOpen, hasMultiple, goPrev, goNext, onClose]);

  return (
    <AnimatePresence>
      {isOpen && activeItem && (
        <>
          <motion.div
            key="lb-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] bg-black/85 backdrop-blur-sm"
            onClick={onClose}
          />
          <div
            className="fixed inset-0 z-[70] flex items-center justify-center p-4"
            onClick={onClose}
          >
            <motion.div
              key="lb-content"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ type: 'spring', damping: 24, stiffness: 280 }}
              className="relative max-w-5xl w-full max-h-[92vh] flex flex-col items-center"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Controls bar */}
              <div className="flex items-center gap-2 mb-3 flex-wrap justify-center">
                {hasMultiple && (
                  <span className="px-3 py-1.5 rounded-lg bg-slate-900/80 border border-white/15 text-xs font-semibold text-white">
                    {index + 1} / {gallery.length}
                  </span>
                )}
                <button
                  onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))}
                  className="p-2 bg-slate-900/80 border border-white/15 rounded-lg text-white hover:bg-white/20 transition-colors cursor-pointer"
                  aria-label="Zoom out"
                >
                  <MdZoomOut size={20} />
                </button>
                <button
                  onClick={() => setZoom((z) => Math.min(3, z + 0.25))}
                  className="p-2 bg-slate-900/80 border border-white/15 rounded-lg text-white hover:bg-white/20 transition-colors cursor-pointer"
                  aria-label="Zoom in"
                >
                  <MdZoomIn size={20} />
                </button>
                <a
                  href={activeItem.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 bg-slate-900/80 border border-white/15 rounded-lg text-white hover:bg-white/20 transition-colors"
                  aria-label="Open in new tab"
                >
                  <MdOpenInNew size={20} />
                </a>
                <button
                  onClick={onClose}
                  className="p-2 bg-slate-900/80 border border-white/15 rounded-lg text-white hover:bg-white/20 transition-colors cursor-pointer"
                  aria-label="Close"
                >
                  <MdClose size={20} />
                </button>
              </div>

              {/* Image stage with prev/next buttons */}
              <div className="relative w-full flex items-center justify-center">
                {hasMultiple && (
                  <button
                    onClick={goPrev}
                    className="absolute left-2 z-10 p-2.5 rounded-full bg-slate-900/80 border border-white/20 text-white hover:bg-slate-800 transition-colors cursor-pointer"
                    aria-label="Previous image"
                  >
                    <MdChevronLeft size={26} />
                  </button>
                )}

                <div className="overflow-auto rounded-xl max-h-[72vh] w-full flex items-center justify-center bg-black/30">
                  <img
                    src={activeItem.url}
                    alt={activeItem.alt ?? alt}
                    style={{
                      transform: `scale(${zoom})`,
                      transition: 'transform 0.2s ease',
                    }}
                    className="max-w-full max-h-[70vh] object-contain rounded-xl"
                  />
                </div>

                {hasMultiple && (
                  <button
                    onClick={goNext}
                    className="absolute right-2 z-10 p-2.5 rounded-full bg-slate-900/80 border border-white/20 text-white hover:bg-slate-800 transition-colors cursor-pointer"
                    aria-label="Next image"
                  >
                    <MdChevronRight size={26} />
                  </button>
                )}
              </div>

              {/* Caption */}
              {activeItem.alt && (
                <p className="text-xs text-slate-200/90 mt-2 text-center truncate max-w-full px-4">
                  {activeItem.alt}
                </p>
              )}

              {/* Thumbnail strip for multiple images */}
              {hasMultiple && (
                <div className="flex items-center gap-2 mt-3 overflow-x-auto max-w-full pb-1 px-2">
                  {gallery.map((item, i) => (
                    <button
                      key={`${item.url.slice(0, 24)}-${i}`}
                      onClick={() => {
                        setIndex(i);
                        setZoom(1);
                      }}
                      className={`w-14 h-10 rounded-lg overflow-hidden border-2 flex-shrink-0 transition-all cursor-pointer ${i === index
                          ? 'border-sky-400 scale-105 opacity-100'
                          : 'border-white/20 opacity-60 hover:opacity-100'
                        }`}
                      aria-label={`View image ${i + 1}`}
                    >
                      <img
                        src={item.url}
                        alt={item.alt ?? `Thumbnail ${i + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}
