import { create } from "zustand";
import { Project, FileNode, GenerationProgress, ChatMessage } from "@/types";
import { api } from "@/lib/api";

let msgIdCounter = 0;
function genMsgId(): string {
  return `msg_${Date.now()}_${++msgIdCounter}`;
}

type RightPanel = "none" | "preview" | "code";

interface ProjectStore {
  // Projects
  projects: Project[];
  currentProject: Project | null;
  isLoading: boolean;
  isGenerating: boolean;

  // Files
  selectedFile: string | null;
  files: Record<string, FileNode>;
  fileTree: FileNode[];
  fileContents: Record<string, string>;
  openFiles: string[];

  // Generation
  generationProgress: GenerationProgress | null;
  logs: string[];

  // Chat
  chatMessages: ChatMessage[];
  activePanelRight: RightPanel;

  // Actions - Projects
  fetchProjects: () => Promise<void>;
  fetchProject: (id: string) => Promise<void>;
  createProject: (name: string, prompt: string) => Promise<string>;
  setCurrentProject: (project: Project | null) => void;
  setIsGenerating: (val: boolean) => void;

  // Actions - Files
  fetchFiles: (projectId: string) => Promise<void>;
  selectFile: (path: string) => void;
  fetchFileContent: (projectId: string, path: string) => Promise<void>;
  updateFileContent: (path: string, content: string) => void;
  openFile: (path: string) => void;
  closeFile: (path: string) => void;

  // Actions - Logs & Progress
  addLog: (log: string) => void;
  clearLogs: () => void;
  setGenerationProgress: (progress: GenerationProgress | null) => void;

  // Actions - Chat
  addChatMessage: (msg: Omit<ChatMessage, "id" | "timestamp">) => void;
  sendMessage: (content: string) => void;
  clearChat: () => void;
  setActivePanelRight: (panel: RightPanel) => void;
}

export const useProjectStore = create<ProjectStore>((set, get) => ({
  projects: [],
  currentProject: null,
  isLoading: false,
  isGenerating: false,
  selectedFile: null,
  files: {},
  fileTree: [],
  fileContents: {},
  openFiles: [],
  generationProgress: null,
  logs: [],
  chatMessages: [],
  activePanelRight: "none",

  fetchProjects: async () => {
    set({ isLoading: true });
    try {
      const projects = await api.getProjects();
      set({ projects });
    } catch (err) {
      console.error("Failed to fetch projects:", err);
    } finally {
      set({ isLoading: false });
    }
  },

  fetchProject: async (id: string) => {
    set({ isLoading: true });
    try {
      const project = await api.getProject(id);
      set({ currentProject: project });
    } catch (err) {
      console.error("Failed to fetch project:", err);
    } finally {
      set({ isLoading: false });
    }
  },

  createProject: async (name: string, prompt: string) => {
    set({ isGenerating: true });
    try {
      const project = await api.createProject(name, prompt);
      set((state) => ({
        projects: [...state.projects, project],
        currentProject: project,
      }));
      return project.id;
    } catch (err) {
      console.error("Failed to create project:", err);
      throw err;
    }
  },

  setCurrentProject: (project) => set({ currentProject: project }),
  setIsGenerating: (val) => set({ isGenerating: val }),

  fetchFiles: async (projectId: string) => {
    try {
      const tree = await api.getProjectFiles(projectId);
      const flatMap: Record<string, FileNode> = {};
      const flatten = (nodes: FileNode[]) => {
        for (const node of nodes) {
          flatMap[node.path] = node;
          if (node.children) flatten(node.children);
        }
      };
      flatten(tree);
      set({ fileTree: tree, files: flatMap });
    } catch (err) {
      console.error("Failed to fetch files:", err);
    }
  },

  selectFile: (path: string) => {
    set({ selectedFile: path });
    const { currentProject, fileContents, openFiles } = get();
    if (!openFiles.includes(path)) {
      set({ openFiles: [...openFiles, path] });
    }
    if (currentProject && !fileContents[path]) {
      get().fetchFileContent(currentProject.id, path);
    }
  },

  fetchFileContent: async (projectId: string, path: string) => {
    try {
      const { content } = await api.getFileContent(projectId, path);
      set((state) => ({
        fileContents: { ...state.fileContents, [path]: content },
      }));
    } catch (err) {
      console.error("Failed to fetch file content:", err);
    }
  },

  updateFileContent: (path: string, content: string) => {
    set((state) => ({
      fileContents: { ...state.fileContents, [path]: content },
    }));
  },

  openFile: (path: string) => {
    const { openFiles } = get();
    if (!openFiles.includes(path)) {
      set({ openFiles: [...openFiles, path], selectedFile: path });
    } else {
      set({ selectedFile: path });
    }
  },

  closeFile: (path: string) => {
    const { openFiles, selectedFile } = get();
    const next = openFiles.filter((f) => f !== path);
    set({
      openFiles: next,
      selectedFile:
        selectedFile === path
          ? next.length > 0
            ? next[next.length - 1]
            : null
          : selectedFile,
    });
  },

  addLog: (log: string) => {
    set((state) => ({ logs: [...state.logs, log] }));
  },
  clearLogs: () => set({ logs: [] }),

  setGenerationProgress: (progress) => {
    set({ generationProgress: progress });
    if (progress && progress.percentage >= 100) {
      set({ isGenerating: false });
    }
  },

  addChatMessage: (msg) => {
    const message: ChatMessage = {
      ...msg,
      id: genMsgId(),
      timestamp: Date.now(),
    };
    set((state) => ({
      chatMessages: [...state.chatMessages, message],
    }));
  },

  sendMessage: (content: string) => {
    // Add user message to chat
    get().addChatMessage({
      role: "user",
      content,
      type: "text",
    });

    // Send message to backend via REST API
    const { currentProject } = get();
    if (currentProject) {
      api.sendMessage(currentProject.id, content).catch((err) => {
        console.error("Failed to send message:", err);
      });
    }
  },

  clearChat: () => set({ chatMessages: [] }),

  setActivePanelRight: (panel) => set({ activePanelRight: panel }),
}));
