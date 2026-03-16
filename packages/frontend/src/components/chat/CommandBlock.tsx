"use client";

import { useState } from "react";
import { Check, X, ChevronRight, ChevronDown, Loader } from "lucide-react";

interface CommandBlockProps {
  command: string;
  status: "running" | "success" | "error";
  output?: string;
}

export default function CommandBlock({ command, status, output }: CommandBlockProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="rounded-lg border border-[#1e1e2e] bg-[#0d0d14] overflow-hidden">
      <button
        onClick={() => output && setExpanded(!expanded)}
        className="w-full flex items-center gap-2 px-3 py-2 hover:bg-[#16161f] transition-colors"
      >
        {status === "running" && (
          <Loader className="w-3.5 h-3.5 text-[#22d3ee] animate-spinner flex-shrink-0" />
        )}
        {status === "success" && (
          <Check className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
        )}
        {status === "error" && (
          <X className="w-3.5 h-3.5 text-red-400 flex-shrink-0" />
        )}
        <code className="text-xs text-[#a1a1aa] font-mono flex-1 text-left truncate">
          $ {command}
        </code>
        {output && (
          expanded ? (
            <ChevronDown className="w-3 h-3 text-[#71717a] flex-shrink-0" />
          ) : (
            <ChevronRight className="w-3 h-3 text-[#71717a] flex-shrink-0" />
          )
        )}
      </button>
      {expanded && output && (
        <div className="px-3 py-2 border-t border-[#1e1e2e]">
          <pre className="text-[11px] text-[#71717a] font-mono whitespace-pre-wrap break-all max-h-40 overflow-y-auto">
            {output}
          </pre>
        </div>
      )}
    </div>
  );
}
