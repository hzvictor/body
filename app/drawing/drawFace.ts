import { FaceLandmarker } from "@mediapipe/tasks-vision";
import type { NormalizedLandmark } from "../types";

export interface DrawFaceOptions {
  ovalColor?: string;
  eyeColor?: string;
  irisColor?: string;
  lipsColor?: string;
  contourColor?: string;
  lineWidth?: number;
}

const defaultOptions: DrawFaceOptions = {
  ovalColor: "rgba(34,197,94,0.7)",
  eyeColor: "rgba(59,130,246,0.6)",
  irisColor: "rgba(14,165,233,0.7)",
  lipsColor: "rgba(244,114,182,0.6)",
  contourColor: "rgba(148,163,184,0.4)",
  lineWidth: 1.2,
};

export function drawFace(
  landmarks: NormalizedLandmark[],
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: DrawFaceOptions = {}
): void {
  const opts = { ...defaultOptions, ...options };
  ctx.lineWidth = opts.lineWidth!;

  const drawConnections = (
    connections: Array<{ start: number; end: number } | number[]>
  ) => {
    connections.forEach((connection) => {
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
  };

  // 脸部轮廓
  ctx.strokeStyle = opts.ovalColor!;
  drawConnections(FaceLandmarker.FACE_LANDMARKS_FACE_OVAL);

  // 眼睛和眉毛
  ctx.strokeStyle = opts.eyeColor!;
  drawConnections(FaceLandmarker.FACE_LANDMARKS_LEFT_EYE);
  drawConnections(FaceLandmarker.FACE_LANDMARKS_RIGHT_EYE);
  drawConnections(FaceLandmarker.FACE_LANDMARKS_LEFT_EYEBROW);
  drawConnections(FaceLandmarker.FACE_LANDMARKS_RIGHT_EYEBROW);

  // 虹膜
  ctx.strokeStyle = opts.irisColor!;
  drawConnections(FaceLandmarker.FACE_LANDMARKS_LEFT_IRIS);
  drawConnections(FaceLandmarker.FACE_LANDMARKS_RIGHT_IRIS);

  // 嘴唇
  ctx.strokeStyle = opts.lipsColor!;
  drawConnections(FaceLandmarker.FACE_LANDMARKS_LIPS);

  // 面部轮廓
  ctx.strokeStyle = opts.contourColor!;
  drawConnections(FaceLandmarker.FACE_LANDMARKS_CONTOURS);
}
