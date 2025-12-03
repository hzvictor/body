import type { LottieEffectConfig } from "../types";

// 手势 → 特效映射配置
// 后续添加新动画只需在这里配置
export const gestureEffects: Record<string, LottieEffectConfig> = {
  Open_Palm: {
    id: "flower-bloom",
    type: "lottie",
    trigger: { gesture: "Open_Palm" },
    asset: "/effects/flower.json",
    follow: true,
    position: "hand",
    controlByOpenness: true, // 手掌张开程度控制花开程度
    loop: false,
    scale: 1.5,
    offset: { x: 0, y: -30 },
  },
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
  // Thumb_Up: {
  //   id: "like-effect",
  //   type: "lottie",
  //   trigger: { gesture: "Thumb_Up" },
  //   asset: "/effects/like.json",
  //   follow: true,
  //   position: "hand",
  // },
};

// 获取手势对应的特效配置
export function getEffectForGesture(gesture: string): LottieEffectConfig | null {
  return gestureEffects[gesture] || null;
}
