"use client";

import { useRef, useCallback, useEffect, useState } from "react";
import Editor, { OnMount } from "@monaco-editor/react";
import { useProjectStore } from "@/store/projectStore";
import { getFileLanguage } from "@/lib/utils";
import { api } from "@/lib/api";
import { Loader2 } from "lucide-react";

export function CodeEditor() {
  const { selectedFile, fileContents, updateFileContent, currentProject } =
    useProjectStore();
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [saving, setSaving] = useState(false);

  const content = selectedFile ? fileContents[selectedFile] : undefined;
  const language = selectedFile ? getFileLanguage(selectedFile) : "plaintext";

  const handleChange = useCallback(
    (value: string | undefined) => {
      if (!selectedFile || value === undefined) return;
      updateFileContent(selectedFile, value);

      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(async () => {
        if (!currentProject) return;
        setSaving(true);
        try {
          await api.updateFile(currentProject.id, selectedFile, value);
        } catch (err) {
          console.error("Failed to save file:", err);
        } finally {
          setSaving(false);
        }
      }, 1000);
    },
    [selectedFile, currentProject, updateFileContent]
  );

  const handleEditorMount: OnMount = (editor) => {
    editor.updateOptions({
      minimap: { enabled: false },
      fontSize: 13,
      lineHeight: 20,
      padding: { top: 12 },
      scrollBeyondLastLine: false,
      smoothScrolling: true,
      cursorBlinking: "smooth",
      cursorSmoothCaretAnimation: "on",
      renderLineHighlight: "gutter",
      bracketPairColorization: { enabled: true },
    });
  };

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  if (!selectedFile) {
    return (
      <div className="h-full flex items-center justify-center bg-background">
        <div className="text-center text-muted">
          <p className="text-sm">Select a file to start editing</p>
          <p className="text-xs mt-1">Use the file explorer on the left</p>
        </div>
      </div>
    );
  }

  if (content === undefined) {
    return (
      <div className="h-full flex items-center justify-center bg-background">
        <Loader2 className="w-5 h-5 animate-spin text-muted" />
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      <div className="h-9 bg-surface border-b border-border flex items-center justify-between px-3">
        <span className="text-xs text-muted truncate">{selectedFile}</span>
        {saving && (
          <span className="text-xs text-muted flex items-center gap-1">
            <Loader2 className="w-3 h-3 animate-spin" />
            Saving...
          </span>
        )}
      </div>
      <div className="flex-1">
        <Editor
          theme="vs-dark"
          language={language}
          value={content}
          onChange={handleChange}
          onMount={handleEditorMount}
          loading={
            <div className="h-full flex items-center justify-center bg-background">
              <Loader2 className="w-5 h-5 animate-spin text-muted" />
            </div>
          }
          options={{
            minimap: { enabled: false },
            fontSize: 13,
            automaticLayout: true,
          }}
        />
      </div>
    </div>
  );
}
