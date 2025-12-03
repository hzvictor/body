"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { CAMERA_CONFIG } from "../config/models";

export type CameraStatus =
  | "idle"
  | "requesting"
  | "active"
  | "error"
  | "ended";

export interface UseCameraReturn {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  stream: MediaStream | null;
  status: CameraStatus;
  error: string | null;
  isReady: boolean;
  restart: () => Promise<void>;
}

export function useCamera(): UseCameraReturn {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [status, setStatus] = useState<CameraStatus>("idle");
  const [error, setError] = useState<string | null>(null);

  const startCamera = useCallback(async () => {
    const video = videoRef.current;
    if (!video) return;

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      setStatus("error");
      setError("浏览器不支持摄像头访问，请在 https 或 localhost 打开");
      return;
    }

    setStatus("requesting");
    setError(null);

    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia(CAMERA_CONFIG);
      setStream(mediaStream);
      video.srcObject = mediaStream;

      // 先调用 play，再等待数据加载
      const playPromise = video.play();

      // 等待视频可播放
      await new Promise<void>((resolve, reject) => {
        let resolved = false;
        const cleanup = () => {
          video.onloadeddata = null;
          video.onerror = null;
          video.oncanplay = null;
        };

        const done = () => {
          if (resolved) return;
          resolved = true;
          cleanup();
          resolve();
        };

        // 已经准备好
        if (video.readyState >= 2) {
          done();
          return;
        }

        video.onloadeddata = done;
        video.oncanplay = done;

        video.onerror = () => {
          cleanup();
          reject(new Error("视频流加载失败"));
        };

        setTimeout(() => {
          // 超时但如果视频已经在播放，认为成功
          if (video.readyState >= 2 || !video.paused) {
            done();
          } else {
            cleanup();
            reject(new Error("视频流加载超时"));
          }
        }, 10000);
      });

      await playPromise;
      setStatus("active");
    } catch (err) {
      console.error("无法开启摄像头", err);
      setStatus("error");
      setError(
        err instanceof Error
          ? err.message
          : "无法开启摄像头，请检查权限、设备或浏览器设置"
      );
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      setStream(null);
    }
    setStatus("idle");
  }, [stream]);

  const restart = useCallback(async () => {
    stopCamera();
    await startCamera();
  }, [stopCamera, startCamera]);

  // 初始化
  useEffect(() => {
    startCamera();

    return () => {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 监听流状态
  useEffect(() => {
    if (!stream) return;

    const checkStreamStatus = () => {
      const ended = stream
        .getVideoTracks()
        .some((track) => track.readyState === "ended");
      if (ended) {
        setStatus("ended");
        setError("摄像头流已结束或被占用");
      }
    };

    const interval = setInterval(checkStreamStatus, 1000);
    return () => clearInterval(interval);
  }, [stream]);

  return {
    videoRef,
    stream,
    status,
    error,
    isReady: status === "active",
    restart,
  };
}
