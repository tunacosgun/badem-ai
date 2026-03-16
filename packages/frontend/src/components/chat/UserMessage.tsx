"use client";

import { User } from "lucide-react";
import { ChatMessage } from "@/types";

interface UserMessageProps {
  message: ChatMessage;
}

export default function UserMessage({ message }: UserMessageProps) {
  const time = new Date(message.timestamp).toLocaleTimeString("tr-TR", {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div className="flex gap-3 animate-slide-up">
      <div className="flex-shrink-0 w-7 h-7 rounded-full bg-[#6366f1]/20 flex items-center justify-center mt-0.5">
        <User className="w-4 h-4 text-[#a5b4fc]" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="inline-block bg-[#6366f1]/10 border border-[#6366f1]/20 rounded-xl rounded-tl-sm px-4 py-2.5">
          <p className="text-sm text-[#e4e4e7] leading-relaxed whitespace-pre-wrap">
            {message.content}
          </p>
        </div>
        <div className="mt-1">
          <span className="text-[10px] text-[#52525b]">{time}</span>
        </div>
      </div>
    </div>
  );
}
