"use client";

import { useEffect, useRef } from "react";
import { io, Socket } from "socket.io-client";
import { useProjectStore } from "@/store/projectStore";

const WS_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export function useWebSocket(projectId: string | null) {
  const socketRef = useRef<Socket | null>(null);
  const store = useProjectStore;

  useEffect(() => {
    if (!projectId) return;

    const {
      addLog,
      setGenerationProgress,
      setCurrentProject,
      setIsGenerating,
      fetchFiles,
      addChatMessage,
    } = store.getState();

    const socket = io(`${WS_URL}/projects`, {
      transports: ["websocket", "polling"],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
    });

    socketRef.current = socket;

    socket.on("connect", () => {
      addLog("[ws] Connected to server");
      socket.emit("subscribe", { projectId });
    });

    socket.on("disconnect", (reason) => {
      addLog(`[ws] Disconnected: ${reason}`);
    });

    // Backend emits: statusChange, progress, fileGenerated, question, agentMessage, error
    socket.on("statusChange", (data: { projectId: string; status: string }) => {
      addLog(`[status] ${data.status}`);
      const current = store.getState().currentProject;
      if (current) {
        setCurrentProject({ ...current, status: data.status as any });
      }
    });

    socket.on("progress", (data: { step: string; message: string; percentage: number }) => {
      setGenerationProgress(data);
      addLog(`[gen] ${data.message} (${data.percentage}%)`);
      store.getState().addChatMessage({
        role: "agent",
        content: data.message,
        type: "text",
        agentName: data.step,
      });
      if (data.percentage >= 100) {
        setIsGenerating(false);
        fetchFiles(projectId);
      }
    });

    socket.on("fileGenerated", (data: { projectId: string; file: { path: string; content: string } }) => {
      store.getState().addChatMessage({
        role: "agent",
        content: `Created ${data.file.path}`,
        type: "file_created",
        filePath: data.file.path,
      });
      fetchFiles(projectId);
    });

    socket.on("question", (data: { projectId: string; question: string }) => {
      store.getState().addChatMessage({
        role: "agent",
        content: data.question,
        type: "question",
      });
      setIsGenerating(false); // Allow user to type
    });

    socket.on("agentMessage", (data: { projectId: string; message: string }) => {
      store.getState().addChatMessage({
        role: "agent",
        content: data.message,
        type: "text",
      });
    });

    socket.on("error", (data: { projectId: string; error: string }) => {
      addLog(`[error] ${data.error}`);
      store.getState().addChatMessage({
        role: "agent",
        content: `Hata: ${data.error}`,
        type: "status",
      });
    });

    socket.on("connect_error", (err) => {
      addLog(`[ws] Connection error: ${err.message}`);
    });

    return () => {
      socket.emit("unsubscribe", { projectId });
      socket.disconnect();
      socketRef.current = null;
    };
  }, [projectId]);

  return socketRef;
}
