"use client";

import {QrCode} from "lucide-react";

interface QrColorFieldsProps {
  fgColor: string;
  bgColor: string;
  onFgChange: (hex: string) => void;
  onBgChange: (hex: string) => void;
  label?: string;
}

export function QrColorFields({
  fgColor,
  bgColor,
  onFgChange,
  onBgChange,
  label = "QR Code Colors",
}: QrColorFieldsProps) {
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-violet-100 bg-violet-50/50 p-3.5">
      <span className="flex items-center gap-1.5 text-xs font-semibold text-violet-900">
        <QrCode className="h-3.5 w-3.5 text-violet-600" />
        {label}
      </span>
      <div className="grid grid-cols-2 gap-3">
        <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-violet-200 bg-white p-2">
          <input
            type="color"
            value={fgColor}
            onChange={(e) => onFgChange(e.target.value)}
            className="h-7 w-7 cursor-pointer rounded border-0"
          />
          <div className="text-xs text-slate-600">
            <span className="block font-medium">QR Dots</span>
            <span className="font-mono text-[10px] text-slate-400">
              {fgColor}
            </span>
          </div>
        </label>

        <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-violet-200 bg-white p-2">
          <input
            type="color"
            value={bgColor}
            onChange={(e) => onBgChange(e.target.value)}
            className="h-7 w-7 cursor-pointer rounded border-0"
          />
          <div className="text-xs text-slate-600">
            <span className="block font-medium">Background</span>
            <span className="font-mono text-[10px] text-slate-400">
              {bgColor}
            </span>
          </div>
        </label>
      </div>
    </div>
  );
}
