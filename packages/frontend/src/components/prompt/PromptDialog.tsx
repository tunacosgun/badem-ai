"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/common/Modal";
import { Button } from "@/components/common/Button";
import { useProjectStore } from "@/store/projectStore";
import { Sparkles } from "lucide-react";

interface PromptDialogProps {
  open: boolean;
  onClose: () => void;
}

export function PromptDialog({ open, onClose }: PromptDialogProps) {
  const [name, setName] = useState("");
  const [prompt, setPrompt] = useState("");
  const [error, setError] = useState("");
  const { createProject, isGenerating, generationProgress } = useProjectStore();
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!name.trim()) {
      setError("Project name is required");
      return;
    }
    if (!prompt.trim()) {
      setError("Prompt is required");
      return;
    }

    setError("");
    setSubmitting(true);

    try {
      const projectId = await createProject(name.trim(), prompt.trim());
      router.push(`/project/${projectId}`);
      onClose();
      setName("");
      setPrompt("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create project");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Create New Project"
      maxWidth="max-w-xl"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} loading={submitting}>
            <Sparkles className="w-4 h-4" />
            Generate
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-1.5">
            Project Name
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="my-awesome-app"
            className="w-full px-3 py-2 bg-background border border-border rounded-lg text-white text-sm placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-1.5">
            Describe your application
          </label>
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            rows={6}
            placeholder={`Example prompts:\n\n- Build a todo app with Next.js, Prisma, and PostgreSQL with user authentication\n- Create a real-time chat application with WebSocket support\n- Build a blog platform with markdown support and an admin dashboard`}
            className="w-full px-3 py-2 bg-background border border-border rounded-lg text-white text-sm placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary resize-none font-mono"
          />
        </div>

        {error && (
          <p className="text-sm text-danger">{error}</p>
        )}

        {isGenerating && generationProgress && (
          <div className="p-3 bg-background rounded-lg border border-border space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-primary-light">
                {generationProgress.agentName || "Agent"}: {generationProgress.step}
              </span>
              <span className="text-muted tabular-nums">
                {generationProgress.percentage}%
              </span>
            </div>
            <div className="w-full h-2 bg-border rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-primary to-accent rounded-full transition-all duration-500"
                style={{ width: `${generationProgress.percentage}%` }}
              />
            </div>
            <p className="text-xs text-muted">{generationProgress.message}</p>
          </div>
        )}
      </div>
    </Modal>
  );
}
