"use client";

export function Instructions() {
  return (
    <div className="flex max-w-3xl flex-col items-start gap-2 rounded-xl border border-dashed border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 shadow-sm">
      <span>如何运作：</span>
      <ol className="list-decimal space-y-1 pl-5">
        <li>浏览器弹出权限后允许访问摄像头。</li>
        <li>抬起手掌、脸或身体，骨架连线会实时绘制在画面上。</li>
        <li>底部状态会显示识别到的手势（Open_Palm 等）、人脸数量、身体数量。</li>
        <li>可用上方开关控制手势/人脸/身体模型；未启用的模型不会运行推理。</li>
        <li>张开手掌（Open_Palm）会触发开花特效，花朵会跟随手掌移动。</li>
        <li>如果没有检测到，尝试把手/脸/身体移近、保证光线，或在 https/localhost 下打开页面。</li>
      </ol>
    </div>
  );
}
