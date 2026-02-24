import React, { useState, useRef, useCallback, useEffect } from 'react';
import { booksApi } from '../api/books';
import './Book3DViewer.css';

interface Book3DViewerProps {
  bookId: number;
  alt: string;
  title: string;
}

const PLACEHOLDER_IMAGE =
  'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMjAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iI2Y1ZjVmNSIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LWZhbWlseT0iQXJpYWwiIGZvbnQtc2l6ZT0iMTQiIGZpbGwtb3BhY2l0eT0iMC41IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBkeT0iLjNlbSI+Tm8gSW1hZ2U8L3RleHQ+PC9zdmc+';

export const Book3DViewer: React.FC<Book3DViewerProps> = ({ bookId, alt, title }) => {
  const [imageSrc, setImageSrc] = useState(booksApi.getBookImageUrl(bookId));
  const [isDragging, setIsDragging] = useState(false);
  const [rotation, setRotation] = useState({ x: 5, y: -30 });
  const [autoRotate, setAutoRotate] = useState(true);
  const lastPos = useRef({ x: 0, y: 0 });
  const sceneRef = useRef<HTMLDivElement>(null);

  const handleImageError = () => {
    setImageSrc(PLACEHOLDER_IMAGE);
  };

  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    e.preventDefault();
    setIsDragging(true);
    setAutoRotate(false);
    lastPos.current = { x: e.clientX, y: e.clientY };
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  }, []);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - lastPos.current.x;
      const dy = e.clientY - lastPos.current.y;
      setRotation((prev) => ({
        x: Math.max(-45, Math.min(45, prev.x - dy * 0.5)),
        y: prev.y + dx * 0.5,
      }));
      lastPos.current = { x: e.clientX, y: e.clientY };
    },
    [isDragging]
  );

  const handlePointerUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  const handleReset = () => {
    setRotation({ x: 5, y: -30 });
    setAutoRotate(true);
  };

  // Prevent context menu on the scene
  useEffect(() => {
    const el = sceneRef.current;
    if (!el) return;
    const prevent = (e: Event) => e.preventDefault();
    el.addEventListener('contextmenu', prevent);
    return () => el.removeEventListener('contextmenu', prevent);
  }, []);

  return (
    <div className="book-3d-container">
      <div
        className="book-3d-scene"
        ref={sceneRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      >
        <div
          className={`book-3d-wrapper ${autoRotate ? 'auto-rotate' : ''}`}
          style={
            !autoRotate
              ? { transform: `rotateY(${rotation.y}deg) rotateX(${rotation.x}deg)` }
              : undefined
          }
        >
          {/* Front cover */}
          <div className="book-face book-face--front">
            <img src={imageSrc} alt={alt} onError={handleImageError} />
          </div>

          {/* Back cover */}
          <div className="book-face book-face--back">
            <div className="book-back-inner">
              <p>{title}</p>
            </div>
          </div>

          {/* Spine */}
          <div className="book-face book-face--spine">
            <span className="spine-title">{title}</span>
          </div>

          {/* Pages edge */}
          <div className="book-face book-face--pages">
            <div className="pages-texture" />
          </div>

          {/* Top */}
          <div className="book-face book-face--top" />

          {/* Bottom */}
          <div className="book-face book-face--bottom" />
        </div>
      </div>

      <div className="book-3d-controls">
        <span className="book-3d-hint">Перетащите для вращения</span>
        {!autoRotate && (
          <button className="book-3d-reset-btn" onClick={handleReset}>
            ↺ Сброс
          </button>
        )}
      </div>
    </div>
  );
};
