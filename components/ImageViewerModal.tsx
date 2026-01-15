import React, { useEffect, useRef } from 'react';

interface ImageViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
  imageUrl: string;
}

const ImageViewerModal: React.FC<ImageViewerModalProps> = ({
  isOpen,
  onClose,
  imageUrl,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Add event listener to close on escape key for dev/web use
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !imageUrl) return null;

  return (
    <div
      className="fixed inset-0 z-[100] bg-black flex flex-col items-center justify-center animate-fade-in"
      onClick={onClose}
    >
      <div
        ref={containerRef}
        className="relative w-full h-full flex items-center justify-center p-2"
      >
        <img
          src={imageUrl}
          alt="Full screen"
          className="max-w-full max-h-full object-contain"
          onClick={(e) => e.stopPropagation()}
        />

        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-3 bg-black/50 text-white rounded-full hover:bg-white/20 transition-colors backdrop-blur-sm"
        >
          <span className="material-symbols-rounded text-2xl">close</span>
        </button>
      </div>
    </div>
  );
};

export default ImageViewerModal;
