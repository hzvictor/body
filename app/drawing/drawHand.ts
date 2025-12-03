import { HandLandmarker } from "@mediapipe/tasks-vision";
import type { NormalizedLandmark } from "../types";

export interface DrawHandOptions {
  lineColor?: string;
  lineWidth?: number;
  pointColor?: string;
  pointRadius?: number;
}

const defaultOptions: DrawHandOptions = {
  lineColor: "rgba(59, 130, 246, 0.9)",
  lineWidth: 3,
  pointColor: "#22c55e",
  pointRadius: 5,
};

export function drawHand(
  landmarks: NormalizedLandmark[],
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: DrawHandOptions = {}
): void {
  const opts = { ...defaultOptions, ...options };

  // 绘制连接线
  ctx.strokeStyle = opts.lineColor!;
  ctx.lineWidth = opts.lineWidth!;

  HandLandmarker.HAND_CONNECTIONS.forEach((connection) => {
    const start =
      (connection as { start?: number; end?: number }).start ??
      (connection as number[])[0];
    const end =
      (connection as { start?: number; end?: number }).end ??
      (connection as number[])[1];
    const from = landmarks[start];
    const to = landmarks[end];
    if (!from || !to) return;

    ctx.beginPath();
    ctx.moveTo(from.x * width, from.y * height);
    ctx.lineTo(to.x * width, to.y * height);
    ctx.stroke();
  });

  // 绘制关键点
  ctx.fillStyle = opts.pointColor!;
  landmarks.forEach((landmark) => {
    ctx.beginPath();
    ctx.arc(
      landmark.x * width,
      landmark.y * height,
      opts.pointRadius!,
      0,
      Math.PI * 2
    );
    ctx.fill();
  });
}
