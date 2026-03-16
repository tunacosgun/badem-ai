import { Project, FileNode } from "@/types";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

interface ProjectFileRecord {
  id: string;
  projectId: string;
  path: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

async function request<T>(
  path: string,
  options?: RequestInit
): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
    ...options,
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({ message: res.statusText }));
    throw new Error(error.message || `Request failed: ${res.status}`);
  }

  return res.json();
}

function buildFileTree(records: ProjectFileRecord[]): FileNode[] {
  const root: FileNode[] = [];
  const folderMap: Record<string, FileNode> = {};

  const getOrCreateFolder = (folderPath: string): FileNode[] => {
    if (!folderPath) return root;
    if (folderMap[folderPath]) return folderMap[folderPath].children!;

    const parts = folderPath.split("/");
    const name = parts[parts.length - 1];
    const parentPath = parts.slice(0, -1).join("/");

    const folder: FileNode = {
      name,
      path: folderPath,
      type: "folder",
      children: [],
    };
    folderMap[folderPath] = folder;

    const parentChildren = getOrCreateFolder(parentPath);
    parentChildren.push(folder);
    return folder.children!;
  };

  for (const record of records) {
    const parts = record.path.split("/");
    const name = parts[parts.length - 1];
    const parentPath = parts.slice(0, -1).join("/");

    const parentChildren = getOrCreateFolder(parentPath);
    parentChildren.push({
      name,
      path: record.path,
      type: "file",
    });
  }

  return root;
}

export const api = {
  getProjects(): Promise<Project[]> {
    return request<Project[]>("/api/projects");
  },

  getProject(id: string): Promise<Project> {
    return request<Project>(`/api/projects/${id}`);
  },

  createProject(name: string, prompt: string): Promise<Project> {
    return request<Project>("/api/projects", {
      method: "POST",
      body: JSON.stringify({ name, prompt }),
    });
  },

  async getProjectFiles(projectId: string): Promise<FileNode[]> {
    const records = await request<ProjectFileRecord[]>(
      `/api/projects/${projectId}/files`
    );
    return buildFileTree(records);
  },

  async getFileContent(
    projectId: string,
    filePath: string
  ): Promise<{ content: string }> {
    const records = await request<ProjectFileRecord[]>(
      `/api/projects/${projectId}/files`
    );
    const file = records.find((r) => r.path === filePath);
    if (!file) throw new Error(`File not found: ${filePath}`);
    return { content: file.content };
  },

  updateFile(
    projectId: string,
    filePath: string,
    content: string
  ): Promise<void> {
    return request(`/api/projects/${projectId}/files`, {
      method: "PUT",
      body: JSON.stringify({ path: filePath, content }),
    });
  },

  sendMessage(
    projectId: string,
    message: string
  ): Promise<{ success: boolean }> {
    return request<{ success: boolean }>(`/api/projects/${projectId}/message`, {
      method: "POST",
      body: JSON.stringify({ message }),
    });
  },

  startContainer(projectId: string): Promise<{ previewUrl: string }> {
    return request(`/api/projects/${projectId}/start`, {
      method: "POST",
    });
  },

  stopContainer(projectId: string): Promise<void> {
    return request(`/api/projects/${projectId}/stop`, {
      method: "POST",
    });
  },

  deployProject(
    projectId: string,
    target: string = "docker"
  ): Promise<{ url: string }> {
    return request(`/api/projects/${projectId}/deploy`, {
      method: "POST",
      body: JSON.stringify({ target }),
    });
  },
};
