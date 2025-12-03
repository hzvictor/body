import lottie, { type AnimationItem } from "lottie-web";
import type { LottieEffectConfig } from "../types";

export type PlayDirection = "forward" | "backward" | "none";

export interface LottieEffectInstance {
  config: LottieEffectConfig;
  animation: AnimationItem | null;
  container: HTMLDivElement;
  canvas: HTMLCanvasElement | null;
  loaded: boolean;
  currentDirection: PlayDirection;
  currentFrame: number;
}

export class LottieEffect {
  private instance: LottieEffectInstance | null = null;
  private size = 150;

  constructor(private config: LottieEffectConfig) {
    this.size = (config.scale || 1) * 100;
  }

  async load(): Promise<void> {
    // 创建隐藏的容器
    const container = document.createElement("div");
    container.style.width = `${this.size}px`;
    container.style.height = `${this.size}px`;
    container.style.position = "fixed";
    container.style.left = "-9999px";
    container.style.top = "-9999px";
    container.style.pointerEvents = "none";
    document.body.appendChild(container);

    return new Promise((resolve, reject) => {
      const animation = lottie.loadAnimation({
        container,
        renderer: "canvas",
        loop: false,
        autoplay: false,
        path: this.config.asset,
      });

      animation.addEventListener("DOMLoaded", () => {
        const canvas = container.querySelector("canvas");

        this.instance = {
          config: this.config,
          animation,
          container,
          canvas,
          loaded: true,
          currentDirection: "none",
          currentFrame: 0,
        };

        // 初始停在第 0 帧
        animation.goToAndStop(0, true);

        console.log(`特效 ${this.config.id} 加载成功，总帧数: ${animation.totalFrames}`);
        resolve();
      });

      animation.addEventListener("error", (err) => {
        console.error(`加载 Lottie 动画失败: ${this.config.asset}`, err);
        reject(new Error(`加载 Lottie 动画失败: ${this.config.asset}`));
      });

      setTimeout(() => {
        if (!this.instance?.loaded) {
          reject(new Error(`加载 Lottie 动画超时: ${this.config.asset}`));
        }
      }, 10000);
    });
  }

  // 设置播放方向
  setDirection(direction: PlayDirection): void {
    if (!this.instance?.animation) return;

    const anim = this.instance.animation;
    const prevDirection = this.instance.currentDirection;

    if (direction === prevDirection) return;

    this.instance.currentDirection = direction;

    if (direction === "forward") {
      // 正向播放（2倍速）
      anim.setSpeed(2.5);
      anim.setDirection(1);
      anim.play();
    } else if (direction === "backward") {
      // 反向播放（3倍速，回收更快）
      anim.setSpeed(3);
      anim.setDirection(-1);
      anim.play();
    } else {
      // 暂停
      anim.pause();
    }
  }

  // 获取当前帧进度 (0-1)
  getProgress(): number {
    if (!this.instance?.animation) return 0;
    return this.instance.animation.currentFrame / this.instance.animation.totalFrames;
  }

  // 绘制到主 canvas 的指定位置
  render(mainCtx: CanvasRenderingContext2D, x: number, y: number): void {
    if (!this.instance?.loaded || !this.instance.canvas) return;

    try {
      mainCtx.drawImage(this.instance.canvas, x, y, this.size, this.size);
    } catch (err) {
      // 忽略绘制错误
    }
  }

  getSize(): number {
    return this.size;
  }

  isLoaded(): boolean {
    return this.instance?.loaded ?? false;
  }

  destroy(): void {
    if (this.instance?.animation) {
      this.instance.animation.destroy();
    }
    if (this.instance?.container) {
      this.instance.container.remove();
    }
    this.instance = null;
  }
}
