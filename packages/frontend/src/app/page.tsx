"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUp, Sparkles } from "lucide-react";
import Sidebar from "@/components/layout/Sidebar";
import { useProjectStore } from "@/store/projectStore";

const suggestions = [
  "Build a full-stack e-commerce app with Next.js and Stripe",
  "Create a project management dashboard with real-time updates",
  "Build a social media app with authentication and feeds",
  "Create a REST API with NestJS, PostgreSQL, and Swagger docs",
  "Build a real-time chat application with WebSockets",
  "Create a personal portfolio with blog and CMS",
];

export default function HomePage() {
  const router = useRouter();
  const { createProject, addChatMessage } = useProjectStore();
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (text?: string) => {
    const value = (text || prompt).trim();
    if (!value || loading) return;
    setLoading(true);

    try {
      const name = value.split(" ").slice(0, 4).join(" ");
      const projectId = await createProject(name, value);
      addChatMessage({
        role: "user",
        content: value,
        type: "text",
      });
      addChatMessage({
        role: "agent",
        content: "Simdi kapsamli bir profesyonel uygulama olusturacagim...",
        type: "text",
      });
      router.push(`/project/${projectId}`);
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="flex h-screen">
      <Sidebar />

      <main className="flex-1 flex flex-col items-center justify-center px-6">
        <div className="w-full max-w-2xl space-y-8">
          {/* Title */}
          <div className="text-center space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#6366f1]/10 border border-[#6366f1]/20">
              <Sparkles className="w-3.5 h-3.5 text-[#6366f1]" />
              <span className="text-xs text-[#a5b4fc] font-medium">
                Badem AI Agent
              </span>
            </div>
            <h1 className="text-3xl font-bold text-[#e4e4e7]">
              What do you want to build?
            </h1>
            <p className="text-sm text-[#71717a]">
              Describe your app and our AI agents will build it for you
            </p>
          </div>

          {/* Input */}
          <div className="relative">
            <div className="flex items-end gap-2 bg-[#12121a] border border-[#1e1e2e] rounded-2xl px-4 py-3 focus-within:border-[#6366f1]/50 transition-colors shadow-lg shadow-black/20">
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Describe what you want to build..."
                rows={3}
                disabled={loading}
                className="flex-1 bg-transparent text-sm text-[#e4e4e7] placeholder:text-[#52525b] resize-none outline-none min-h-[72px]"
              />
              <button
                onClick={() => handleSubmit()}
                disabled={!prompt.trim() || loading}
                className="flex-shrink-0 w-9 h-9 rounded-xl bg-[#6366f1] hover:bg-[#5558e6] disabled:bg-[#1e1e2e] disabled:text-[#52525b] text-white flex items-center justify-center transition-colors"
              >
                {loading ? (
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spinner" />
                ) : (
                  <ArrowUp className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {/* Suggestion chips */}
          <div className="flex flex-wrap gap-2 justify-center">
            {suggestions.map((s, i) => (
              <button
                key={i}
                onClick={() => {
                  setPrompt(s);
                  handleSubmit(s);
                }}
                disabled={loading}
                className="px-3 py-1.5 text-xs text-[#71717a] bg-[#12121a] border border-[#1e1e2e] rounded-full hover:border-[#6366f1]/30 hover:text-[#a5b4fc] transition-colors disabled:opacity-50"
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
