import lottie, { type AnimationItem } from "lottie-web";
import type { LottieEffectConfig } from "../types";

export interface LottieEffectInstance {
  config: LottieEffectConfig;
  animation: AnimationItem | null;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  loaded: boolean;
  active: boolean;
  position: { x: number; y: number };
  progress: number;
}

export class LottieEffect {
  private instance: LottieEffectInstance | null = null;
  private size = 150;

  constructor(private config: LottieEffectConfig) {
    this.size = (config.scale || 1) * 100;
  }

  async load(): Promise<void> {
    // 创建离屏 canvas
    const canvas = document.createElement("canvas");
    canvas.width = this.size;
    canvas.height = this.size;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("无法创建 canvas context");

    // 创建容器给 lottie
    const container = document.createElement("div");
    container.style.width = `${this.size}px`;
    container.style.height = `${this.size}px`;
    container.style.position = "absolute";
    container.style.left = "-9999px";
    document.body.appendChild(container);

    return new Promise((resolve, reject) => {
      const animation = lottie.loadAnimation({
        container,
        renderer: "canvas",
        loop: this.config.loop ?? false,
        autoplay: false,
        path: this.config.asset,
        rendererSettings: {
          context: ctx,
          clearCanvas: true,
        },
      });

      animation.addEventListener("DOMLoaded", () => {
        this.instance = {
          config: this.config,
          animation,
          canvas,
          ctx,
          loaded: true,
          active: false,
          position: { x: 0, y: 0 },
          progress: 0,
        };
        resolve();
      });

      animation.addEventListener("error", () => {
        reject(new Error(`加载 Lottie 动画失败: ${this.config.asset}`));
      });
    });
  }

  // 设置动画进度 (0-1)
  setProgress(progress: number): void {
    if (!this.instance?.animation) return;
    const totalFrames = this.instance.animation.totalFrames;
    const frame = Math.floor(progress * (totalFrames - 1));
    this.instance.animation.goToAndStop(frame, true);
  }

  // 播放动画
  play(): void {
    if (!this.instance?.animation) return;
    this.instance.active = true;
    this.instance.animation.goToAndPlay(0, true);
  }

  // 停止动画
  stop(): void {
    if (!this.instance?.animation) return;
    this.instance.active = false;
    this.instance.animation.stop();
  }

  // 更新位置
  updatePosition(x: number, y: number): void {
    if (!this.instance) return;
    this.instance.position = {
      x: x + (this.config.offset?.x || 0),
      y: y + (this.config.offset?.y || 0),
    };
  }

  // 绘制到主 canvas
  render(mainCtx: CanvasRenderingContext2D): void {
    if (!this.instance?.loaded || !this.instance.active) return;

    const { canvas, position } = this.instance;
    const drawX = position.x - this.size / 2;
    const drawY = position.y - this.size / 2;

    mainCtx.drawImage(canvas, drawX, drawY, this.size, this.size);
  }

  // 检查是否激活
  isActive(): boolean {
    return this.instance?.active ?? false;
  }

  // 销毁
  destroy(): void {
    if (this.instance?.animation) {
      this.instance.animation.destroy();
    }
    this.instance = null;
  }
}
