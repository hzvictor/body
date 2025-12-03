"use client";

import { useRecognizers } from "./hooks";
import { VideoCanvas, ControlPanel, Instructions } from "./components";
import type { ModelEnableState } from "./types";

export default function Home() {
  const { recognizers, status, enableState, setEnableState } = useRecognizers();

  const handleToggle = (model: keyof ModelEnableState) => {
    setEnableState((prev) => ({ ...prev, [model]: !prev[model] }));
  };

  return (
    <main className="mx-auto flex min-h-screen max-w-6xl flex-col items-center gap-12 bg-slate-100 px-6 py-14 text-slate-900">
      <div className="space-y-3 text-center">
        <p className="text-sm font-semibold text-blue-600">CCQ</p>
        <h1 className="text-4xl font-semibold">CCQ 手势识别网站</h1>
        <p className="text-base text-slate-600">
          基于 @mediapipe/tasks-vision GestureRecognizer，授权摄像头即可看到骨架连线与手势标签。
        </p>
      </div>

      <ControlPanel enableState={enableState} onToggle={handleToggle} />

      <VideoCanvas
        recognizers={recognizers}
        recognizersReady={status === "ready"}
        enableState={enableState}
      />

      <Instructions />
    </main>
  );
}
