"use client";

import { useEffect, useRef } from "react";
import { useProjectStore } from "@/store/projectStore";
import { Trash2, Terminal as TerminalIcon } from "lucide-react";
import { Button } from "@/components/common/Button";

function colorize(line: string): string {
  if (line.startsWith("[error]") || line.includes("ERROR"))
    return "text-danger";
  if (line.startsWith("[warn]") || line.includes("WARN"))
    return "text-warning";
  if (line.startsWith("[ws]") || line.startsWith("[status]"))
    return "text-accent";
  if (line.startsWith("[gen]"))
    return "text-primary-light";
  if (line.startsWith("[task]"))
    return "text-green-400";
  if (line.startsWith("[preview]"))
    return "text-accent";
  return "text-gray-400";
}

export function Terminal() {
  const { logs, clearLogs } = useProjectStore();
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [logs]);

  return (
    <div className="h-full flex flex-col bg-background">
      <div className="h-8 bg-surface border-b border-border flex items-center justify-between px-3 shrink-0">
        <div className="flex items-center gap-1.5 text-xs text-muted">
          <TerminalIcon className="w-3.5 h-3.5" />
          <span>Terminal</span>
        </div>
        <Button variant="ghost" size="sm" onClick={clearLogs}>
          <Trash2 className="w-3 h-3" />
        </Button>
      </div>
      <div
        ref={containerRef}
        className="flex-1 overflow-y-auto p-3 font-mono text-xs leading-5 space-y-px"
      >
        {logs.length === 0 ? (
          <p className="text-muted">Waiting for logs...</p>
        ) : (
          logs.map((log, i) => (
            <div key={i} className={colorize(log)}>
              {log}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
