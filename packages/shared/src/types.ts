// Project types
export enum ProjectStatus {
  CREATING = 'creating',
  GENERATING = 'generating',
  BUILDING = 'building',
  RUNNING = 'running',
  STOPPED = 'stopped',
  ERROR = 'error',
}

export enum AgentRole {
  PLANNER = 'planner',
  ARCHITECT = 'architect',
  BACKEND = 'backend',
  FRONTEND = 'frontend',
  DEVOPS = 'devops',
  DEBUG = 'debug',
}

export enum TaskStatus {
  PENDING = 'pending',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  FAILED = 'failed',
}

export interface GeneratedFile {
  path: string;
  content: string;
}

export interface ProjectTask {
  id: string;
  agent: AgentRole;
  description: string;
  status: TaskStatus;
  dependencies: string[];
  output?: GeneratedFile[];
}

export interface TaskGraph {
  projectId: string;
  tasks: ProjectTask[];
}

export interface ProjectContext {
  id: string;
  name: string;
  prompt: string;
  status: ProjectStatus;
  architecture?: string;
  techStack?: Record<string, string>;
  files: GeneratedFile[];
  tasks: ProjectTask[];
}

export interface ContainerInfo {
  containerId: string;
  projectId: string;
  port: number;
  status: 'running' | 'stopped' | 'error';
  memoryLimit: string;
  cpuLimit: number;
}

export interface PreviewInfo {
  projectId: string;
  url: string;
  port: number;
  status: 'active' | 'inactive';
}

export interface CreateProjectDto {
  name: string;
  prompt: string;
  techStack?: Record<string, string>;
}

export interface ProjectFileUpdate {
  projectId: string;
  path: string;
  content: string;
}

// WebSocket event types
export enum WsEvent {
  PROJECT_STATUS = 'project:status',
  GENERATION_PROGRESS = 'generation:progress',
  TASK_UPDATE = 'task:update',
  CONTAINER_LOG = 'container:log',
  PREVIEW_READY = 'preview:ready',
  ERROR = 'error',
}

export interface WsMessage<T = unknown> {
  event: WsEvent;
  data: T;
}

export interface GenerationProgress {
  projectId: string;
  agent: AgentRole;
  task: string;
  progress: number; // 0-100
  message: string;
}

export interface DeploymentTarget {
  type: 'docker' | 'vercel' | 'cloud';
  config: Record<string, string>;
}

export interface DeploymentResult {
  url: string;
  status: 'success' | 'failed';
  logs: string[];
}
