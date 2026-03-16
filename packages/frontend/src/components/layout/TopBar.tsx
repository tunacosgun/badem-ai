"use client";

import { Info, Code, Eye } from "lucide-react";
import { useProjectStore } from "@/store/projectStore";

export default function TopBar() {
  const { currentProject, activePanelRight, setActivePanelRight } =
    useProjectStore();

  return (
    <div className="flex items-center justify-between px-4 h-12 border-b border-[#1e1e2e] bg-[#0d0d14] flex-shrink-0">
      {/* Left: project name */}
      <div className="flex items-center gap-2">
        <h2 className="text-sm font-semibold text-[#e4e4e7] truncate max-w-[240px]">
          {currentProject?.name || "Project"}
        </h2>
        <button className="p-1 text-[#52525b] hover:text-[#a1a1aa] transition-colors">
          <Info className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Right: toggle buttons */}
      <div className="flex items-center gap-1">
        <button
          onClick={() =>
            setActivePanelRight(
              activePanelRight === "code" ? "none" : "code"
            )
          }
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg transition-colors ${
            activePanelRight === "code"
              ? "bg-[#6366f1] text-white"
              : "text-[#71717a] hover:text-[#e4e4e7] hover:bg-[#12121a] border border-[#1e1e2e]"
          }`}
        >
          <Code className="w-3.5 h-3.5" />
          Code
        </button>
        <button
          onClick={() =>
            setActivePanelRight(
              activePanelRight === "preview" ? "none" : "preview"
            )
          }
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg transition-colors ${
            activePanelRight === "preview"
              ? "bg-[#6366f1] text-white"
              : "text-[#71717a] hover:text-[#e4e4e7] hover:bg-[#12121a] border border-[#1e1e2e]"
          }`}
        >
          <Eye className="w-3.5 h-3.5" />
          Preview
        </button>
      </div>
    </div>
  );
}
