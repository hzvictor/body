"use client";

import { useEffect, useRef, useCallback } from "react";
import { useCamera } from "../hooks/useCamera";
import type { Recognizers } from "../hooks/useRecognizers";
import type { ModelEnableState, HandInfo, RecognitionResults } from "../types";
import { drawHand, drawFace, drawPose } from "../drawing";
import { extractHandInfo } from "../utils/landmarks";
import { getEffectManager } from "../effects";
import { StatusBar } from "./StatusBar";

interface VideoCanvasProps {
  recognizers: Recognizers;
  recognizersReady: boolean;
  enableState: ModelEnableState;
}

export function VideoCanvas({
  recognizers,
  recognizersReady,
  enableState,
}: VideoCanvasProps) {
  const { videoRef, isReady: cameraReady, error: cameraError } = useCamera();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const lastVideoTimeRef = useRef(-1);
  const animationIdRef = useRef<number | null>(null);
  const statusRef = useRef("初始化中...");
  const effectManagerRef = useRef(getEffectManager());
  const effectsLoadedRef = useRef(false);

  // 状态消息
  const getStatusMessage = useCallback(() => {
    if (cameraError) return cameraError;
    if (!cameraReady) return "请求摄像头权限中...";
    if (!recognizersReady) return "加载识别模型中...";
    return statusRef.current;
  }, [cameraReady, cameraError, recognizersReady]);

  // 加载特效
  useEffect(() => {
    if (effectsLoadedRef.current) return;
    effectsLoadedRef.current = true;

    effectManagerRef.current.preload().catch((err) => {
      console.warn("特效加载失败:", err);
    });

    return () => {
      effectManagerRef.current.destroy();
    };
  }, []);

  // 渲染循环
  useEffect(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let consecutiveErrors = 0;

    const loop = () => {
      // 检查是否准备就绪
      if (!cameraReady || !recognizersReady) {
        animationIdRef.current = requestAnimationFrame(loop);
        return;
      }

      // 检查视频状态
      if (video.readyState < 2 || video.paused || video.ended) {
        animationIdRef.current = requestAnimationFrame(loop);
        return;
      }

      // 检查视频尺寸
      if (!video.videoWidth || !video.videoHeight) {
        animationIdRef.current = requestAnimationFrame(loop);
        return;
      }

      // 跳过重复帧
      if (lastVideoTimeRef.current === video.currentTime) {
        animationIdRef.current = requestAnimationFrame(loop);
        return;
      }
      lastVideoTimeRef.current = video.currentTime;

      try {
        const width = video.videoWidth;
        const height = video.videoHeight;
        if (canvas.width !== width) canvas.width = width;
        if (canvas.height !== height) canvas.height = height;

        const now = performance.now();

        // 执行识别
        const results: RecognitionResults = {
          gesture:
            enableState.gesture && recognizers.gesture
              ? recognizers.gesture.recognizeForVideo(video, now)
              : null,
          face:
            enableState.face && recognizers.face
              ? recognizers.face.detectForVideo(video, now)
              : null,
          pose:
            enableState.pose && recognizers.pose
              ? recognizers.pose.detectForVideo(video, now)
              : null,
        };

        // 提取手部信息
        const hands: HandInfo[] = [];
        if (results.gesture?.landmarks) {
          results.gesture.landmarks.forEach((landmarks, idx) => {
            const gestureName =
              results.gesture?.gestures?.[idx]?.[0]?.categoryName || "None";
            const handedness =
              results.gesture?.handedness?.[idx]?.[0]?.categoryName || "Right";
            hands.push(extractHandInfo(landmarks, gestureName, handedness));
          });
        }

        // 清空并绘制视频
        ctx.save();
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(video, 0, 0, width, height);

        // 绘制骨架
        results.gesture?.landmarks.forEach((landmarks) =>
          drawHand(landmarks, ctx, width, height)
        );
        results.face?.faceLandmarks.forEach((landmarks) =>
          drawFace(landmarks, ctx, width, height)
        );
        results.pose?.landmarks.forEach((landmarks) =>
          drawPose(landmarks, ctx, width, height)
        );

        // 更新并绘制特效
        effectManagerRef.current.update(hands, width, height);
        effectManagerRef.current.render(ctx);

        ctx.restore();

        // 更新状态消息
        const lines: string[] = [];
        if (results.gesture?.landmarks?.length) {
          const gestures = results.gesture.gestures.map((gestureList, idx) => {
            const gestureName = gestureList?.[0]?.categoryName || "Unknown";
            const handLabel =
              results.gesture?.handedness?.[idx]?.[0]?.categoryName ||
              `Hand ${idx + 1}`;
            return `${handLabel}: ${gestureName}`;
          });
          if (gestures.length) lines.push(`手势：${gestures.join(" | ")}`);
        }
        if (results.face?.faceLandmarks?.length) {
          lines.push(`人脸：${results.face.faceLandmarks.length} 个`);
        }
        if (results.pose?.landmarks?.length) {
          lines.push(`身体：${results.pose.landmarks.length} 个`);
        }
        statusRef.current =
          lines.join(" · ") || "把手掌/人脸/身体对准摄像头，就能看到骨架连线";

        consecutiveErrors = 0;
      } catch (error) {
        console.error("识别失败", error);
        consecutiveErrors += 1;
        if (consecutiveErrors > 20) {
          statusRef.current = "推理多次失败，请刷新页面";
          return;
        }
      }

      animationIdRef.current = requestAnimationFrame(loop);
    };

    animationIdRef.current = requestAnimationFrame(loop);

    return () => {
      if (animationIdRef.current) {
        cancelAnimationFrame(animationIdRef.current);
      }
    };
  }, [cameraReady, recognizersReady, recognizers, enableState, videoRef]);

  return (
    <div
      className="relative w-full max-w-5xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl"
      style={{ aspectRatio: "16 / 9", minHeight: "480px" }}
    >
      <video
        ref={videoRef}
        className="absolute inset-0 h-full w-full object-cover"
        playsInline
        muted
      />
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full object-cover pointer-events-none"
      />
      <StatusBar message={getStatusMessage()} />
    </div>
  );
}
