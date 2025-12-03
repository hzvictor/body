import type {
  GestureRecognizerResult,
  FaceLandmarkerResult,
  PoseLandmarkerResult,
  NormalizedLandmark,
} from "@mediapipe/tasks-vision";

// 手势名称
export type GestureName =
  | "None"
  | "Closed_Fist"
  | "Open_Palm"
  | "Pointing_Up"
  | "Thumb_Down"
  | "Thumb_Up"
  | "Victory"
  | "ILoveYou";

// 识别结果
export interface RecognitionResults {
  gesture: GestureRecognizerResult | null;
  face: FaceLandmarkerResult | null;
  pose: PoseLandmarkerResult | null;
}

// 模型启用状态
export interface ModelEnableState {
  gesture: boolean;
  face: boolean;
  pose: boolean;
}

// 手掌信息
export interface HandInfo {
  landmarks: NormalizedLandmark[];
  gesture: GestureName;
  handedness: "Left" | "Right";
  palmCenter: { x: number; y: number };
  openness: number; // 0-1 手掌张开程度
}

// 特效类型
export type EffectType = "lottie" | "particle" | "trail" | "custom";

// 特效触发条件
export interface EffectTrigger {
  gesture?: GestureName;
  minOpenness?: number; // 最小张开程度
  custom?: (results: RecognitionResults) => boolean;
}

// 特效配置基类
export interface BaseEffectConfig {
  id: string;
  type: EffectType;
  trigger: EffectTrigger;
  follow: boolean; // 是否跟随手/脸
  position: "hand" | "face" | "fixed";
  offset?: { x: number; y: number };
  scale?: number;
}

// Lottie 特效配置
export interface LottieEffectConfig extends BaseEffectConfig {
  type: "lottie";
  asset: string; // JSON 路径
  loop?: boolean;
  controlByOpenness?: boolean; // 手掌张开程度控制动画进度
}

// 粒子特效配置
export interface ParticleEffectConfig extends BaseEffectConfig {
  type: "particle";
  preset: "fireworks" | "sparkle" | "hearts" | "custom";
  particleCount?: number;
  duration?: number;
}

// 联合类型
export type EffectConfig = LottieEffectConfig | ParticleEffectConfig;

// 特效实例状态
export interface EffectInstance {
  config: EffectConfig;
  active: boolean;
  startTime: number;
  position: { x: number; y: number };
  progress: number; // 0-1
}

// re-export mediapipe types
export type {
  GestureRecognizerResult,
  FaceLandmarkerResult,
  PoseLandmarkerResult,
  NormalizedLandmark,
};
