import type { NormalizedLandmark, HandInfo, GestureName } from "../types";

// 手部关键点索引
export const HAND_LANDMARKS = {
  WRIST: 0,
  THUMB_CMC: 1,
  THUMB_MCP: 2,
  THUMB_IP: 3,
  THUMB_TIP: 4,
  INDEX_MCP: 5,
  INDEX_PIP: 6,
  INDEX_DIP: 7,
  INDEX_TIP: 8,
  MIDDLE_MCP: 9,
  MIDDLE_PIP: 10,
  MIDDLE_DIP: 11,
  MIDDLE_TIP: 12,
  RING_MCP: 13,
  RING_PIP: 14,
  RING_DIP: 15,
  RING_TIP: 16,
  PINKY_MCP: 17,
  PINKY_PIP: 18,
  PINKY_DIP: 19,
  PINKY_TIP: 20,
} as const;

// 指尖索引
export const FINGER_TIPS = [
  HAND_LANDMARKS.THUMB_TIP,
  HAND_LANDMARKS.INDEX_TIP,
  HAND_LANDMARKS.MIDDLE_TIP,
  HAND_LANDMARKS.RING_TIP,
  HAND_LANDMARKS.PINKY_TIP,
];

// 计算两点距离
export function distance(
  a: NormalizedLandmark,
  b: NormalizedLandmark
): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = (a.z || 0) - (b.z || 0);
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

// 获取手掌中心（使用 MIDDLE_MCP，索引 9）
export function getPalmCenter(landmarks: NormalizedLandmark[]): {
  x: number;
  y: number;
} {
  const palm = landmarks[HAND_LANDMARKS.MIDDLE_MCP];
  return { x: palm.x, y: palm.y };
}

// 计算手掌张开程度 (0-1)
// 基于手腕到各指尖的平均距离
export function calculateHandOpenness(landmarks: NormalizedLandmark[]): number {
  const wrist = landmarks[HAND_LANDMARKS.WRIST];

  let totalDist = 0;
  FINGER_TIPS.forEach((tipIndex) => {
    totalDist += distance(wrist, landmarks[tipIndex]);
  });

  // 归一化：经验值，手掌完全张开时约 0.8-1.0
  const avgDist = totalDist / FINGER_TIPS.length;
  return Math.min(avgDist / 0.35, 1);
}

// 从识别结果提取手部信息
export function extractHandInfo(
  landmarks: NormalizedLandmark[],
  gestureName: string,
  handedness: string
): HandInfo {
  return {
    landmarks,
    gesture: gestureName as GestureName,
    handedness: handedness as "Left" | "Right",
    palmCenter: getPalmCenter(landmarks),
    openness: calculateHandOpenness(landmarks),
  };
}

// 将归一化坐标转换为画布坐标
export function toCanvasCoords(
  point: { x: number; y: number },
  width: number,
  height: number
): { x: number; y: number } {
  return {
    x: point.x * width,
    y: point.y * height,
  };
}
