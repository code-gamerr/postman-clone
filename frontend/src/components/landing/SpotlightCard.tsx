"use client";

import { useRef, type ReactNode } from "react";

export default function SpotlightCard({
  children,
  shellClassName = "lp-ai-card-shell",
  innerClassName = "lp-ai-card",
}: {
  children: ReactNode;
  shellClassName?: string;
  innerClassName?: string;
}) {
  const shellRef = useRef<HTMLDivElement>(null);

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = shellRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const distLeft = x;
    const distRight = rect.width - x;
    const distTop = y;
    const distBottom = rect.height - y;
    const minDist = Math.min(distLeft, distRight, distTop, distBottom);

    const onVerticalEdge = minDist === distLeft || minDist === distRight;

    el.style.setProperty("--mx", `${x}px`);
    el.style.setProperty("--my", `${y}px`);
    el.style.setProperty("--spot-w", onVerticalEdge ? "54px" : `${rect.width}px`);
    el.style.setProperty(
      "--spot-h",
      onVerticalEdge ? `${rect.height}px` : "126px",
    );
  };

  return (
    <div ref={shellRef} className={shellClassName} onMouseMove={handleMove}>
      <div className={innerClassName}>{children}</div>
    </div>
  );
}
