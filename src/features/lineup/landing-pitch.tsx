'use client';
import { motion, useReducedMotion } from 'motion/react';
const names = ['นนท์', 'บอล', 'เต้', 'เจ', 'มิกซ์', 'ปอนด์', 'บาส', 'อาร์ม', 'ก้อง', 'ต้น'];
export function LandingPitch() {
  const reduced = useReducedMotion();
  return (
    <motion.div
      initial={reduced ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="pitch"
      style={{ minHeight: 420, borderRadius: 0, border: 0 }}
    >
      <div className="pitch-lines" />
      <div className="pitch-circle" />
      <div className="pitch-box top" />
      <div className="pitch-box bottom" />
      {names.map((name, i) => {
        const positions = [
          [50, 12],
          [27, 27],
          [73, 27],
          [30, 41],
          [70, 41],
          [30, 60],
          [70, 60],
          [27, 75],
          [73, 75],
          [50, 89],
        ];
        return (
          <div
            className="pitch-player"
            key={name}
            style={{ left: `${positions[i][0]}%`, top: `${positions[i][1]}%` }}
          >
            <div className="shirt" style={{ background: i < 5 ? 'var(--blue)' : 'var(--red)' }}>
              {String(i + 1).padStart(2, '0')}
            </div>
            <span>{name}</span>
          </div>
        );
      })}
    </motion.div>
  );
}
