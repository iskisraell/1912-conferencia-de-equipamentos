
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { X, ZoomIn, ZoomOut, RotateCcw, Move, MousePointer2 } from 'lucide-react';

interface ImageModalProps {
  imageUrl: string;
  onClose: () => void;
}

const ImageModal: React.FC<ImageModalProps> = ({ imageUrl, onClose }) => {
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [lastTouch, setLastTouch] = useState<{ x: number, y: number } | null>(null);
  const [lastDist, setLastDist] = useState<number | null>(null);
  
  const imgRef = useRef<HTMLImageElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Constants for zoom limits
  const MIN_SCALE = 1;
  const MAX_SCALE = 8;
  const ZOOM_SENSITIVITY = 0.001;
  const ANIMATION_DURATION = 200;

  const handleReset = useCallback(() => {
    setScale(1);
    setPosition({ x: 0, y: 0 });
  }, []);

  const handleClose = useCallback(() => {
    setIsClosing(true);
    document.body.style.overflow = 'unset';
    setTimeout(onClose, ANIMATION_DURATION);
  }, [onClose]);

  useEffect(() => {
    // Trigger entrance animation
    const timer = requestAnimationFrame(() => setIsMounted(true));
    
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', handleEsc);
    document.body.style.overflow = 'hidden';
    
    return () => {
      window.removeEventListener('keydown', handleEsc);
      document.body.style.overflow = 'unset';
      cancelAnimationFrame(timer);
    };
  }, [handleClose]);

  // Localized Zoom Logic
  const performZoom = (delta: number, clientX: number, clientY: number) => {
    if (!containerRef.current) return;

    const rect = containerRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    const mx = clientX - centerX;
    const my = clientY - centerY;

    const newScale = Math.min(Math.max(scale * (1 - delta), MIN_SCALE), MAX_SCALE);
    
    if (newScale === scale) return;

    const ratio = 1 - newScale / scale;
    const newX = position.x + (mx - position.x) * ratio;
    const newY = position.y + (my - position.y) * ratio;

    setScale(newScale);
    setPosition({ 
      x: newScale === 1 ? 0 : newX, 
      y: newScale === 1 ? 0 : newY 
    });
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    performZoom(e.deltaY * ZOOM_SENSITIVITY, e.clientX, e.clientY);
  };

  const onMouseDown = (e: React.MouseEvent) => {
    if (scale <= 1) return;
    setIsDragging(true);
  };

  const onMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setPosition(prev => ({
      x: prev.x + e.movementX,
      y: prev.y + e.movementY,
    }));
  };

  const onMouseUp = () => setIsDragging(false);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      setLastTouch({ x: e.touches[0].clientX, y: e.touches[0].clientY });
    } else if (e.touches.length === 2) {
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      setLastDist(dist);
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 1 && scale > 1) {
      const touch = e.touches[0];
      if (lastTouch) {
        setPosition(prev => ({
          x: prev.x + (touch.clientX - lastTouch.x),
          y: prev.y + (touch.clientY - lastTouch.y),
        }));
      }
      setLastTouch({ x: touch.clientX, y: touch.clientY });
    } else if (e.touches.length === 2) {
      const touch1 = e.touches[0];
      const touch2 = e.touches[1];
      const dist = Math.hypot(touch1.clientX - touch2.clientX, touch1.clientY - touch2.clientY);
      
      if (lastDist) {
        const midX = (touch1.clientX + touch2.clientX) / 2;
        const midY = (touch1.clientY + touch2.clientY) / 2;
        const delta = (lastDist - dist) * 0.01;
        performZoom(delta, midX, midY);
      }
      setLastDist(dist);
    }
  };

  const handleTouchEnd = () => {
    setLastTouch(null);
    setLastDist(null);
  };

  const toggleZoom = (e: React.MouseEvent) => {
    if (scale > 1) {
      handleReset();
    } else {
      performZoom(-1, e.clientX, e.clientY);
    }
  };

  return (
    <div 
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black/95 overflow-hidden backdrop-blur-3xl transition-all duration-200 ease-in-out
        ${isMounted && !isClosing ? 'opacity-100 scale-100' : 'opacity-0 scale-95'}
        ${isClosing ? 'pointer-events-none' : ''}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      {/* Dynamic Background */}
      <div className="absolute inset-0 opacity-20 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-eletro-orange/30 blur-[120px] rounded-full animate-pulse"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-purple-600/20 blur-[120px] rounded-full delay-1000 animate-pulse"></div>
      </div>

      {/* Header Controls */}
      <div className={`absolute top-6 left-0 right-0 flex items-center justify-between px-6 sm:px-12 z-[110] transition-all duration-200 delay-100
        ${isMounted && !isClosing ? 'translate-y-0 opacity-100' : '-translate-y-4 opacity-0'}`}>
        <div className="flex items-center gap-3 bg-black/40 backdrop-blur-2xl p-2 rounded-full border border-white/20 shadow-[0_32px_64px_-16px_rgba(0,0,0,0.4)]">
          <button 
            onClick={() => performZoom(-0.5, window.innerWidth / 2, window.innerHeight / 2)} 
            className="p-3 hover:bg-white/10 rounded-full transition-all active:scale-90 text-white group"
            title="Aumentar Zoom"
          >
            <ZoomIn className="w-5 h-5 group-hover:scale-110 transition-transform" strokeWidth={2.5} />
          </button>
          <button 
            onClick={() => performZoom(0.5, window.innerWidth / 2, window.innerHeight / 2)} 
            className="p-3 hover:bg-white/10 rounded-full transition-all active:scale-90 text-white group"
            title="Diminuir Zoom"
          >
            <ZoomOut className="w-5 h-5 group-hover:scale-90 transition-transform" strokeWidth={2.5} />
          </button>
          
          <div className="w-px h-6 bg-white/20 mx-1"></div>
          
          <button 
            onClick={handleReset} 
            className="p-3 hover:bg-white/10 rounded-full transition-all active:scale-90 text-white flex items-center gap-2 group"
            title="Resetar"
          >
            <RotateCcw className="w-5 h-5 group-hover:rotate-[-45deg] transition-transform" strokeWidth={2.5} />
          </button>

          <div className="w-px h-6 bg-white/20 mx-1"></div>

          <div className="px-4 py-2 bg-white/10 rounded-full min-w-[70px] flex items-center justify-center border border-white/10">
            <span className="text-white text-[11px] font-black tracking-widest uppercase">
              {Math.round(scale * 100)}%
            </span>
          </div>
        </div>

        <button 
          onClick={handleClose}
          className="group p-4 bg-eletro-orange hover:bg-orange-600 text-black rounded-full shadow-[0_24px_48px_-12px_rgba(255,79,0,0.4)] transition-all active:scale-90 flex items-center justify-center"
        >
          <X className="w-6 h-6 group-hover:rotate-90 transition-transform duration-500" strokeWidth={3} />
        </button>
      </div>

      {/* Interaction Hints */}
      <div className={`absolute bottom-10 left-1/2 -translate-x-1/2 flex flex-col items-center gap-4 z-[110] transition-all duration-200 delay-150
        ${isMounted && !isClosing ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'}`}>
         <div className="flex items-center gap-3">
          <div className="bg-black/60 backdrop-blur-xl px-6 py-3 rounded-full text-white font-black text-[10px] uppercase tracking-[0.2em] flex items-center gap-3 border border-white/10 shadow-[0_32px_64px_-16px_rgba(0,0,0,0.5)]">
            <MousePointer2 className="w-3.5 h-3.5" strokeWidth={2.5} /> 
            <span className="hidden sm:inline">Scroll ou Pinch para Zoom</span>
            <span className="sm:hidden">Pinch para Zoom</span>
          </div>
          
          {scale > 1 && (
            <div className="bg-eletro-orange backdrop-blur-xl px-6 py-3 rounded-full text-black font-black text-[10px] uppercase tracking-[0.2em] flex items-center gap-3 border border-white/20 shadow-[0_20px_40px_-10px_rgba(255,79,0,0.25)] animate-in slide-in-from-bottom-2">
              <Move className="w-3.5 h-3.5" strokeWidth={2.5} /> Arraste para navegar
            </div>
          )}
         </div>
      </div>

      {/* Image Area */}
      <div 
        ref={containerRef}
        className="relative w-full h-full flex items-center justify-center overflow-hidden cursor-default touch-none"
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={onMouseUp}
        onMouseLeave={onMouseUp}
        onWheel={handleWheel}
        onDoubleClick={toggleZoom}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onClick={(e) => {
          if (e.target === e.currentTarget) handleClose();
        }}
      >
        <div 
          className={`relative select-none will-change-transform transform-gpu transition-all duration-200
            ${imageLoaded ? 'opacity-100 scale-100 blur-0' : 'opacity-0 scale-90 blur-xl'}`}
          style={{
            transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`,
            transition: isDragging ? 'none' : undefined,
          }}
        >
          <img
            ref={imgRef}
            src={imageUrl}
            alt="Hardware Detail"
            draggable={false}
            onLoad={() => setImageLoaded(true)}
            className={`max-w-[90vw] max-h-[80vh] object-contain select-none shadow-[0_64px_128px_-32px_rgba(0,0,0,0.9)] rounded-2xl
              ${scale > 1 ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-zoom-in'}`}
          />
          <div className="absolute inset-0 rounded-2xl bg-gradient-to-tr from-white/5 to-transparent pointer-events-none border border-white/10"></div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className={`absolute bottom-0 left-0 h-1.5 bg-eletro-orange transition-all duration-200 delay-200 pointer-events-none shadow-[0_-8px_20px_rgba(255,116,255,0.4)]
        ${isMounted && !isClosing ? 'opacity-100' : 'opacity-0'}`}
           style={{ width: `${((scale - MIN_SCALE) / (MAX_SCALE - MIN_SCALE)) * 100}%` }}></div>
    </div>
  );
};

export default ImageModal;

