"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { FileNode } from "@/types";
import { useProjectStore } from "@/store/projectStore";
import {
  ChevronRight,
  ChevronDown,
  Folder,
  FolderOpen,
  FileText,
  FileJson,
  FileCode2,
  FileType,
  Image,
  Settings,
} from "lucide-react";

interface FileTreeItemProps {
  node: FileNode;
  depth: number;
}

function getIcon(node: FileNode, isOpen: boolean) {
  if (node.type === "folder") {
    return isOpen ? (
      <FolderOpen className="w-4 h-4 text-accent" />
    ) : (
      <Folder className="w-4 h-4 text-accent" />
    );
  }

  const ext = node.name.split(".").pop()?.toLowerCase() || "";
  switch (ext) {
    case "ts":
    case "tsx":
      return <FileCode2 className="w-4 h-4 text-blue-400" />;
    case "js":
    case "jsx":
      return <FileCode2 className="w-4 h-4 text-yellow-400" />;
    case "json":
      return <FileJson className="w-4 h-4 text-yellow-300" />;
    case "css":
    case "scss":
      return <FileType className="w-4 h-4 text-purple-400" />;
    case "md":
      return <FileText className="w-4 h-4 text-gray-400" />;
    case "png":
    case "jpg":
    case "svg":
    case "gif":
      return <Image className="w-4 h-4 text-green-400" />;
    case "yaml":
    case "yml":
    case "toml":
    case "env":
      return <Settings className="w-4 h-4 text-muted" />;
    default:
      return <FileText className="w-4 h-4 text-muted" />;
  }
}

function FileTreeItem({ node, depth }: FileTreeItemProps) {
  const [isOpen, setIsOpen] = useState(depth < 2);
  const { selectedFile, selectFile } = useProjectStore();
  const isSelected = selectedFile === node.path;
  const isFolder = node.type === "folder";

  const handleClick = () => {
    if (isFolder) {
      setIsOpen(!isOpen);
    } else {
      selectFile(node.path);
    }
  };

  return (
    <div>
      <button
        onClick={handleClick}
        className={cn(
          "w-full flex items-center gap-1.5 py-1 px-2 text-sm hover:bg-border/50 rounded-md transition-colors text-left",
          isSelected && "bg-primary/10 text-primary-light"
        )}
        style={{ paddingLeft: `${depth * 12 + 8}px` }}
      >
        {isFolder ? (
          isOpen ? (
            <ChevronDown className="w-3.5 h-3.5 text-muted shrink-0" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5 text-muted shrink-0" />
          )
        ) : (
          <span className="w-3.5 shrink-0" />
        )}
        {getIcon(node, isOpen)}
        <span className="truncate">{node.name}</span>
      </button>
      {isFolder && isOpen && node.children && (
        <div>
          {node.children
            .sort((a, b) => {
              if (a.type === b.type) return a.name.localeCompare(b.name);
              return a.type === "folder" ? -1 : 1;
            })
            .map((child) => (
              <FileTreeItem key={child.path} node={child} depth={depth + 1} />
            ))}
        </div>
      )}
    </div>
  );
}

export function FileExplorer() {
  const { fileTree } = useProjectStore();

  return (
    <div className="h-full flex flex-col bg-surface">
      <div className="px-3 py-2 border-b border-border">
        <h3 className="text-xs font-semibold text-muted uppercase tracking-wider">
          Explorer
        </h3>
      </div>
      <div className="flex-1 overflow-y-auto py-1">
        {fileTree.length === 0 ? (
          <p className="px-3 py-4 text-xs text-muted text-center">
            No files yet
          </p>
        ) : (
          fileTree
            .sort((a, b) => {
              if (a.type === b.type) return a.name.localeCompare(b.name);
              return a.type === "folder" ? -1 : 1;
            })
            .map((node) => (
              <FileTreeItem key={node.path} node={node} depth={0} />
            ))
        )}
      </div>
    </div>
  );
}
