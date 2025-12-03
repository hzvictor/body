"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import {
  FilesetResolver,
  GestureRecognizer,
  FaceLandmarker,
  PoseLandmarker,
} from "@mediapipe/tasks-vision";
import {
  TASKS_CDN,
  LOCAL_WASM,
  MODEL_FALLBACKS,
  RECOGNIZER_CONFIG,
} from "../config/models";
import type { ModelEnableState } from "../types";

export type LoadingStatus = "idle" | "loading" | "ready" | "error";

export interface Recognizers {
  gesture: GestureRecognizer | null;
  face: FaceLandmarker | null;
  pose: PoseLandmarker | null;
}

export interface UseRecognizersReturn {
  recognizers: Recognizers;
  status: LoadingStatus;
  error: string | null;
  enableState: ModelEnableState;
  setEnableState: React.Dispatch<React.SetStateAction<ModelEnableState>>;
}

// 从 localStorage 读取启用状态
function loadEnableState(): ModelEnableState {
  if (typeof localStorage === "undefined") {
    return { gesture: true, face: true, pose: false };
  }
  return {
    gesture: localStorage.getItem("ccq-enable-gesture") !== "false",
    face: localStorage.getItem("ccq-enable-face") !== "false",
    pose: localStorage.getItem("ccq-enable-pose") === "true",
  };
}

// 保存启用状态到 localStorage
function saveEnableState(state: ModelEnableState) {
  if (typeof localStorage === "undefined") return;
  localStorage.setItem("ccq-enable-gesture", String(state.gesture));
  localStorage.setItem("ccq-enable-face", String(state.face));
  localStorage.setItem("ccq-enable-pose", String(state.pose));
}

export function useRecognizers(): UseRecognizersReturn {
  const [recognizers, setRecognizers] = useState<Recognizers>({
    gesture: null,
    face: null,
    pose: null,
  });
  const [status, setStatus] = useState<LoadingStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [enableState, setEnableState] = useState<ModelEnableState>(loadEnableState);
  const initRef = useRef(false);

  // 保存启用状态
  useEffect(() => {
    saveEnableState(enableState);
  }, [enableState]);

  // 加载模型
  useEffect(() => {
    if (initRef.current) return;
    initRef.current = true;

    const loadModels = async () => {
      setStatus("loading");

      try {
        // 加载 WASM
        let vision;
        try {
          vision = await FilesetResolver.forVisionTasks(LOCAL_WASM);
        } catch (err) {
          console.warn("本地 wasm 加载失败，回退到 CDN", err);
          vision = await FilesetResolver.forVisionTasks(`${TASKS_CDN}/wasm`);
        }

        // 并行加载所有模型
        const loadGesture = async (): Promise<GestureRecognizer | null> => {
          for (const modelPath of MODEL_FALLBACKS.gesture) {
            try {
              return await GestureRecognizer.createFromOptions(vision, {
                baseOptions: { modelAssetPath: modelPath },
                runningMode: "VIDEO",
                numHands: RECOGNIZER_CONFIG.gesture.numHands,
              });
            } catch (err) {
              console.error(`Gesture model load failed: ${modelPath}`, err);
            }
          }
          return null;
        };

        const loadFace = async (): Promise<FaceLandmarker | null> => {
          for (const modelPath of MODEL_FALLBACKS.face) {
            try {
              return await FaceLandmarker.createFromOptions(vision, {
                baseOptions: { modelAssetPath: modelPath },
                runningMode: "VIDEO",
                ...RECOGNIZER_CONFIG.face,
              });
            } catch (err) {
              console.error(`Face model load failed: ${modelPath}`, err);
            }
          }
          return null;
        };

        const loadPose = async (): Promise<PoseLandmarker | null> => {
          for (const modelPath of MODEL_FALLBACKS.pose) {
            try {
              return await PoseLandmarker.createFromOptions(vision, {
                baseOptions: { modelAssetPath: modelPath },
                runningMode: "VIDEO",
                ...RECOGNIZER_CONFIG.pose,
              });
            } catch (err) {
              console.error(`Pose model load failed: ${modelPath}`, err);
            }
          }
          return null;
        };

        const [gesture, face, pose] = await Promise.all([
          loadGesture(),
          loadFace(),
          loadPose(),
        ]);

        if (!gesture) {
          throw new Error("手势模型加载失败");
        }

        setRecognizers({ gesture, face, pose });
        setStatus("ready");
      } catch (err) {
        console.error("模型加载失败", err);
        setStatus("error");
        setError(err instanceof Error ? err.message : "模型加载失败");
      }
    };

    loadModels();

    // 清理
    return () => {
      // 注意：这里不能直接关闭，因为可能还在使用
    };
  }, []);

  // 组件卸载时清理
  useEffect(() => {
    return () => {
      recognizers.gesture?.close();
      recognizers.face?.close();
      recognizers.pose?.close();
    };
  }, [recognizers]);

  return {
    recognizers,
    status,
    error,
    enableState,
    setEnableState,
  };
}
