"use client";

import { useState, useRef } from "react";
import {
  ExternalLink,
  RotateCcw,
  Share2,
  Rocket,
  X,
  ArrowLeft,
  ArrowRight,
} from "lucide-react";
import { useProjectStore } from "@/store/projectStore";
import { api } from "@/lib/api";

export default function PreviewPanel() {
  const { currentProject, setActivePanelRight } = useProjectStore();
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [deploying, setDeploying] = useState(false);

  const previewUrl = currentProject?.previewUrl
    || (currentProject?.previewPort
      ? `http://localhost:${currentProject.previewPort}`
      : null);

  const displayUrl = currentProject
    ? `https://${currentProject.name.toLowerCase().replace(/\s+/g, "-")}-${currentProject.id.slice(0, 6)}.preview.bademagent.ai`
    : "";

  const handleReload = () => {
    if (iframeRef.current) {
      iframeRef.current.src = iframeRef.current.src;
    }
  };

  const handleOpenNewTab = () => {
    if (previewUrl) window.open(previewUrl, "_blank");
  };

  const handleDeploy = async () => {
    if (!currentProject) return;
    setDeploying(true);
    try {
      await api.deployProject(currentProject.id);
    } catch (err) {
      console.error("Deploy failed:", err);
    } finally {
      setDeploying(false);
    }
  };

  return (
    <div className="flex flex-col h-full border-l border-[#1e1e2e] bg-[#0a0a0f]">
      {/* Toolbar */}
      <div className="flex items-center gap-1 px-3 py-2 border-b border-[#1e1e2e] bg-[#12121a]">
        <div className="flex items-center gap-0.5 mr-2">
          <button className="p-1.5 text-[#71717a] hover:text-[#e4e4e7] rounded-md hover:bg-[#1e1e2e] transition-colors">
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>
          <button className="p-1.5 text-[#71717a] hover:text-[#e4e4e7] rounded-md hover:bg-[#1e1e2e] transition-colors">
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <button
          onClick={handleReload}
          className="p-1.5 text-[#71717a] hover:text-[#e4e4e7] rounded-md hover:bg-[#1e1e2e] transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>

        <div className="flex-1 mx-2 px-3 py-1 bg-[#0a0a0f] rounded-md border border-[#1e1e2e]">
          <span className="text-[11px] text-[#71717a] font-mono truncate block">
            {displayUrl}
          </span>
        </div>

        <button
          onClick={handleOpenNewTab}
          className="p-1.5 text-[#71717a] hover:text-[#e4e4e7] rounded-md hover:bg-[#1e1e2e] transition-colors"
        >
          <ExternalLink className="w-3.5 h-3.5" />
        </button>

        <button className="flex items-center gap-1.5 px-2.5 py-1 text-[11px] text-[#71717a] hover:text-[#e4e4e7] rounded-md hover:bg-[#1e1e2e] transition-colors">
          <Share2 className="w-3.5 h-3.5" />
          Share
        </button>

        <button
          onClick={handleDeploy}
          disabled={deploying}
          className="flex items-center gap-1.5 px-3 py-1 text-[11px] text-white bg-[#6366f1] hover:bg-[#5558e6] rounded-md transition-colors disabled:opacity-50"
        >
          <Rocket className="w-3.5 h-3.5" />
          {deploying ? "Deploying..." : "Deploy"}
        </button>

        <button
          onClick={() => setActivePanelRight("none")}
          className="p-1.5 text-[#71717a] hover:text-[#e4e4e7] rounded-md hover:bg-[#1e1e2e] transition-colors ml-1"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Preview iframe */}
      <div className="flex-1 bg-white">
        {previewUrl ? (
          <iframe
            ref={iframeRef}
            src={previewUrl}
            className="w-full h-full border-0"
            title="App Preview"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
          />
        ) : (
          <div className="flex items-center justify-center h-full bg-[#0a0a0f]">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-full bg-[#12121a] flex items-center justify-center mx-auto">
                <Rocket className="w-6 h-6 text-[#52525b]" />
              </div>
              <p className="text-sm text-[#71717a]">
                Preview will appear here once the app is running
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
