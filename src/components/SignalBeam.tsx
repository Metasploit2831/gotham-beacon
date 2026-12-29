import { useEffect, useRef } from "react";
import type { BeaconState } from "../types";
import { projectBatShadow, projectionEnvelope } from "./BatProjection";

interface Props {
  state: BeaconState;
  beam: number;
  glow: number;
  speed: number;
  reducedMotion: boolean;
}
const ease = (t: number) => 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);

function fogTexture() {
  const small = document.createElement("canvas");
  small.width = 48;
  small.height = 32;
  const context = small.getContext("2d")!;
  const pixels = context.createImageData(48, 32);
  let seed = 71;
  for (let i = 0; i < pixels.data.length; i += 4) {
    seed = (seed * 16807) % 2147483647;
    pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = 255;
    pixels.data[i + 3] = 95 + (seed % 160);
  }
  context.putImageData(pixels, 0, 0);
  const texture = document.createElement("canvas");
  texture.width = 768;
  texture.height = 512;
  const smooth = texture.getContext("2d")!;
  smooth.filter = "blur(11px)";
  smooth.drawImage(small, -24, -24, 816, 560);
  return texture;
}

/** One moving light field, with the bat subtracted from its far scattering volume. */
export function SignalBeam({ state, beam, glow, speed, reducedMotion }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const textureRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const scene = canvas?.parentElement;
    const lens = scene?.querySelector<HTMLElement>(".projector-lens");
    if (!canvas || !scene || !lens) return;
    const context = canvas.getContext("2d");
    if (!context) return;
    const visible = ["activating", "active", "deactivating"].includes(state);
    let frame = 0;
    let width = 0,
      height = 0,
      dpr = 1;
    let source = { x: 0, y: 0 };
    const field = document.createElement("canvas");
    const light = field.getContext("2d")!;
    textureRef.current ??= fogTexture();
    const density = light.createPattern(textureRef.current, "repeat")!;
    const started = performance.now();

    function measure() {
      const bounds = canvas!.getBoundingClientRect();
      const optic = lens!.getBoundingClientRect();
      width = bounds.width;
      height = bounds.height;
      dpr = Math.min(devicePixelRatio || 1, 1.75);
      canvas!.width = field.width = Math.round(width * dpr);
      canvas!.height = field.height = Math.round(height * dpr);
      source = {
        x: optic.left + optic.width / 2 - bounds.left,
        y: optic.top + optic.height / 2 - bounds.top,
      };
      canvas!.dataset.sourceX = String(source.x);
      canvas!.dataset.sourceY = String(source.y);
    }

    function draw(now: number) {
      context!.setTransform(dpr, 0, 0, dpr, 0, 0);
      context!.clearRect(0, 0, width, height);
      if (!visible || !width) return;
      const elapsed = now - started;
      // Follow the brief ignition recoil, then keep the active light anchor fixed.
      if (elapsed < 380) {
        const bounds = canvas!.getBoundingClientRect(),
          optic = lens!.getBoundingClientRect();
        source = {
          x: optic.left + optic.width / 2 - bounds.left,
          y: optic.top + optic.height / 2 - bounds.top,
        };
      }
      const power = reducedMotion
        ? state === "deactivating"
          ? 0
          : 1
        : state === "activating"
          ? ease(elapsed / (600 / speed))
          : state === "deactivating"
            ? 1 - ease(elapsed / (500 / speed))
            : 1;
      const sceneHeight = height - 120;
      const compact = width <= 480;
      // Reference geometry: the ray climbs 305 px over 328 px, and its
      // circular image is about one third of the source-to-image distance.
      const logoWidth = compact ? width * 0.145 : Math.min(116, width * 0.096);
      const referenceAngle = Math.atan2(-305, 328);
      const fullLength = logoWidth * 3.05;
      const horizontalRoom = Math.max(
        20,
        width - logoWidth * 0.7 - 16 - source.x,
      );
      const targetDX = Math.min(
        Math.cos(referenceAngle) * fullLength,
        horizontalRoom,
      );
      const targetDY = -Math.sqrt(Math.max(0, fullLength ** 2 - targetDX ** 2));
      const baseAngle = Math.atan2(targetDY, targetDX);
      const sweep = reducedMotion
        ? 0
        : Math.sin(now * 0.0011 * speed) * (compact ? 0.035 : 0.055);
      const angle = baseAngle + sweep;
      const length = fullLength * (0.06 + 0.94 * power);
      const endX = source.x + Math.cos(angle) * length;
      const endY = source.y + Math.sin(angle) * length;
      const spread = logoWidth * 0.46;
      const extension = logoWidth * 0.6;
      const far = length + extension;
      const formation = ease((power - 0.45) / 0.55);
      const breathing = reducedMotion
        ? 1
        : 0.965 + Math.sin(now * 0.0024 * speed) * 0.035;
      const strength = (beam / 100) * power * breathing;

      const projectionAngle = (Math.PI * 18) / 180 + sweep * 0.2;
      const rimRadius = (logoWidth * power) / 2;
      const envelope = projectionEnvelope(
        source.x,
        source.y,
        endX,
        endY,
        rimRadius,
        projectionAngle,
      );
      const glowEnvelope = projectionEnvelope(
        source.x,
        source.y,
        endX,
        endY,
        rimRadius + 3,
        projectionAngle,
      );
      light.setTransform(dpr, 0, 0, dpr, 0, 0);
      light.clearRect(0, 0, width, height);
      light.save();
      light.clip(envelope);
      light.save();
      light.translate(source.x, source.y);
      light.rotate(angle);
      const volume = light.createLinearGradient(0, 0, far, 0);
      volume.addColorStop(0, "rgba(244,251,255,0)");
      volume.addColorStop(0.025, "rgba(233,247,255,.92)");
      volume.addColorStop(0.22, "rgba(219,237,255,.36)");
      volume.addColorStop(0.52, "rgba(224,241,255,.35)");
      volume.addColorStop(0.72, "rgba(237,248,255,.58)");
      volume.addColorStop(0.86, "rgba(227,242,255,.34)");
      volume.addColorStop(1, "rgba(204,228,252,0)");
      light.fillStyle = volume;
      light.filter = `blur(${compact ? 4 : 7}px)`;
      light.beginPath();
      light.moveTo(0, -1.5);
      light.lineTo(far, -spread * 1.2);
      light.lineTo(far, spread * 1.2);
      light.lineTo(0, 1.5);
      light.closePath();
      light.fill();
      light.filter = "none";
      // Fine optical streaks share the same falloff, so no ray has a hard cap.
      light.globalAlpha = 0.15;
      for (let i = -2; i <= 2; i++) {
        light.beginPath();
        light.moveTo(0, 0);
        light.lineTo(far, i * spread * 0.3 - 4);
        light.lineTo(far, i * spread * 0.3 + 4);
        light.closePath();
        light.fill();
      }
      light.restore();
      light.restore();
      projectBatShadow(
        light,
        endX,
        endY,
        logoWidth * power,
        projectionAngle,
        formation,
      );
      // Drifting density attenuates the beam and its projected image together.
      light.save();
      density.setTransform(
        new DOMMatrix().translate(
          reducedMotion ? 0 : now * -0.003 * speed,
          reducedMotion ? 0 : Math.sin(now * 0.0001) * 23,
        ),
      );
      light.globalCompositeOperation = "destination-in";
      light.fillStyle = density;
      light.fillRect(0, 0, width, height);
      light.restore();
      context!.save();
      // Bloom stays at the rim; the ray never continues beyond its projected face.
      context!.globalCompositeOperation = "screen";
      context!.globalAlpha = strength * (glow / 100) * 0.85;
      context!.filter = "blur(16px)";
      context!.drawImage(field, 0, 0, width, height);
      context!.globalAlpha = strength * 0.45;
      context!.filter = "blur(4px)";
      context!.drawImage(field, 0, 0, width, height);
      context!.globalAlpha = strength;
      context!.filter = "none";
      context!.drawImage(field, 0, 0, width, height);
      // Feather inward at the envelope so the cutoff does not turn the fog into a hard-edged cone.
      context!.globalCompositeOperation = "destination-in";
      context!.globalAlpha = 1;
      context!.filter = "blur(3px)";
      context!.fillStyle = "#fff";
      context!.fill(glowEnvelope);
      context!.restore();

      // Dust only catches light inside the same moving cone.
      if (!reducedMotion) {
        context!.save();
        context!.translate(source.x, source.y);
        context!.rotate(angle);
        for (let i = 0; i < 21; i++) {
          const t = ((i * 0.137 + now * 0.000018 * speed) % 0.85) + 0.06;
          const lateral = Math.sin(i * 19.3) * spread * t * 0.7;
          context!.fillStyle = `rgba(228,245,255,${strength * 0.13 * Math.sin(t * Math.PI)})`;
          context!.beginPath();
          context!.arc(
            length * t,
            lateral,
            i % 5 === 0 ? 0.7 : 0.35,
            0,
            Math.PI * 2,
          );
          context!.fill();
        }
        context!.restore();
      }
      const corona = context!.createRadialGradient(
        source.x,
        source.y,
        0,
        source.x,
        source.y,
        compact ? 49 : 86,
      );
      corona.addColorStop(0, `rgba(247,253,255,${(glow / 100) * power * 0.9})`);
      corona.addColorStop(
        0.1,
        `rgba(223,244,255,${(glow / 100) * power * 0.45})`,
      );
      corona.addColorStop(
        0.4,
        `rgba(179,221,255,${(glow / 100) * power * 0.1})`,
      );
      corona.addColorStop(1, "rgba(157,209,255,0)");
      context!.fillStyle = corona;
      context!.fillRect(source.x - 95, source.y - 95, 190, 190);
      scene!.style.setProperty("--signal-x", `${(endX / width) * 100}%`);
      scene!.style.setProperty(
        "--signal-y",
        `${((endY - 120) / sceneHeight) * 100}%`,
      );
      canvas!.dataset.endpointX = String(endX);
      canvas!.dataset.endpointY = String(endY);
      canvas!.dataset.logoWidth = String(logoWidth);
      canvas!.dataset.sweep = String(sweep);
      if (!reducedMotion) frame = requestAnimationFrame(draw);
    }

    measure();
    const observer = new ResizeObserver(() => {
      measure();
      if (reducedMotion || !visible) draw(performance.now());
    });
    observer.observe(scene);
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      context.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [state, beam, glow, speed, reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      className="signal-beam"
      aria-hidden="true"
      data-renderer="volumetric-gobo"
    />
  );
}
