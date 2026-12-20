import React, { useRef, useState, useCallback } from 'react';
import { MdDragIndicator } from 'react-icons/md';
import { useContentStore } from '../../store';

interface DraggableWrapperProps {
  id: string;
  isEditMode: boolean;
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * DraggableWrapper — wraps content in a freely positionable container.
 * In edit mode: shows drag handle, allows free-form repositioning.
 * Positions persist via Zustand → layoutService → localStorage.
 * In view mode: renders as a normal div with the saved transform applied.
 */
export function DraggableWrapper({
  id,
  isEditMode,
  children,
  className = '',
  style,
}: DraggableWrapperProps) {
  const positions = useContentStore((s) => s.positions);
  const setPosition = useContentStore((s) => s.setPosition);

  const pos = positions[id] ?? { x: 0, y: 0 };
  const containerRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);
  const dragStart = useRef({ mouseX: 0, mouseY: 0, posX: 0, posY: 0 });
  const [dragging, setDragging] = useState(false);

  const currentPos = useRef({ x: pos.x, y: pos.y });

  React.useEffect(() => {
    if (!isDragging.current) {
      currentPos.current = { x: pos.x, y: pos.y };
      if (containerRef.current) {
        containerRef.current.style.transform = `translate(${pos.x}px, ${pos.y}px)`;
      }
    }
  }, [pos.x, pos.y]);

  const onPointerDown = useCallback(
    (e: React.PointerEvent) => {
      if (!isEditMode) return;
      isDragging.current = true;
      setDragging(true);
      dragStart.current = {
        mouseX: e.clientX,
        mouseY: e.clientY,
        posX: currentPos.current.x,
        posY: currentPos.current.y,
      };
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    },
    [isEditMode]
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!isDragging.current || !isEditMode) return;
      const dx = e.clientX - dragStart.current.mouseX;
      const dy = e.clientY - dragStart.current.mouseY;
      const newX = dragStart.current.posX + dx;
      const newY = dragStart.current.posY + dy;
      currentPos.current = { x: newX, y: newY };
      if (containerRef.current) {
        containerRef.current.style.transform = `translate(${newX}px, ${newY}px)`;
      }
    },
    [isEditMode]
  );

  const onPointerUp = useCallback(() => {
    if (isDragging.current) {
      isDragging.current = false;
      setDragging(false);
      setPosition(id, currentPos.current);
    }
  }, [id, setPosition]);

  return (
    <div
      ref={containerRef}
      className={['relative', className].join(' ')}
      style={{
        transform: (pos.x !== 0 || pos.y !== 0) ? `translate(${pos.x}px, ${pos.y}px)` : undefined,
        transition: dragging ? 'none' : ((pos.x !== 0 || pos.y !== 0) ? 'transform 0.1s ease' : undefined),
        ...style,
      }}
    >
      {isEditMode && (
        <div
          className="absolute -top-8 left-0 z-10 flex items-center gap-1 glass border border-ocean-300/40 rounded-lg px-2 py-1 cursor-grab active:cursor-grabbing"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
        >
          <MdDragIndicator size={14} className="text-ocean-600" />
          <span className="text-xs text-ocean-700 font-medium select-none">drag</span>
        </div>
      )}
      <div
        className={isEditMode ? 'rounded-xl transition-all duration-200' : ''}
        style={isEditMode ? {
          outline: dragging
            ? '2px solid rgba(14,165,233,0.8)'
            : '2px dashed rgba(14,165,233,0.4)',
        } : undefined}
      >
        {children}
      </div>
    </div>
  );
}
