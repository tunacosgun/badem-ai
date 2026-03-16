"use client";

import { useProjectStore } from "@/store/projectStore";
import { Bot, Loader2 } from "lucide-react";

export function StatusBar() {
  const { generationProgress, isGenerating, currentProject } = useProjectStore();

  return (
    <div className="h-7 bg-surface border-t border-border flex items-center px-4 text-xs text-muted shrink-0">
      <div className="flex items-center gap-4 w-full">
        {isGenerating && generationProgress ? (
          <>
            <div className="flex items-center gap-1.5 text-primary-light">
              <Loader2 className="w-3 h-3 animate-spin" />
              <span>
                {generationProgress.agentName || "Agent"} working
              </span>
            </div>
            <div className="flex items-center gap-2 flex-1 max-w-xs">
              <div className="flex-1 h-1.5 bg-border rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-primary to-accent rounded-full transition-all duration-500"
                  style={{ width: `${generationProgress.percentage}%` }}
                />
              </div>
              <span className="text-muted tabular-nums">
                {generationProgress.percentage}%
              </span>
            </div>
            <span className="text-muted truncate">
              {generationProgress.message}
            </span>
          </>
        ) : (
          <>
            <div className="flex items-center gap-1.5">
              <Bot className="w-3 h-3" />
              <span>Ready</span>
            </div>
            {currentProject && (
              <span className="text-muted">
                {currentProject.name} &middot; {currentProject.status}
              </span>
            )}
          </>
        )}
      </div>
    </div>
  );
}
