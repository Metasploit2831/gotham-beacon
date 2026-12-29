import type { CSSProperties, PointerEvent } from "react";
import type { BeaconState } from "../types";
import { BatGlyph } from "./BatGlyph";
import { MechanicalIris } from "./MechanicalIris";

interface Props {
  state: BeaconState;
  progress: number;
  onStart: () => void;
  onHover: (hovered: boolean) => void;
}
export function BeaconButton({ state, progress, onStart, onHover }: Props) {
  function move(event: PointerEvent<HTMLButtonElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty(
      "--cursor-x",
      `${((event.clientX - rect.left) / rect.width) * 100}%`,
    );
    event.currentTarget.style.setProperty(
      "--cursor-y",
      `${((event.clientY - rect.top) / rect.height) * 100}%`,
    );
    event.currentTarget.style.setProperty(
      "--glint-x",
      `${((event.clientX - rect.left) / rect.width - 0.5) * 9}px`,
    );
    event.currentTarget.style.setProperty(
      "--glint-y",
      `${((event.clientY - rect.top) / rect.height - 0.5) * 6}px`,
    );
  }
  return (
    <button
      className={`beacon-button state-${state}`}
      style={{ "--charge": progress } as CSSProperties}
      aria-label={
        state === "active"
          ? "Deactivate Gotham Beacon"
          : "Activate Gotham Beacon"
      }
      aria-describedby="beacon-instructions"
      aria-pressed={state === "active" || state === "activating"}
      onClick={onStart}
      onKeyDown={(event) => {
        if (event.repeat && (event.key === " " || event.key === "Enter"))
          event.preventDefault();
      }}
      aria-busy={["charging", "charged", "activating", "deactivating"].includes(
        state,
      )}
      onPointerEnter={() => onHover(true)}
      onPointerLeave={() => onHover(false)}
      onPointerMove={move}
    >
      <span className="housing-inner">
        <span className="glass-face" />
      </span>
      <span className="button-content">
        <BatGlyph className="button-bat" />
        <span className="button-wordmark">Gotham Beacon</span>
      </span>
      <span className="energy-line" />
      <span className="energy-particles" />
      <MechanicalIris state={state} progress={progress} />
      <span className="face-reflection" />
    </button>
  );
}
