// app/teacher/subscription/_components/confetti.tsx
"use client";

import { useEffect, useState } from "react";

interface ConfettiPiece {
  id: number;
  left: number;
  delay: number;
  duration: number;
  color: string;
  size: number;
  rotation: number;
}

const COLORS = ["#0177FB", "#FF7E02", "#10B981", "#8B5CF6", "#F59E0B", "#EC4899"];

/**
 * Dependency-free CSS confetti. Fires for `active` ms, self-clears.
 * Rendered as fixed overlay so it doesn't disturb layout.
 */
export function Confetti({
  active,
  pieces = 90,
  durationMs = 6000,
}: {
  active: boolean;
  pieces?: number;
  durationMs?: number;
}) {
  const [list, setList] = useState<ConfettiPiece[]>([]);

  useEffect(() => {
    if (!active) {
      setList([]);
      return;
    }
    const next: ConfettiPiece[] = [];
    for (let i = 0; i < pieces; i++) {
      next.push({
        id: i,
        left: Math.random() * 100,
        delay: Math.random() * 1.5,
        duration: 2.5 + Math.random() * 2,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        size: 6 + Math.random() * 8,
        rotation: Math.random() * 360,
      });
    }
    setList(next);
    const t = setTimeout(() => setList([]), durationMs);
    return () => clearTimeout(t);
  }, [active, pieces, durationMs]);

  if (list.length === 0) return null;

  return (
    <>
      <style jsx global>{`
        @keyframes pl-confetti-fall {
          0% {
            transform: translate3d(0, -10vh, 0) rotate(0deg);
            opacity: 1;
          }
          100% {
            transform: translate3d(0, 110vh, 0) rotate(900deg);
            opacity: 0;
          }
        }
      `}</style>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[60] overflow-hidden"
      >
        {list.map((p) => (
          <span
            key={p.id}
            style={{
              position: "absolute",
              left: `${p.left}%`,
              top: 0,
              width: p.size,
              height: p.size * 0.6,
              backgroundColor: p.color,
              borderRadius: 2,
              transform: `rotate(${p.rotation}deg)`,
              animation: `pl-confetti-fall ${p.duration}s cubic-bezier(0.22, 0.61, 0.36, 1) ${p.delay}s forwards`,
              willChange: "transform, opacity",
            }}
          />
        ))}
      </div>
    </>
  );
}