export type ProjectStatus =
  | "pending"
  | "planning"
  | "generating"
  | "building"
  | "running"
  | "completed"
  | "stopped"
  | "error"
  | "failed"
  | "deployed";

export interface Project {
  id: string;
  name: string;
  prompt: string;
  status: ProjectStatus;
  techStack?: Record<string, string>;
  architecture?: string;
  containerId?: string;
  previewPort?: number;
  previewUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface FileNode {
  name: string;
  path: string;
  type: "file" | "folder";
  children?: FileNode[];
}

export interface GenerationProgress {
  step: string;
  message: string;
  percentage: number;
  agentName?: string;
}

export interface LogEntry {
  timestamp: string;
  message: string;
  level: "info" | "warn" | "error" | "debug";
}

export type ChatMessageType =
  | "text"
  | "file_created"
  | "file_edited"
  | "file_viewed"
  | "command"
  | "question"
  | "status";

export interface ChatMessage {
  id: string;
  role: "agent" | "user";
  content: string;
  type: ChatMessageType;
  filePath?: string;
  command?: string;
  commandStatus?: "running" | "success" | "error";
  commandOutput?: string;
  agentName?: string;
  timestamp: number;
}
