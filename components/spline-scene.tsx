
"use client";

import Spline from "@splinetool/react-spline";

interface SplineSceneProps {
  scene: string;
  className?: string;
}

export default function SplineScene({
  scene,
  className = "",
}: SplineSceneProps) {
  return (
    <div className={`relative h-full w-full overflow-hidden ${className}`}>
      <Spline scene={scene} />
    </div>
  );
}
