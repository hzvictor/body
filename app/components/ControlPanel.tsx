"use client";

import type { ModelEnableState } from "../types";

interface ControlPanelProps {
  enableState: ModelEnableState;
  onToggle: (model: keyof ModelEnableState) => void;
}

interface SwitchButtonProps {
  label: string;
  enabled: boolean;
  activeColor: string;
  onClick: () => void;
}

function SwitchButton({ label, enabled, activeColor, onClick }: SwitchButtonProps) {
  return (
    <button
      onClick={onClick}
      className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
        enabled ? `${activeColor} text-white` : "bg-slate-200 text-slate-700"
      }`}
    >
      {label} {enabled ? "开" : "关"}
    </button>
  );
}

export function ControlPanel({ enableState, onToggle }: ControlPanelProps) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-4 rounded-2xl border border-slate-200 bg-white px-5 py-4 text-sm font-medium text-slate-700 shadow-sm">
      <span className="text-xs uppercase tracking-wide text-slate-500">
        模型开关
      </span>
      <SwitchButton
        label="手势"
        enabled={enableState.gesture}
        activeColor="bg-blue-600"
        onClick={() => onToggle("gesture")}
      />
      <SwitchButton
        label="人脸"
        enabled={enableState.face}
        activeColor="bg-emerald-600"
        onClick={() => onToggle("face")}
      />
      <SwitchButton
        label="身体"
        enabled={enableState.pose}
        activeColor="bg-orange-500"
        onClick={() => onToggle("pose")}
      />
    </div>
  );
}
