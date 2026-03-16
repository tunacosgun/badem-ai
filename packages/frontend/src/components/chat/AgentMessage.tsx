"use client";

import { Bot } from "lucide-react";
import { ChatMessage } from "@/types";
import FileBadge from "./FileBadge";
import CommandBlock from "./CommandBlock";
import { useProjectStore } from "@/store/projectStore";

interface AgentMessageProps {
  message: ChatMessage;
}

export default function AgentMessage({ message }: AgentMessageProps) {
  const { selectFile, setActivePanelRight } = useProjectStore();
  const time = new Date(message.timestamp).toLocaleTimeString("tr-TR", {
    hour: "2-digit",
    minute: "2-digit",
  });

  const handleFileClick = (path: string) => {
    selectFile(path);
    setActivePanelRight("code");
  };

  return (
    <div className="flex gap-3 animate-slide-up">
      <div className="flex-shrink-0 w-7 h-7 rounded-full bg-[#6366f1]/20 flex items-center justify-center mt-0.5">
        <Bot className="w-4 h-4 text-[#6366f1]" />
      </div>
      <div className="flex-1 min-w-0 space-y-2">
        {message.agentName && (
          <span className="text-[10px] font-medium text-[#6366f1] uppercase tracking-wider">
            {message.agentName}
          </span>
        )}

        {(message.type === "file_created" || message.type === "file_edited") &&
        message.filePath ? (
          <FileBadge
            filePath={message.filePath}
            action={message.type === "file_created" ? "created" : "edited"}
            onClick={() => handleFileClick(message.filePath!)}
          />
        ) : message.type === "file_viewed" && message.filePath ? (
          <FileBadge
            filePath={message.filePath}
            action="viewed"
            onClick={() => handleFileClick(message.filePath!)}
          />
        ) : message.type === "command" && message.command ? (
          <CommandBlock
            command={message.command}
            status={message.commandStatus || "success"}
            output={message.commandOutput}
          />
        ) : (
          <p className="text-sm text-[#d4d4d8] leading-relaxed whitespace-pre-wrap">
            {message.content}
          </p>
        )}

        <span className="text-[10px] text-[#52525b]">{time}</span>
      </div>
    </div>
  );
}
