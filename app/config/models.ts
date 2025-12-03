// MediaPipe 模型配置

export const TASKS_CDN =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304";

export const LOCAL_WASM = "/mediapipe/wasm";

// 手势识别模型
export const GESTURE_MODEL = {
  remote:
    "https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task",
  local: "/gesture_recognizer.task",
};

// 人脸识别模型
export const FACE_MODEL = {
  remote:
    "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
  local: "/face_landmarker.task",
};

// 姿态识别模型
export const POSE_MODEL = {
  remote:
    "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task",
  local: "/pose_landmarker.task",
};

// Fallback 顺序（本地优先，远程备用）
export const MODEL_FALLBACKS = {
  gesture: [GESTURE_MODEL.local, GESTURE_MODEL.remote],
  face: [FACE_MODEL.local, FACE_MODEL.remote],
  pose: [POSE_MODEL.local, POSE_MODEL.remote],
};

// 摄像头配置
export const CAMERA_CONFIG: MediaStreamConstraints = {
  video: {
    facingMode: "user",
    width: 1280,
    height: 720,
  },
};

// 识别器默认配置
export const RECOGNIZER_CONFIG = {
  gesture: {
    numHands: 2,
  },
  face: {
    numFaces: 1,
    minFaceDetectionConfidence: 0.5,
    minFacePresenceConfidence: 0.5,
    minTrackingConfidence: 0.5,
  },
  pose: {
    numPoses: 1,
    minPoseDetectionConfidence: 0.5,
    minPosePresenceConfidence: 0.5,
    minTrackingConfidence: 0.5,
  },
};

// GPU 加速配置
export const USE_GPU = true;
