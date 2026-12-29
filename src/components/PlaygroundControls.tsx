import { useState } from "react";
import {
  Volume2,
  VolumeX,
  RotateCcw,
  Play,
  SlidersHorizontal,
  ChevronDown,
  Sun,
  Radio,
  Check,
} from "lucide-react";
import type { Settings } from "../types";
interface Props {
  settings: Settings;
  onChange: <K extends keyof Settings>(key: K, value: Settings[K]) => void;
  onReplay: () => void;
  onReset: () => void;
  busy: boolean;
}
export function PlaygroundControls({
  settings,
  onChange,
  onReplay,
  onReset,
  busy,
}: Props) {
  const [expanded, setExpanded] = useState(false);
  return (
    <section
      className={`playground ${expanded ? "is-expanded" : ""}`}
      aria-label="Playground controls"
    >
      <div className="panel-heading">
        <span>
          <span className="tiny-square" /> MAKE IT YOURS
        </span>
        <button
          className="text-control"
          onClick={() => setExpanded(!expanded)}
          aria-expanded={expanded}
          aria-controls="advanced-settings"
        >
          <SlidersHorizontal size={12} /> Fine-tune{" "}
          <ChevronDown className={expanded ? "rotated" : ""} size={12} />
        </button>
      </div>
      <div className="control-panel">
        <div className="control-group sound-controls">
          <button
            className={`sound-toggle ${!settings.sound ? "is-muted" : ""}`}
            onClick={() => onChange("sound", !settings.sound)}
            aria-label={settings.sound ? "Mute sound" : "Enable sound"}
            aria-pressed={settings.sound}
          >
            {settings.sound ? <Volume2 size={17} /> : <VolumeX size={17} />}
          </button>
          <label className="slider-control">
            <span>
              Sound{" "}
              <span className="control-value">
                {settings.sound ? `${settings.volume}%` : "OFF"}
              </span>
            </span>
            <input
              aria-label="Volume"
              type="range"
              min="0"
              max="100"
              value={settings.volume}
              onChange={(e) => onChange("volume", +e.target.value)}
              style={
                {
                  "--range-progress": `${settings.volume}%`,
                } as React.CSSProperties
              }
            />
          </label>
        </div>
        <div className="control-group">
          <Radio className="control-icon" size={16} />
          <label className="slider-control">
            <span>
              Beam <span className="control-value">{settings.beam}%</span>
            </span>
            <input
              aria-label="Beam intensity"
              type="range"
              min="0"
              max="100"
              value={settings.beam}
              onChange={(e) => onChange("beam", +e.target.value)}
              style={
                {
                  "--range-progress": `${settings.beam}%`,
                } as React.CSSProperties
              }
            />
          </label>
        </div>
        <div className="control-group">
          <Sun className="control-icon" size={17} />
          <label className="slider-control">
            <span>
              Glow <span className="control-value">{settings.glow}%</span>
            </span>
            <input
              aria-label="Glow intensity"
              type="range"
              min="0"
              max="100"
              value={settings.glow}
              onChange={(e) => onChange("glow", +e.target.value)}
              style={
                {
                  "--range-progress": `${settings.glow}%`,
                } as React.CSSProperties
              }
            />
          </label>
        </div>
        <div className="action-controls">
          <button className="replay-button" onClick={onReplay} disabled={busy}>
            <Play size={13} fill="currentColor" /> Replay
          </button>
          <button
            className="reset-button"
            onClick={onReset}
            aria-label="Reset beacon and stop audio"
            title="Reset beacon"
          >
            <RotateCcw size={15} />
          </button>
        </div>
      </div>
      <div
        id="advanced-settings"
        className="advanced-controls"
        hidden={!expanded}
      >
        <label className="advanced-slider">
          <span>
            Charge duration <b>{settings.duration.toFixed(1)}s</b>
          </span>
          <input
            aria-label="Charge duration"
            type="range"
            min="0.5"
            max="3"
            step="0.1"
            value={settings.duration}
            onChange={(e) => onChange("duration", +e.target.value)}
          />
        </label>
        <label className="advanced-slider">
          <span>
            Motion speed <b>{settings.speed.toFixed(2).replace(/0$/, "")}×</b>
          </span>
          <input
            aria-label="Motion speed"
            type="range"
            min="0.5"
            max="2"
            step="0.25"
            value={settings.speed}
            onChange={(e) => onChange("speed", +e.target.value)}
          />
        </label>
        <button
          className="grid-toggle"
          role="switch"
          aria-checked={settings.grid}
          onClick={() => onChange("grid", !settings.grid)}
        >
          <span className={`checkbox ${settings.grid ? "is-checked" : ""}`}>
            {settings.grid && <Check size={10} />}
          </span>{" "}
          Blueprint grid
        </button>
      </div>
      <div className="audio-note">
        <span className={`audio-indicator ${settings.sound ? "on" : ""}`} />{" "}
        {settings.sound
          ? "Sound is part of the experience. Headphones recommended."
          : "Silent mode. Let the light do the talking."}
      </div>
    </section>
  );
}
