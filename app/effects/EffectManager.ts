import { LottieEffect } from "./LottieEffect";
import { gestureEffects, getEffectForGesture } from "../config/effects";
import type { HandInfo, GestureName } from "../types";

export class EffectManager {
  private effects: Map<string, LottieEffect> = new Map();
  private activeEffects: Set<string> = new Set();
  private loaded = false;

  // 预加载所有特效
  async preload(): Promise<void> {
    const loadPromises: Promise<void>[] = [];

    for (const [gesture, config] of Object.entries(gestureEffects)) {
      const effect = new LottieEffect(config);
      this.effects.set(gesture, effect);
      loadPromises.push(
        effect.load().catch((err) => {
          console.warn(`特效 ${gesture} 加载失败:`, err);
        })
      );
    }

    await Promise.all(loadPromises);
    this.loaded = true;
    console.log("特效系统加载完成");
  }

  // 根据手势更新特效状态
  update(hands: HandInfo[], canvasWidth: number, canvasHeight: number): void {
    if (!this.loaded) return;

    // 收集当前检测到的所有手势
    const currentGestures = new Set<GestureName>();
    hands.forEach((hand) => {
      if (hand.gesture !== "None") {
        currentGestures.add(hand.gesture);
      }
    });

    // 停用不再匹配的特效
    for (const activeGesture of this.activeEffects) {
      if (!currentGestures.has(activeGesture as GestureName)) {
        const effect = this.effects.get(activeGesture);
        if (effect) {
          effect.stop();
        }
        this.activeEffects.delete(activeGesture);
      }
    }

    // 激活/更新匹配的特效
    for (const hand of hands) {
      const config = getEffectForGesture(hand.gesture);
      if (!config) continue;

      const effect = this.effects.get(hand.gesture);
      if (!effect) continue;

      // 激活特效
      if (!this.activeEffects.has(hand.gesture)) {
        effect.play();
        this.activeEffects.add(hand.gesture);
      }

      // 更新位置（转换为画布坐标）
      if (config.follow) {
        effect.updatePosition(
          hand.palmCenter.x * canvasWidth,
          hand.palmCenter.y * canvasHeight
        );
      }

      // 如果配置了用张开程度控制，更新进度
      if (config.controlByOpenness) {
        effect.setProgress(hand.openness);
      }
    }
  }

  // 渲染所有激活的特效
  render(ctx: CanvasRenderingContext2D): void {
    if (!this.loaded) return;

    for (const gesture of this.activeEffects) {
      const effect = this.effects.get(gesture);
      if (effect) {
        effect.render(ctx);
      }
    }
  }

  // 销毁
  destroy(): void {
    for (const effect of this.effects.values()) {
      effect.destroy();
    }
    this.effects.clear();
    this.activeEffects.clear();
  }
}

// 单例
let effectManagerInstance: EffectManager | null = null;

export function getEffectManager(): EffectManager {
  if (!effectManagerInstance) {
    effectManagerInstance = new EffectManager();
  }
  return effectManagerInstance;
}
