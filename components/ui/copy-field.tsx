"use client";

import { useState } from "react";

export function CopyField({ value, label }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div>
      {label ? <p className="label">{label}</p> : null}
      <div className="flex items-stretch gap-2">
        <input readOnly value={value} className="field font-mono text-xs" onFocus={(e) => e.currentTarget.select()} />
        <button type="button" onClick={copy} className="btn btn-ghost shrink-0 px-3 text-xs">
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
    </div>
  );
}
