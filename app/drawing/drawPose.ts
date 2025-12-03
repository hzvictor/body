import { PoseLandmarker } from "@mediapipe/tasks-vision";
import type { NormalizedLandmark } from "../types";

export interface DrawPoseOptions {
  lineColor?: string;
  lineWidth?: number;
  pointColor?: string;
  pointRadius?: number;
}

const defaultOptions: DrawPoseOptions = {
  lineColor: "rgba(249, 115, 22, 0.8)",
  lineWidth: 2,
  pointColor: "rgba(249, 115, 22, 0.9)",
  pointRadius: 4,
};

export function drawPose(
  landmarks: NormalizedLandmark[],
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: DrawPoseOptions = {}
): void {
  const opts = { ...defaultOptions, ...options };

  // 绘制连接线
  ctx.strokeStyle = opts.lineColor!;
  ctx.lineWidth = opts.lineWidth!;

  PoseLandmarker.POSE_CONNECTIONS.forEach((connection) => {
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
