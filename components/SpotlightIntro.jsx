'use client';
import { useEffect, useState } from 'react';

export default function SpotlightIntro({ titleRef, onDone }) {
  const [pos, setPos] = useState(null);
  const [fading, setFading] = useState(false);
  const [visible, setVisible] = useState(true);
  const [transition, setTransition] = useState('none');

  useEffect(() => {
    const w = window.innerWidth;
    const h = window.innerHeight;

    const waypoints = [
      { x: w * 0.12, y: h * 0.82, r: 100 },
      { x: w * 0.85, y: h * 0.10, r: 100 },
      { x: w * 0.72, y: h * 0.85, r: 100 },
      { x: w * 0.15, y: h * 0.20, r: 100 },
    ];

    // Place instantly at first waypoint, no transition
    setPos(waypoints[0]);

    // Enable transitions after first paint
    setTimeout(() => setTransition('left 0.55s cubic-bezier(0.4,0,0.2,1), top 0.55s cubic-bezier(0.4,0,0.2,1), width 0.55s ease, height 0.55s ease'), 50);

    // Wander
    setTimeout(() => setPos(waypoints[1]), 700);
    setTimeout(() => setPos(waypoints[2]), 1350);
    setTimeout(() => setPos(waypoints[3]), 2000);

    // Land on title
    setTimeout(() => {
      const el = titleRef?.current;
      if (el) {
        const rect = el.getBoundingClientRect();
        setPos({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, r: rect.width * 0.85 });
      } else {
        setPos({ x: w * 0.5, y: h * 0.38, r: 160 });
      }
    }, 2650);

    setTimeout(() => setFading(true), 3500);
    setTimeout(() => { setVisible(false); onDone?.(); }, 4200);
  }, []);

  if (!visible || !pos) return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 100,
        pointerEvents: 'none',
        opacity: fading ? 0 : 1,
        transition: 'opacity 0.7s ease',
      }}
    >
      <div
        style={{
          position: 'absolute',
          borderRadius: '50%',
          width: pos.r * 2,
          height: pos.r * 2,
          left: pos.x - pos.r,
          top: pos.y - pos.r,
          boxShadow: '0 0 0 9999px rgba(0,0,0,0.92)',
          transition,
        }}
      />
    </div>
  );
}
