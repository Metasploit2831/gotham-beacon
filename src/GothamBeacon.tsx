import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import {
  CornerDownLeft,
  Headphones,
  Sparkles,
  Volume2,
  VolumeX,
  ArrowUpRight,
} from "lucide-react";
import { AudioEngine } from "./AudioEngine";
import { BeaconButton } from "./components/BeaconButton";
import { BlueprintBackground } from "./components/BlueprintBackground";
import { SignalBeam } from "./components/SignalBeam";
import { BatGlyph } from "./components/BatGlyph";
import { PlaygroundControls } from "./components/PlaygroundControls";
import { defaultSettings } from "./types";
import type { BeaconState, Settings } from "./types";

const steps = [
  ["Idle", "Awaiting the night"],
  ["Hover", "Optics engaged"],
  ["Power up", "Gathering energy"],
  ["Charged", "Optics unlocked"],
  ["Project", "Light takes flight"],
  ["Active", "Gotham is listening"],
  ["Deactivate", "Back to the shadows"],
  ["Reset", "Ready. Again."],
];
const stepForState: Record<BeaconState, number> = {
  idle: 0,
  hover: 1,
  charging: 2,
  charged: 3,
  activating: 4,
  active: 5,
  deactivating: 6,
};
const status: Record<BeaconState, string> = {
  idle: "SYSTEM STANDBY",
  hover: "OPTICS ENGAGED",
  charging: "CHARGING CORE",
  charged: "CHARGE COMPLETE",
  activating: "ESTABLISHING SIGNAL",
  active: "SIGNAL TRANSMITTING",
  deactivating: "POWERING DOWN",
};

export type BeaconVariant = "playground" | "component" | "background";

