"use client";

import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { LayoutGrid, Plus } from "lucide-react";
import { useProjectStore } from "@/store/projectStore";
import { ProjectStatus } from "@/types";

function statusColor(status: ProjectStatus): string {
  switch (status) {
    case "running":
    case "completed":
    case "deployed":
      return "bg-emerald-400";
    case "generating":
    case "building":
    case "planning":
      return "bg-yellow-400";
    case "error":
    case "failed":
      return "bg-red-400";
    default:
      return "bg-[#52525b]";
  }
}

export default function Sidebar() {
  const router = useRouter();
  const pathname = usePathname();
  const { projects, fetchProjects } = useProjectStore();

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  const currentProjectId = pathname.startsWith("/project/")
    ? pathname.split("/project/")[1]
    : null;

  return (
    <div className="w-14 flex flex-col items-center py-3 gap-2 border-r border-[#1e1e2e] bg-[#0d0d14] flex-shrink-0">
      {/* Home */}
      <button
        onClick={() => router.push("/")}
        className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${
          pathname === "/"
            ? "bg-[#6366f1]/20 text-[#a5b4fc]"
            : "text-[#71717a] hover:bg-[#12121a] hover:text-[#e4e4e7]"
        }`}
      >
        <LayoutGrid className="w-5 h-5" />
      </button>

      <div className="w-6 h-px bg-[#1e1e2e] my-1" />

      {/* Project tabs */}
      <div className="flex-1 flex flex-col gap-1 overflow-y-auto w-full px-2">
        {projects.map((project) => {
          const isActive = currentProjectId === project.id;
          const initial = project.name.charAt(0).toUpperCase();
          return (
            <button
              key={project.id}
              onClick={() => router.push(`/project/${project.id}`)}
              title={project.name}
              className={`relative w-10 h-10 rounded-xl flex items-center justify-center text-sm font-medium transition-all mx-auto ${
                isActive
                  ? "bg-[#6366f1] text-white shadow-lg shadow-[#6366f1]/20"
                  : "bg-[#12121a] text-[#71717a] hover:text-[#e4e4e7] hover:bg-[#1e1e2e]"
              }`}
            >
              {initial}
              <div
                className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-[#0d0d14] ${statusColor(
                  project.status
                )}`}
              />
            </button>
          );
        })}
      </div>

      {/* New project */}
      <button
        onClick={() => router.push("/")}
        className="w-10 h-10 rounded-xl flex items-center justify-center text-[#71717a] hover:bg-[#12121a] hover:text-[#e4e4e7] transition-colors border border-dashed border-[#1e1e2e]"
      >
        <Plus className="w-4 h-4" />
      </button>
    </div>
  );
}
