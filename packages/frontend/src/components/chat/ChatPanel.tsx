"use client";

import { useEffect, useRef } from "react";
import { useProjectStore } from "@/store/projectStore";
import AgentMessage from "./AgentMessage";
import UserMessage from "./UserMessage";
import ChatInput from "./ChatInput";

export default function ChatPanel() {
  const { chatMessages, sendMessage, isGenerating } = useProjectStore();
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [chatMessages]);

  return (
    <div className="flex flex-col h-full">
      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {chatMessages.length === 0 && (
          <div className="flex items-center justify-center h-full">
            <p className="text-sm text-[#52525b]">
              Agent messages will appear here...
            </p>
          </div>
        )}

        {chatMessages.map((msg) =>
          msg.role === "agent" ? (
            <AgentMessage key={msg.id} message={msg} />
          ) : (
            <UserMessage key={msg.id} message={msg} />
          )
        )}

        {isGenerating && (
          <div className="flex items-center gap-2 px-3 py-2 animate-slide-up">
            <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse-dot" />
            <span className="text-xs text-[#71717a]">Agent is working...</span>
          </div>
        )}
      </div>

      {/* Input */}
      <ChatInput onSend={sendMessage} disabled={false} />
    </div>
  );
}
