import type { LottieEffectConfig } from "../types";

// 花朵特效配置（特殊处理：张开播放，握拳倒放）
export const flowerEffect: LottieEffectConfig = {
  id: "flower-bloom",
  type: "lottie",
  trigger: { gesture: "Open_Palm" },
  asset: "/effects/flower.json",
  follow: false,  // 不跟随手掌
  position: "fixed",  // 固定位置
  loop: false,
  scale: 2,
};

// 手势 → 特效映射配置（用于其他特效）
export const gestureEffects: Record<string, LottieEffectConfig> = {
  // 后续可以添加更多
  // Victory: {
  //   id: "peace-sparkle",
  //   type: "lottie",
  //   trigger: { gesture: "Victory" },
  //   asset: "/effects/sparkle.json",
  //   follow: true,
  //   position: "hand",
  //   loop: true,
  // },
};

// 获取手势对应的特效配置
export function getEffectForGesture(gesture: string): LottieEffectConfig | null {
  return gestureEffects[gesture] || null;
}