export function GothamBeacon({
  variant = "playground",
}: {
  variant?: BeaconVariant;
}) {
  const [state, setState] = useState<BeaconState>("idle");
  const [progress, setProgress] = useState(0);
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [resetting, setResetting] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const stateRef = useRef<BeaconState>("idle");
  const settingsRef = useRef(settings);
  const audio = useRef<AudioEngine | null>(null);
  const frame = useRef(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const chargingRunning = useRef(false);
  const hovered = useRef(false);
  const chargeStarted = useRef(0);
  const chargeDuration = useRef(1500);
  const progressRef = useRef(0);

  const transition = useCallback((next: BeaconState) => {
    stateRef.current = next;
    setState(next);
  }, []);
  const updateProgress = useCallback((value: number) => {
    progressRef.current = value;
    setProgress(value);
  }, []);
  const clearWork = useCallback(() => {
    cancelAnimationFrame(frame.current);
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);
  const schedule = useCallback((callback: () => void, ms: number) => {
    timers.current.push(setTimeout(callback, ms));
  }, []);
  const initializeAudio = useCallback(() => {
    const engine = audio.current;
    if (!engine) return;
    void engine.initialize().catch(() => {
      /* Visual interaction is independent of audio availability. */
    });
  }, []);

  const activate = useCallback(() => {
    chargingRunning.current = false;
    transition("activating");
    audio.current?.activate();
    audio.current?.hum();
    schedule(() => transition("active"), 600 / settingsRef.current.speed);
  }, [schedule, transition]);

  const deactivate = useCallback(() => {
    clearWork();
    chargingRunning.current = false;
    transition("deactivating");
    audio.current?.deactivate();
    schedule(() => {
      updateProgress(0);
      transition("idle");
    }, 500 / settingsRef.current.speed);
  }, [clearWork, schedule, transition, updateProgress]);

  const cancel = useCallback(() => {
    if (!["charging", "charged"].includes(stateRef.current)) return;
    clearWork();
    chargingRunning.current = false;
    audio.current?.stopCharge();
    transition(hovered.current ? "hover" : "idle");
    const from = progressRef.current,
      started = performance.now();
    const decay = (now: number) => {
      const t = Math.min(1, (now - started) / 220);
      updateProgress(from * (1 - t) ** 2);
      if (t < 1) frame.current = requestAnimationFrame(decay);
    };
    frame.current = requestAnimationFrame(decay);
  }, [clearWork, transition, updateProgress]);

  const start = useCallback(() => {
    initializeAudio();
    if (stateRef.current === "active") {
      deactivate();
      return;
    }
    if (!["idle", "hover"].includes(stateRef.current)) return;
    clearWork();
    setResetting(false);
    chargingRunning.current = true;
    chargeStarted.current = performance.now();
    chargeDuration.current = settingsRef.current.duration * 1000;
    updateProgress(0);
    transition("charging");
    audio.current?.press();
    audio.current?.charge(chargeDuration.current / 1000);
    const tick = (now: number) => {
      if (!chargingRunning.current) return;
      const value = Math.min(
        1,
        (now - chargeStarted.current) / chargeDuration.current,
      );
      updateProgress(value);
      if (value < 1) frame.current = requestAnimationFrame(tick);
      else {
        transition("charged");
        audio.current?.complete();
        schedule(activate, 350 / settingsRef.current.speed);
      }
    };
    frame.current = requestAnimationFrame(tick);
  }, [
    activate,
    clearWork,
    deactivate,
    initializeAudio,
    schedule,
    transition,
    updateProgress,
  ]);

  const reset = useCallback(() => {
    clearWork();
    chargingRunning.current = false;
    audio.current?.stopAll();
    updateProgress(0);
    transition("idle");
    setResetting(true);
    schedule(() => setResetting(false), 900);
  }, [clearWork, schedule, transition, updateProgress]);

  const replay = useCallback(() => {
    clearWork();
    chargingRunning.current = false;
    audio.current?.stopAll();
    updateProgress(0);
    transition("idle");
    start();
  }, [clearWork, start, transition, updateProgress]);

  const hover = useCallback(
    (value: boolean) => {
      hovered.current = value;
      if (stateRef.current === "idle" && value) {
        transition("hover");
        audio.current?.hover();
      } else if (stateRef.current === "hover" && !value) transition("idle");
    },
    [transition],
  );

  function changeSetting<K extends keyof Settings>(key: K, value: Settings[K]) {
    const next = { ...settingsRef.current, [key]: value };
    settingsRef.current = next;
    setSettings(next);
    if (key === "sound" || key === "volume") {
      initializeAudio();
      audio.current?.configure(next.sound, next.volume);
    }
  }

  useEffect(() => {
    audio.current = new AudioEngine();
    audio.current.configure(
      settingsRef.current.sound,
      settingsRef.current.volume,
    );
    const query = matchMedia("(prefers-reduced-motion: reduce)");
    const motion = () => setReducedMotion(query.matches);
    motion();
    query.addEventListener("change", motion);
    return () => {
      clearWork();
      audio.current?.dispose();
      audio.current = null;
      query.removeEventListener("change", motion);
    };
  }, [clearWork]);

  useEffect(() => {
    const lostFocus = () => {
      if (["charging", "charged"].includes(stateRef.current)) cancel();
      if (["active", "activating"].includes(stateRef.current)) deactivate();
    };
    const visibility = () => {
      if (document.hidden) lostFocus();
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") reset();
    };
    window.addEventListener("blur", lostFocus);
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("keydown", escape);
    return () => {
      window.removeEventListener("blur", lostFocus);
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("keydown", escape);
    };
  }, [cancel, deactivate, reset]);

  const currentStep = resetting ? 7 : stepForState[state];
  const engaged = ["charged", "activating", "active"].includes(state);
  const active = state === "active";
  const projecting = ["activating", "active", "deactivating"].includes(state);
  const instruction = resetting
    ? "Back in the shadows. Ready when you are."
    : state === "charged"
      ? "Optics unlocked. Bringing the signal online."
      : state === "charging"
        ? "Powering up. Something is waking up."
        : state === "active"
          ? "The signal is out. Click to power down."
          : state === "activating"
            ? "A little light goes a long way."
            : state === "deactivating"
              ? "Returning to the shadows."
              : "One click. A little light for the night.";

  return (
    <main
      className={`experience ${engaged ? "is-energized" : ""} ${projecting || variant === "background" ? "is-projecting" : ""} mode-${variant} ${reducedMotion ? "reduced-motion" : ""}`}
      style={
        {
          "--beam-intensity": settings.beam / 100,
          "--glow-intensity": settings.glow / 100,
          "--motion-speed": settings.speed,
          "--motion-duration": `${600 / settings.speed}ms`,
          "--iris-duration": `${350 / settings.speed}ms`,
          "--exit-duration": `${500 / settings.speed}ms`,
        } as CSSProperties
      }
    >
      <BlueprintBackground grid={settings.grid} />
      {variant !== "playground" && (
        <div className="embed-toolbar">
          <button
            aria-label={settings.sound ? "Mute sound" : "Enable sound"}
            aria-pressed={settings.sound}
            onClick={() => changeSetting("sound", !settings.sound)}
          >
            {settings.sound ? <Volume2 size={16} /> : <VolumeX size={16} />}
          </button>
          <a href="./" target="_blank" rel="noopener noreferrer">
            Open playground <ArrowUpRight size={12} />
          </a>
        </div>
      )}
      <header className="site-header">
        <a className="brand" href="#" aria-label="Gotham Beacon home">
          <span className="brand-mark">
            <BatGlyph />
          </span>
          <span>
            GOTHAM<span className="brand-light">BEACON</span>
          </span>
        </a>
        <div className="header-right">
          <span className="edition">
            AN INTERACTION STUDY <span>—</span> VOL. 001
          </span>
          <span className="lab-badge">
            <span /> EXPERIMENTAL OBJECT
          </span>
        </div>
      </header>
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-copy">
          <div className="eyebrow">
            <span /> ENGINEERED FOR THE NIGHT
          </div>
          <h1 id="hero-title">
            A signal in the <em>dark.</em>
          </h1>
          <p>
            Some things are better felt than explained.
            <br className="mobile-break" /> This is one of them.
          </p>
        </div>
        <div className={`beacon-scene scene-${state}`}>
          <span className="scene-coordinate coordinate-left">
            GB—01
            <br />
            <span>TACTILE OPTICS</span>
          </span>
          <span className="scene-coordinate coordinate-right">
            51° 30′ N<br />
            <span>GOTHAM CITY</span>
          </span>
          <div className="scene-floor" />
          <div className="scene-haze" aria-hidden="true" />
          <div className="scene-drafting" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
          </div>
          <div className="object-space">
            <div className="object-shadow" />
            <BeaconButton
              state={state}
              progress={progress}
              onStart={() => start()}
              onHover={hover}
            />
          </div>
          <SignalBeam
            state={state}
            beam={settings.beam}
            glow={settings.glow}
            speed={settings.speed}
            reducedMotion={reducedMotion}
          />
          <div
            className={`system-status ${engaged || state === "charging" ? "status-warm" : ""}`}
          >
            <span />
            {resetting ? "SYSTEM RESET" : status[state]}
            <span className="status-separator">/</span>
            <span className="status-code">
              {state === "charging"
                ? `${Math.round(progress * 100)
                    .toString()
                    .padStart(3, "0")}%`
                : engaged
                  ? "ONLINE"
                  : "GB–001"}
            </span>
          </div>
        </div>
        <div className="interaction-prompt">
          <div className="power-indicator" aria-hidden="true">
            <span style={{ width: `${progress * 100}%` }} />
          </div>
          <p id="beacon-instructions">{instruction}</p>
          <div className="keyboard-hint">
            <kbd>space</kbd>
            <span>or</span>
            <kbd>
              <CornerDownLeft size={10} /> enter
            </kbd>
            <span>to {active ? "power down" : "power up"}</span>
          </div>
        </div>
      </section>
      <PlaygroundControls
        settings={settings}
        onChange={changeSetting}
        onReplay={replay}
        onReset={reset}
        busy={["charging", "charged", "activating", "deactivating"].includes(
          state,
        )}
      />
      <section className="sequence" aria-label="Interaction sequence">
        <div className="sequence-heading">
          <span>THE ANATOMY OF A SIGNAL</span>
          <span>EIGHT MOMENTS. ONE CLICK.</span>
        </div>
        <ol>
          {steps.map(([name, description], index) => (
            <li
              key={name}
              className={currentStep === index ? "is-current" : ""}
              aria-current={currentStep === index ? "step" : undefined}
            >
              <span className="step-number">
                {String(index + 1).padStart(2, "0")}
                <span className="step-dot" />
              </span>
              <strong>{name}</strong>
              <span className="step-description">{description}</span>
            </li>
          ))}
        </ol>
      </section>
      <footer className="site-footer">
        <span>
          A SMALL EXPERIMENT IN{" "}
          <span className="footer-craft">LIGHT, SOUND & FEELING.</span>
        </span>
        <span className="footer-right">
          <Headphones size={12} /> BEST EXPERIENCED, NOT OBSERVED{" "}
          <Sparkles size={12} />
        </span>
      </footer>
      <span
        className="sr-only"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {resetting
          ? "Beacon reset. Ready to charge."
          : `${steps[stepForState[state]][0]}. ${instruction}`}
      </span>
    </main>
  );
}
