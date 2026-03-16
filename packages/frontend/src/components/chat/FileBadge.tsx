"use client";

import { FileCode, FileEdit, Eye, ChevronRight } from "lucide-react";

interface FileBadgeProps {
  filePath: string;
  action: "created" | "edited" | "viewed";
  onClick?: () => void;
}

const config = {
  created: {
    bg: "bg-emerald-500/10",
    border: "border-emerald-500/20",
    text: "text-emerald-400",
    label: "Created",
    Icon: FileCode,
  },
  edited: {
    bg: "bg-blue-500/10",
    border: "border-blue-500/20",
    text: "text-blue-400",
    label: "Edited",
    Icon: FileEdit,
  },
  viewed: {
    bg: "bg-yellow-500/10",
    border: "border-yellow-500/20",
    text: "text-yellow-400",
    label: "Viewed",
    Icon: Eye,
  },
};

export default function FileBadge({ filePath, action, onClick }: FileBadgeProps) {
  const c = config[action];
  const Icon = c.Icon;
  const fileName = filePath.split("/").pop() || filePath;

  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border ${c.bg} ${c.border} hover:brightness-125 transition-all cursor-pointer group`}
    >
      <Icon className={`w-3.5 h-3.5 ${c.text}`} />
      <span className="text-xs text-[#e4e4e7] font-mono">{fileName}</span>
      <span className={`text-[10px] ${c.text} font-medium`}>{c.label}</span>
      <ChevronRight className="w-3 h-3 text-[#71717a] group-hover:text-[#e4e4e7] transition-colors" />
    </button>
  );
}
