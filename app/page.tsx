"use client";

import { useEffect, useRef, useState } from "react";
import {
  FilesetResolver,
  GestureRecognizer,
  type GestureRecognizerResult,
  HandLandmarker,
  FaceLandmarker,
  type FaceLandmarkerResult,
  PoseLandmarker,
  type PoseLandmarkerResult,
  type NormalizedLandmark,
} from "@mediapipe/tasks-vision";

const TASKS_CDN =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304";
const GESTURE_MODEL =
  "https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task";
const LOCAL_MODEL = "/gesture_recognizer.task";
const FACE_MODEL =
  "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";
const LOCAL_FACE_MODEL = "/face_landmarker.task";
const POSE_MODEL =
  "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task";
const LOCAL_POSE_MODEL = "/pose_landmarker.task";
const LOCAL_WASM = "/mediapipe/wasm";
const MODEL_FALLBACKS = [
  LOCAL_MODEL, // 优先本地 public/gesture_recognizer.task
  GESTURE_MODEL,
];
const FACE_MODEL_FALLBACKS = [LOCAL_FACE_MODEL, FACE_MODEL];
const POSE_MODEL_FALLBACKS = [LOCAL_POSE_MODEL, POSE_MODEL];

export default function Home() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState("请求摄像头权限中...");
  const [enableGesture, setEnableGesture] = useState<boolean>(true);
  const [enableFace, setEnableFace] = useState<boolean>(true);
  const [enablePose, setEnablePose] = useState<boolean>(false);

  // 仅在客户端读取/写入本地存储，避免 SSR 与客户端初始渲染不一致导致 Hydration 报错。
  useEffect(() => {
    if (typeof localStorage === "undefined") return;
    const savedGesture = localStorage.getItem("ccq-enable-gesture");
    const savedFace = localStorage.getItem("ccq-enable-face");
    const savedPose = localStorage.getItem("ccq-enable-pose");
    if (savedGesture !== null) setEnableGesture(savedGesture === "true");
    if (savedFace !== null) setEnableFace(savedFace === "true");
    if (savedPose !== null) setEnablePose(savedPose === "true");
  }, []);

  useEffect(() => {
    if (typeof localStorage === "undefined") return;
    localStorage.setItem("ccq-enable-gesture", String(enableGesture));
  }, [enableGesture]);
  useEffect(() => {
    if (typeof localStorage === "undefined") return;
    localStorage.setItem("ccq-enable-face", String(enableFace));
  }, [enableFace]);
  useEffect(() => {
    if (typeof localStorage === "undefined") return;
    localStorage.setItem("ccq-enable-pose", String(enablePose));
  }, [enablePose]);

  const gestureEnabledRef = useRef(enableGesture);
  const faceEnabledRef = useRef(enableFace);
  const poseEnabledRef = useRef(enablePose);

  useEffect(() => {
    gestureEnabledRef.current = enableGesture;
  }, [enableGesture]);
  useEffect(() => {
    faceEnabledRef.current = enableFace;
  }, [enableFace]);
  useEffect(() => {
    poseEnabledRef.current = enablePose;
  }, [enablePose]);

  useEffect(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    let recognizer: GestureRecognizer | null = null;
    let faceLandmarker: FaceLandmarker | null = null;
    let poseLandmarker: PoseLandmarker | null = null;
    let animationId: number | null = null;
    let stream: MediaStream | null = null;
    let lastVideoTime = -1;
    let recognizeErrorShown = false;
    let consecutiveErrors = 0;
    let gestureErrors = 0;
    let faceErrors = 0;
    let poseErrors = 0;

    const updateStatus = (next: string) => {
      setStatus((prev) => (prev === next ? prev : next));
    };

    const drawHand = (
      landmarks: NormalizedLandmark[],
      ctx: CanvasRenderingContext2D,
      width: number,
      height: number,
    ) => {
      ctx.strokeStyle = "rgba(59, 130, 246, 0.9)";
      ctx.lineWidth = 3;
      HandLandmarker.HAND_CONNECTIONS.forEach((connection) => {
        const start =
          (connection as { start?: number; end?: number }).start ?? (connection as number[])[0];
        const end =
          (connection as { start?: number; end?: number }).end ?? (connection as number[])[1];
        const from = landmarks[start];
        const to = landmarks[end];
        if (!from || !to) return;
        ctx.beginPath();
        ctx.moveTo(from.x * width, from.y * height);
        ctx.lineTo(to.x * width, to.y * height);
        ctx.stroke();
      });

      ctx.fillStyle = "#22c55e";
      landmarks.forEach((landmark) => {
        ctx.beginPath();
        ctx.arc(landmark.x * width, landmark.y * height, 5, 0, Math.PI * 2);
        ctx.fill();
      });
    };

    const drawPose = (
      landmarks: NormalizedLandmark[],
      ctx: CanvasRenderingContext2D,
      width: number,
      height: number,
    ) => {
      ctx.strokeStyle = "rgba(249, 115, 22, 0.8)";
      ctx.lineWidth = 2;
      PoseLandmarker.POSE_CONNECTIONS.forEach((connection) => {
        const start =
          (connection as { start?: number; end?: number }).start ?? (connection as number[])[0];
        const end =
          (connection as { start?: number; end?: number }).end ?? (connection as number[])[1];
        const from = landmarks[start];
        const to = landmarks[end];
        if (!from || !to) return;
        ctx.beginPath();
        ctx.moveTo(from.x * width, from.y * height);
        ctx.lineTo(to.x * width, to.y * height);
        ctx.stroke();
      });

      ctx.fillStyle = "rgba(249, 115, 22, 0.9)";
      landmarks.forEach((landmark) => {
        ctx.beginPath();
        ctx.arc(landmark.x * width, landmark.y * height, 4, 0, Math.PI * 2);
        ctx.fill();
      });
    };

    const drawFace = (
      landmarks: NormalizedLandmark[],
      ctx: CanvasRenderingContext2D,
      width: number,
      height: number,
    ) => {
      const drawConnections = (connections: Array<{ start: number; end: number } | number[]>) => {
        connections.forEach((connection) => {
          const start =
            (connection as { start?: number; end?: number }).start ??
            (connection as number[])[0];
          const end =
            (connection as { start?: number; end?: number }).end ?? (connection as number[])[1];
          const from = landmarks[start];
          const to = landmarks[end];
          if (!from || !to) return;
          ctx.beginPath();
          ctx.moveTo(from.x * width, from.y * height);
          ctx.lineTo(to.x * width, to.y * height);
          ctx.stroke();
        });
      };

      ctx.lineWidth = 1.2;
      ctx.strokeStyle = "rgba(34,197,94,0.7)";
      drawConnections(FaceLandmarker.FACE_LANDMARKS_FACE_OVAL);

      ctx.strokeStyle = "rgba(59,130,246,0.6)";
      drawConnections(FaceLandmarker.FACE_LANDMARKS_LEFT_EYE);
      drawConnections(FaceLandmarker.FACE_LANDMARKS_RIGHT_EYE);
      drawConnections(FaceLandmarker.FACE_LANDMARKS_LEFT_EYEBROW);
      drawConnections(FaceLandmarker.FACE_LANDMARKS_RIGHT_EYEBROW);

      ctx.strokeStyle = "rgba(14,165,233,0.7)";
      drawConnections(FaceLandmarker.FACE_LANDMARKS_LEFT_IRIS);
      drawConnections(FaceLandmarker.FACE_LANDMARKS_RIGHT_IRIS);

      ctx.strokeStyle = "rgba(244,114,182,0.6)";
      drawConnections(FaceLandmarker.FACE_LANDMARKS_LIPS);

      ctx.strokeStyle = "rgba(148,163,184,0.4)";
      drawConnections(FaceLandmarker.FACE_LANDMARKS_CONTOURS);
    };

    const onResults = (
      gestureResult: GestureRecognizerResult | null,
      faceResult: FaceLandmarkerResult | null,
      poseResult: PoseLandmarkerResult | null,
    ) => {
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const width = video.videoWidth || canvas.width || 640;
      const height = video.videoHeight || canvas.height || 480;
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;

      ctx.save();
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(video, 0, 0, width, height);

      gestureResult?.landmarks.forEach((landmarks) => drawHand(landmarks, ctx, width, height));
      faceResult?.faceLandmarks.forEach((landmarks) => drawFace(landmarks, ctx, width, height));
      poseResult?.landmarks.forEach((landmarks) => drawPose(landmarks, ctx, width, height));
      ctx.restore();

      const lines: string[] = [];
      if (gestureResult?.landmarks.length) {
        const gestures = gestureResult.gestures.map((gestureList, idx) => {
          const gestureName = gestureList?.[0]?.categoryName || "Unknown";
          const handLabel =
            gestureResult.handedness?.[idx]?.[0]?.categoryName || `Hand ${idx + 1}`;
          return `${handLabel}: ${gestureName}`;
        });
        if (gestures.length) lines.push(`手势：${gestures.join(" | ")}`);
      }
      if (faceResult?.faceLandmarks?.length) {
        lines.push(`人脸：${faceResult.faceLandmarks.length} 个`);
      }
      if (poseResult?.landmarks?.length) {
        lines.push(`身体：${poseResult.landmarks.length} 个`);
      }
      updateStatus(lines.join(" · ") || "把手掌/人脸/身体对准摄像头，就能看到骨架连线");
    };

    const startCamera = async () => {
      if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
        updateStatus("浏览器不支持摄像头访问，请在 https 或 localhost 打开");
        return null;
      }
      try {
        const streamLocal = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user", width: 1280, height: 720 },
        });
        stream = streamLocal;
        video.srcObject = streamLocal;

        // 等待视频可播放
        const ensureReady = () =>
          new Promise<void>((resolve, reject) => {
            const cleanup = () => {
              video.onloadeddata = null;
              video.onerror = null;
            };
            if (video.readyState >= 2) {
              resolve();
              return;
            }
            video.onloadeddata = () => {
              cleanup();
              resolve();
            };
            video.onerror = () => {
              cleanup();
              reject(new Error("视频流加载失败"));
            };
            setTimeout(() => {
              cleanup();
              reject(new Error("视频流加载超时"));
            }, 8000);
          });

        await video.play();
        await ensureReady();
        return streamLocal;
      } catch (error) {
        console.error("无法开启摄像头", error);
        updateStatus("无法开启摄像头，请检查权限、设备或浏览器设置");
        return null;
      }
    };

    const loop = () => {
      if (!recognizer || !video.srcObject) {
        animationId = requestAnimationFrame(loop);
        return;
      }
      const ended =
        stream?.getVideoTracks().some((track) => track.readyState === "ended") ?? false;
      if (ended) {
        updateStatus("摄像头流已结束或被占用，请刷新页面或重新授权");
        return;
      }
      if (video.readyState < 2 || video.paused || video.ended) {
        animationId = requestAnimationFrame(loop);
        return;
      }
      // 视频尺寸未就绪时跳过，避免抛错
      if (!video.videoWidth || !video.videoHeight) {
        animationId = requestAnimationFrame(loop);
        return;
      }
      if (lastVideoTime === video.currentTime) {
        animationId = requestAnimationFrame(loop);
        return;
      }
      lastVideoTime = video.currentTime;
      try {
        const now = performance.now();
        let gestureResult: GestureRecognizerResult | null = null;
        let faceResult: FaceLandmarkerResult | null = null;
        let poseResult: PoseLandmarkerResult | null = null;

        if (gestureEnabledRef.current && recognizer) {
          try {
            gestureResult = recognizer.recognizeForVideo(video, now);
            gestureErrors = 0;
          } catch (err) {
            gestureErrors += 1;
            if (gestureErrors < 3) {
              console.error("手势推理失败", err);
            }
          }
        }

        if (faceEnabledRef.current && faceLandmarker) {
          try {
            faceResult = faceLandmarker.detectForVideo(video, now);
            faceErrors = 0;
          } catch (err) {
            faceErrors += 1;
            if (faceErrors < 3) {
              console.error("人脸推理失败", err);
            }
          }
        }

        if (poseEnabledRef.current && poseLandmarker) {
          try {
            poseResult = poseLandmarker.detectForVideo(video, now);
            poseErrors = 0;
          } catch (err) {
            poseErrors += 1;
            if (poseErrors < 3) {
              console.error("身体推理失败", err);
            }
          }
        }

        onResults(gestureResult, faceResult, poseResult);
        consecutiveErrors = 0;
      } catch (error) {
        console.error("Gesture recognize failed", error);
        if (!recognizeErrorShown) {
          recognizeErrorShown = true;
          const msg =
            error instanceof Error
              ? error.message
              : typeof error === "string"
                ? error
                : "推理失败";
          updateStatus(`推理失败：${msg}，请确认摄像头画面正常或刷新重试`);
        }
        consecutiveErrors += 1;
        if (consecutiveErrors > 20) {
          updateStatus("推理多次失败，停止尝试。刷新页面或检查摄像头/网络。");
          return;
        }
      }
      animationId = requestAnimationFrame(loop);
    };

    const setup = async () => {
      try {
        updateStatus("正在请求摄像头权限...");
        const cam = await startCamera();
        if (!cam) {
          updateStatus("摄像头不可用，确认权限或在 https/localhost 打开");
          return;
        }
        updateStatus("加载模型（手势 / 人脸 / 身体）...");
        // 优先使用本地 wasm，无法访问再回退到 CDN
        let vision;
        try {
          vision = await FilesetResolver.forVisionTasks(LOCAL_WASM);
        } catch (err) {
          console.warn("本地 wasm 加载失败，回退到 CDN", err);
          vision = await FilesetResolver.forVisionTasks(`${TASKS_CDN}/wasm`);
        }
        const loadGesture = async () => {
          for (const modelPath of MODEL_FALLBACKS) {
            try {
              return await GestureRecognizer.createFromOptions(vision, {
                baseOptions: { modelAssetPath: modelPath },
                runningMode: "VIDEO",
                numHands: 2,
              });
            } catch (error) {
              console.error(`Gesture model load failed: ${modelPath}`, error);
            }
          }
          return null;
        };

        const loadFace = async () => {
          for (const modelPath of FACE_MODEL_FALLBACKS) {
            try {
              return await FaceLandmarker.createFromOptions(vision, {
                baseOptions: { modelAssetPath: modelPath },
                runningMode: "VIDEO",
                numFaces: 1,
                minFaceDetectionConfidence: 0.5,
                minFacePresenceConfidence: 0.5,
                minTrackingConfidence: 0.5,
              });
            } catch (error) {
              console.error(`Face model load failed: ${modelPath}`, error);
            }
          }
          return null;
        };

        const loadPose = async () => {
          for (const modelPath of POSE_MODEL_FALLBACKS) {
            try {
              return await PoseLandmarker.createFromOptions(vision, {
                baseOptions: { modelAssetPath: modelPath },
                runningMode: "VIDEO",
                numPoses: 1,
                minPoseDetectionConfidence: 0.5,
                minPosePresenceConfidence: 0.5,
                minTrackingConfidence: 0.5,
              });
            } catch (error) {
              console.error(`Pose model load failed: ${modelPath}`, error);
            }
          }
          return null;
        };

        const [gestureLoaded, faceLoaded, poseLoaded] = await Promise.all([
          loadGesture(),
          loadFace(),
          loadPose(),
        ]);

        recognizer = gestureLoaded;
        faceLandmarker = faceLoaded;
        poseLandmarker = poseLoaded;

        const missing: string[] = [];
        if (!recognizer) missing.push("手势");
        if (!faceLandmarker) missing.push("人脸");
        if (!poseLandmarker) missing.push("身体");

        if (missing.length) {
          updateStatus(
            `模型加载失败：${missing.join(
              " / ",
            )}。请检查网络或在 public 放置对应 .task 文件（gesture/face/pose）。`,
          );
          return;
        }

        updateStatus("摄像头已开启，举起手/脸/身体试试");
        loop();
      } catch (error) {
        console.error("init failed", error);
        updateStatus("初始化失败，请检查摄像头权限或网络");
      }
    };

    setup();

    return () => {
      if (animationId) cancelAnimationFrame(animationId);
      recognizer?.close();
      faceLandmarker?.close();
      poseLandmarker?.close();
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  return (
    <main className="mx-auto flex min-h-screen max-w-6xl flex-col items-center gap-12 bg-slate-100 px-6 py-14 text-slate-900">
      <div className="space-y-3 text-center">
        <p className="text-sm font-semibold text-blue-600">CCQ</p>
        <h1 className="text-4xl font-semibold">
          CCQ 手势识别网站
        </h1>
        <p className="text-base text-slate-600">
          基于 @mediapipe/tasks-vision GestureRecognizer，授权摄像头即可看到骨架连线与手势标签。
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-4 rounded-2xl border border-slate-200 bg-white px-5 py-4 text-sm font-medium text-slate-700 shadow-sm">
        <span className="text-xs uppercase tracking-wide text-slate-500">模型开关</span>
        <button
          onClick={() => setEnableGesture((v) => !v)}
          className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
            enableGesture ? "bg-blue-600 text-white" : "bg-slate-200 text-slate-700"
          }`}
        >
          手势 {enableGesture ? "开" : "关"}
        </button>
        <button
          onClick={() => setEnableFace((v) => !v)}
          className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
            enableFace ? "bg-emerald-600 text-white" : "bg-slate-200 text-slate-700"
          }`}
        >
          人脸 {enableFace ? "开" : "关"}
        </button>
        <button
          onClick={() => setEnablePose((v) => !v)}
          className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
            enablePose ? "bg-orange-500 text-white" : "bg-slate-200 text-slate-700"
          }`}
        >
          身体 {enablePose ? "开" : "关"}
        </button>
      </div>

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
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent px-5 py-4 text-sm font-medium text-white">
          {status}
        </div>
      </div>

      <div className="flex max-w-3xl flex-col items-start gap-2 rounded-xl border border-dashed border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 shadow-sm">
        <span>如何运作：</span>
        <ol className="list-decimal space-y-1 pl-5">
          <li>浏览器弹出权限后允许访问摄像头。</li>
          <li>抬起手掌、脸或身体，骨架连线会实时绘制在画面上。</li>
          <li>底部状态会显示识别到的手势（Open_Palm 等）、人脸数量、身体数量。</li>
          <li>可用上方开关控制手势/人脸/身体模型；未启用的模型不会运行推理。</li>
          <li>如果没有检测到，尝试把手/脸/身体移近、保证光线，或在 https/localhost 下打开页面。</li>
        </ol>
      </div>
    </main>
  );
}
