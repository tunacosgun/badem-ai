"use client";

import { useEffect } from "react";
import { useParams } from "next/navigation";
import Sidebar from "@/components/layout/Sidebar";
import TopBar from "@/components/layout/TopBar";
import ChatPanel from "@/components/chat/ChatPanel";
import PreviewPanel from "@/components/preview/PreviewPanel";
import CodePanel from "@/components/editor/CodePanel";
import { useProjectStore } from "@/store/projectStore";
import { useWebSocket } from "@/hooks/useWebSocket";

export default function ProjectPage() {
  const params = useParams();
  const id = params.id as string;

  const {
    fetchProject,
    fetchFiles,
    activePanelRight,
  } = useProjectStore();

  useWebSocket(id);

  useEffect(() => {
    if (id) {
      fetchProject(id);
      fetchFiles(id);
    }
  }, [id, fetchProject, fetchFiles]);

  const showRightPanel = activePanelRight !== "none";

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar />

        <div className="flex-1 flex overflow-hidden">
          {/* Chat panel */}
          <div
            className={`flex flex-col overflow-hidden transition-all duration-300 ${
              showRightPanel ? "w-1/2" : "w-full"
            }`}
          >
            <ChatPanel />
          </div>

          {/* Right panel */}
          {showRightPanel && (
            <div className="w-1/2 flex-shrink-0 overflow-hidden">
              {activePanelRight === "preview" ? (
                <PreviewPanel />
              ) : (
                <CodePanel />
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
