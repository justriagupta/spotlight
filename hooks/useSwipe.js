'use client';
import { useRef, useState, useCallback } from 'react';

const THRESHOLD = 100;

export function useSwipe({ onSwipeLeft, onSwipeRight, onSwipeCommit, externalFly = null }) {
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [flying, setFlying] = useState(null);
  const startPos = useRef({ x: 0, y: 0 });

  const effectiveFly = externalFly || flying;

  const onPointerDown = useCallback((e) => {
    if (flying || externalFly) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    startPos.current = { x: e.clientX, y: e.clientY };
    setDragging(true);
  }, [flying, externalFly]);

  const onPointerMove = useCallback((e) => {
    if (!dragging) return;
    setOffset({ x: e.clientX - startPos.current.x, y: e.clientY - startPos.current.y });
  }, [dragging]);

  const onPointerUp = useCallback((e) => {
    if (!dragging) return;
    setDragging(false);
    const dx = e.clientX - startPos.current.x;

    if (dx > THRESHOLD) {
      setFlying('right');
      onSwipeCommit?.('right');
      setTimeout(() => { setFlying(null); setOffset({ x: 0, y: 0 }); onSwipeRight(); }, 300);
    } else if (dx < -THRESHOLD) {
      setFlying('left');
      onSwipeCommit?.('left');
      setTimeout(() => { setFlying(null); setOffset({ x: 0, y: 0 }); onSwipeLeft(); }, 300);
    } else {
      setOffset({ x: 0, y: 0 });
    }
  }, [dragging, onSwipeLeft, onSwipeRight, onSwipeCommit]);

  const flyX = effectiveFly === 'right' ? 600 : effectiveFly === 'left' ? -600 : offset.x;
  const flyRotation = effectiveFly === 'right' ? 30 : effectiveFly === 'left' ? -30 : offset.x / 15;

  const style = {
    transform: `translateX(${flyX}px) translateY(${offset.y * 0.3}px) rotate(${flyRotation}deg)`,
    transition: dragging ? 'none' : 'transform 0.3s ease, opacity 0.3s ease',
    cursor: dragging ? 'grabbing' : 'grab',
    opacity: effectiveFly ? 0 : Math.max(0, 1 - Math.abs(offset.x) / 400),
  };

  const likeOpacity = effectiveFly === 'right' ? 1 : Math.min(1, offset.x / THRESHOLD);
  const nopeOpacity = effectiveFly === 'left' ? 1 : Math.min(1, -offset.x / THRESHOLD);

  return { style, likeOpacity, nopeOpacity, handlers: { onPointerDown, onPointerMove, onPointerUp } };
}
