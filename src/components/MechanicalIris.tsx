import { useId } from "react";
import type { BeaconState } from "../types";

export function MechanicalIris({
  state,
  progress,
}: {
  state: BeaconState;
  progress: number;
}) {
  const id = useId().replace(/:/g, "");
  const open = ["charged", "activating", "active"].includes(state);
  return (
    <div className={`projector-lens ${open ? "is-open" : ""}`}>
      <div className="lens-machining" />
      <svg className="iris" viewBox="0 0 160 160" aria-hidden="true">
        <defs>
          <radialGradient id={`${id}-base`}>
            <stop stopColor="#282e31" />
            <stop offset=".65" stopColor="#14191c" />
            <stop offset="1" stopColor="#06090b" />
          </radialGradient>
          <linearGradient id={`${id}-blade`} x1="0" y1="0" x2="1" y2=".8">
            <stop stopColor="#363d40" />
            <stop offset=".35" stopColor="#20272a" />
            <stop offset=".75" stopColor="#101618" />
            <stop offset="1" stopColor="#2b3336" />
          </linearGradient>
          <radialGradient id={`${id}-light`}>
            <stop stopColor="#f8fdff" />
            <stop offset=".16" stopColor="#e7f5ff" />
            <stop offset=".4" stopColor="#b8e3ff" />
            <stop offset="1" stopColor="#47799d" stopOpacity="0" />
          </radialGradient>
          <clipPath id={`${id}-clip`}>
            <circle cx="80" cy="80" r="60" />
          </clipPath>
        </defs>
        <circle
          cx="80"
          cy="80"
          r="70"
          fill={`url(#${id}-base)`}
          stroke="#40494d"
          strokeWidth=".8"
        />
        <circle
          cx="80"
          cy="80"
          r="65"
          fill="none"
          stroke="#090b09"
          strokeWidth="4"
        />
        <circle
          cx="80"
          cy="80"
          r="62"
          fill="none"
          stroke="#30393d"
          strokeWidth=".8"
        />
        <g clipPath={`url(#${id}-clip)`}>
          <circle cx="80" cy="80" r="60" fill="#101a21" />
          <circle
            className="aperture-light"
            cx="80"
            cy="80"
            r="55"
            fill={`url(#${id}-light)`}
          />
          {Array.from({ length: 8 }, (_, i) => (
            <g key={i} transform={`rotate(${i * 45} 80 80)`}>
              <path
                className="iris-blade"
                d="M80 80 C58 72 43 45 54 18 C84 6 112 20 126 41 C99 30 80 48 80 80Z"
                fill={`url(#${id}-blade)`}
                stroke="#586367"
                strokeWidth=".55"
              />
            </g>
          ))}
          <circle
            className="lens-core"
            cx="80"
            cy="80"
            r="26"
            fill={`url(#${id}-light)`}
          />
          <path
            className="lens-reflection"
            d="M36 47 A53 53 0 0 1 105 30"
            fill="none"
            stroke="#edece0"
            strokeWidth="1.5"
            opacity=".13"
          />
        </g>
        <circle
          className="charge-track"
          cx="80"
          cy="80"
          r="69"
          fill="none"
          stroke="#8fa8b8"
          strokeOpacity=".12"
          strokeWidth=".8"
        />
        <circle
          className="charge-ring"
          cx="80"
          cy="80"
          r="69"
          fill="none"
          stroke="#b8d7ec"
          strokeWidth="1.3"
          strokeLinecap="round"
          strokeDasharray="433.54"
          strokeDashoffset={433.54 * (1 - progress)}
          transform="rotate(-90 80 80)"
        />
      </svg>
      <div className="optical-glint" />
      <div className="lens-glass" />
    </div>
  );
}
