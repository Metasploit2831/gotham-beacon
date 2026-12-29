import { batPath } from "./BatGlyph";

let gobo: Path2D | undefined;

/** A luminous projected disc and rim, with its bat-shaped shadow cut from the light. */
export function projectBatShadow(
  light: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  angle: number,
  formation: number,
) {
  gobo ??= new Path2D(batPath);
  light.save();
  light.translate(x, y);
  light.rotate(angle);
  // A circular image on a slightly receding plane, as in the reference.
  light.scale(1, 0.8);
  light.scale(width / 170, width / 170);
  light.translate(-85, -46);
  const face = light.createRadialGradient(85, 46, 8, 85, 46, 92);
  face.addColorStop(0, "rgba(238,247,255,.65)");
  face.addColorStop(0.7, "rgba(232,244,255,.68)");
  face.addColorStop(0.9, "rgba(222,240,255,.46)");
  face.addColorStop(1, "rgba(206,230,255,0)");
  light.globalAlpha = formation;
  light.fillStyle = face;
  light.filter = "blur(2px)";
  light.beginPath();
  light.arc(85, 46, 85, 0, Math.PI * 2);
  light.fill();
  // The rim blooms into the same mist texture as the beam, rather than floating above it.
  light.strokeStyle = "rgba(239,249,255,.9)";
  light.lineWidth = 5;
  light.filter = "blur(5px)";
  light.stroke();
  light.lineWidth = 2.6;
  light.filter = "blur(.85px)";
  light.stroke();
  light.translate(85, 46);
  light.scale(0.97, 2.1);
  light.translate(-85, -46);
  light.globalCompositeOperation = "destination-out";
  light.globalAlpha = formation * 0.95;
  light.filter = "blur(1.15px)";
  light.fillStyle = "#000";
  light.fill(gobo);
  light.restore();
}

/** Convex silhouette from the source to the exact circular projection rim. */
export function projectionEnvelope(
  sourceX: number,
  sourceY: number,
  x: number,
  y: number,
  radius: number,
  angle: number,
) {
  const r = Math.max(0.1, radius);
  const dx = sourceX - x,
    dy = sourceY - y;
  const cosine = Math.cos(angle),
    sine = Math.sin(angle);
  const qx = (cosine * dx + sine * dy) / r;
  const qy = (-sine * dx + cosine * dy) / (r * 0.8);
  const direction = Math.atan2(qy, qx);
  const tangent = Math.acos(1 / Math.max(1.0001, Math.hypot(qx, qy)));
  const start = direction + tangent,
    end = direction - tangent;
  const localX = r * Math.cos(start),
    localY = r * 0.8 * Math.sin(start);
  const path = new Path2D();
  path.moveTo(sourceX, sourceY);
  path.lineTo(
    x + cosine * localX - sine * localY,
    y + sine * localX + cosine * localY,
  );
  path.ellipse(x, y, r, r * 0.8, angle, start, end);
  path.closePath();
  return path;
}
