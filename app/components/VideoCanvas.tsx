"use client";

import { useEffect, useRef, useState } from "react";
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
  const [status, setStatus] = useState("初始化中...");
  const effectManagerRef = useRef(getEffectManager());
  const effectsLoadedRef = useRef(false);
  const gestureErrorRef = useRef(0);
  const faceErrorRef = useRef(0);
  const poseErrorRef = useRef(0);

  // 计算状态消息
  const statusMessage = cameraError
    ? cameraError
    : !cameraReady
      ? "请求摄像头权限中..."
      : !recognizersReady
        ? "加载识别模型中..."
        : status;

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
        const results: RecognitionResults = { gesture: null, face: null, pose: null };

        if (enableState.gesture && recognizers.gesture) {
          try {
            results.gesture = recognizers.gesture.recognizeForVideo(video, now);
            gestureErrorRef.current = 0;
          } catch (err) {
            gestureErrorRef.current += 1;
            if (gestureErrorRef.current <= 3) {
              console.error("手势推理失败", err);
            }
          }
        }

        if (enableState.face && recognizers.face) {
          try {
            results.face = recognizers.face.detectForVideo(video, now);
            faceErrorRef.current = 0;
          } catch (err) {
            faceErrorRef.current += 1;
            if (faceErrorRef.current <= 3) {
              console.error("人脸推理失败", err);
            }
          }
        }

        if (enableState.pose && recognizers.pose) {
          try {
            results.pose = recognizers.pose.detectForVideo(video, now);
            poseErrorRef.current = 0;
          } catch (err) {
            poseErrorRef.current += 1;
            if (poseErrorRef.current <= 3) {
              console.error("身体推理失败", err);
            }
          }
        }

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

        // 更新并绘制特效（左下角）
        effectManagerRef.current.update(hands);
        effectManagerRef.current.render(ctx, width, height);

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
        const newStatus =
          lines.join(" · ") || "把手掌/人脸/身体对准摄像头，就能看到骨架连线";
        setStatus(newStatus);

        consecutiveErrors = 0;
      } catch (error) {
        console.error("识别失败", error);
        consecutiveErrors += 1;
        if (consecutiveErrors > 20) {
          setStatus("推理多次失败，请刷新页面");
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
      <StatusBar message={statusMessage} />
    </div>
  );
}
