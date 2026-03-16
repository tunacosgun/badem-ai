"use client";

import { useState } from "react";
import { X, ChevronRight, ChevronDown, File, Folder, FolderOpen } from "lucide-react";
import { useProjectStore } from "@/store/projectStore";
import { FileNode } from "@/types";
import dynamic from "next/dynamic";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center h-full bg-[#0a0a0f]">
      <span className="text-xs text-[#52525b]">Loading editor...</span>
    </div>
  ),
});

function getLanguage(path: string): string {
  const ext = path.split(".").pop()?.toLowerCase() || "";
  const map: Record<string, string> = {
    ts: "typescript", tsx: "typescript", js: "javascript", jsx: "javascript",
    json: "json", css: "css", scss: "scss", html: "html", md: "markdown",
    py: "python", rs: "rust", go: "go", sql: "sql", sh: "shell",
    yaml: "yaml", yml: "yaml", env: "plaintext", txt: "plaintext",
  };
  return map[ext] || "plaintext";
}

function FileTreeNode({
  node,
  depth,
  selectedFile,
  onSelect,
}: {
  node: FileNode;
  depth: number;
  selectedFile: string | null;
  onSelect: (path: string) => void;
}) {
  const [expanded, setExpanded] = useState(depth < 2);
  const isFolder = node.type === "folder";
  const isSelected = node.path === selectedFile;

  return (
    <div>
      <button
        onClick={() => {
          if (isFolder) setExpanded(!expanded);
          else onSelect(node.path);
        }}
        className={`w-full flex items-center gap-1.5 px-2 py-1 text-left text-xs hover:bg-[#1e1e2e] transition-colors ${
          isSelected ? "bg-[#6366f1]/10 text-[#a5b4fc]" : "text-[#a1a1aa]"
        }`}
        style={{ paddingLeft: depth * 12 + 8 }}
      >
        {isFolder ? (
          expanded ? (
            <>
              <ChevronDown className="w-3 h-3 flex-shrink-0 text-[#52525b]" />
              <FolderOpen className="w-3.5 h-3.5 flex-shrink-0 text-[#6366f1]" />
            </>
          ) : (
            <>
              <ChevronRight className="w-3 h-3 flex-shrink-0 text-[#52525b]" />
              <Folder className="w-3.5 h-3.5 flex-shrink-0 text-[#6366f1]" />
            </>
          )
        ) : (
          <>
            <span className="w-3 flex-shrink-0" />
            <File className="w-3.5 h-3.5 flex-shrink-0 text-[#71717a]" />
          </>
        )}
        <span className="truncate">{node.name}</span>
      </button>
      {isFolder && expanded && node.children && (
        <div>
          {node.children.map((child) => (
            <FileTreeNode
              key={child.path}
              node={child}
              depth={depth + 1}
              selectedFile={selectedFile}
              onSelect={onSelect}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function CodePanel() {
  const {
    fileTree,
    selectedFile,
    openFiles,
    fileContents,
    selectFile,
    closeFile,
    updateFileContent,
    setActivePanelRight,
    currentProject,
  } = useProjectStore();

  const handleEditorChange = (value: string | undefined) => {
    if (selectedFile && value !== undefined) {
      updateFileContent(selectedFile, value);
    }
  };

  return (
    <div className="flex flex-col h-full border-l border-[#1e1e2e] bg-[#0a0a0f]">
      {/* Top toolbar with close */}
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-[#1e1e2e] bg-[#12121a]">
        <span className="text-xs text-[#71717a] font-medium">Code Editor</span>
        <button
          onClick={() => setActivePanelRight("none")}
          className="p-1 text-[#71717a] hover:text-[#e4e4e7] rounded hover:bg-[#1e1e2e] transition-colors"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* File tree sidebar */}
        <div className="w-48 border-r border-[#1e1e2e] overflow-y-auto bg-[#0d0d14] flex-shrink-0">
          <div className="py-1">
            {fileTree.length > 0 ? (
              fileTree.map((node) => (
                <FileTreeNode
                  key={node.path}
                  node={node}
                  depth={0}
                  selectedFile={selectedFile}
                  onSelect={selectFile}
                />
              ))
            ) : (
              <p className="text-[11px] text-[#52525b] px-3 py-4 text-center">
                No files yet
              </p>
            )}
          </div>
        </div>

        {/* Editor area */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Open file tabs */}
          {openFiles.length > 0 && (
            <div className="flex items-center border-b border-[#1e1e2e] bg-[#0d0d14] overflow-x-auto">
              {openFiles.map((path) => {
                const name = path.split("/").pop() || path;
                const isActive = path === selectedFile;
                return (
                  <div
                    key={path}
                    className={`flex items-center gap-1.5 px-3 py-1.5 text-xs cursor-pointer border-r border-[#1e1e2e] flex-shrink-0 ${
                      isActive
                        ? "bg-[#0a0a0f] text-[#e4e4e7]"
                        : "text-[#71717a] hover:text-[#a1a1aa] hover:bg-[#12121a]"
                    }`}
                  >
                    <button onClick={() => selectFile(path)} className="truncate max-w-[120px]">
                      {name}
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        closeFile(path);
                      }}
                      className="p-0.5 hover:bg-[#1e1e2e] rounded"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* Monaco editor */}
          <div className="flex-1">
            {selectedFile ? (
              <MonacoEditor
                height="100%"
                language={getLanguage(selectedFile)}
                value={fileContents[selectedFile] || ""}
                onChange={handleEditorChange}
                theme="vs-dark"
                options={{
                  fontSize: 13,
                  fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                  minimap: { enabled: false },
                  scrollBeyondLastLine: false,
                  padding: { top: 12 },
                  lineNumbers: "on",
                  wordWrap: "on",
                  tabSize: 2,
                  renderLineHighlight: "line",
                  cursorBlinking: "smooth",
                  smoothScrolling: true,
                }}
              />
            ) : (
              <div className="flex items-center justify-center h-full">
                <p className="text-xs text-[#52525b]">
                  Select a file to edit
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
