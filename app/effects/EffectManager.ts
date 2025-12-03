import { LottieEffect, type PlayDirection } from "./LottieEffect";
import { flowerEffect } from "../config/effects";
import type { HandInfo } from "../types";

const FLOWER_COUNT = 10;

export class EffectManager {
  private flowers: LottieEffect[] = [];
  private loaded = false;

  // 预加载特效
  async preload(): Promise<void> {
    try {
      const loadPromises: Promise<void>[] = [];

      for (let i = 0; i < FLOWER_COUNT; i++) {
        const flower = new LottieEffect({
          ...flowerEffect,
          id: `flower-${i}`,
          scale: 2, // 2倍大小
        });
        this.flowers.push(flower);
        loadPromises.push(flower.load());
      }

      await Promise.all(loadPromises);
      this.loaded = true;
      console.log(`特效系统加载完成，共 ${FLOWER_COUNT} 朵花`);
    } catch (err) {
      console.warn("花朵特效加载失败:", err);
    }
  }

  // 根据手势更新特效状态
  update(hands: HandInfo[]): void {
    if (!this.loaded) return;

    // 检查手势
    let hasOpenPalm = false;
    let hasClosedFist = false;

    for (const hand of hands) {
      if (hand.gesture === "Open_Palm") {
        hasOpenPalm = true;
      } else if (hand.gesture === "Closed_Fist") {
        hasClosedFist = true;
      }
    }

    // 决定播放方向
    let direction: PlayDirection = "none";

    if (hasOpenPalm) {
      direction = "forward";
    } else if (hasClosedFist) {
      direction = "backward";
    }

    // 同步更新所有花朵
    for (const flower of this.flowers) {
      flower.setDirection(direction);
    }
  }

  // 渲染特效到屏幕底部
  render(ctx: CanvasRenderingContext2D, canvasWidth: number, canvasHeight: number): void {
    if (!this.loaded || this.flowers.length === 0) return;

    const flowerSize = this.flowers[0].getSize();
    const padding = 10;
    const totalWidth = canvasWidth - padding * 2;
    const spacing = totalWidth / FLOWER_COUNT;

    // 底部位置
    const y = canvasHeight - flowerSize - padding;

    for (let i = 0; i < this.flowers.length; i++) {
      const x = padding + spacing * i + (spacing - flowerSize) / 2;
      this.flowers[i].render(ctx, x, y);
    }
  }

  destroy(): void {
    for (const flower of this.flowers) {
      flower.destroy();
    }
    this.flowers = [];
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
