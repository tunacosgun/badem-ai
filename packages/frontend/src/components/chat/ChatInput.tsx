"use client";

import { useState, useRef, useCallback } from "react";
import { ArrowUp, Paperclip, Save, GitFork, Zap } from "lucide-react";

interface ChatInputProps {
  onSend: (message: string) => void;
  disabled?: boolean;
}

export default function ChatInput({ onSend, disabled }: ChatInputProps) {
  const [value, setValue] = useState("");
  const [ultraMode, setUltraMode] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleSend = useCallback(() => {
    const trimmed = value.trim();
    if (!trimmed || disabled) return;
    onSend(trimmed);
    setValue("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  }, [value, disabled, onSend]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleInput = () => {
    const el = textareaRef.current;
    if (el) {
      el.style.height = "auto";
      el.style.height = Math.min(el.scrollHeight, 160) + "px";
    }
  };

  return (
    <div className="border-t border-[#1e1e2e] bg-[#0a0a0f]">
      <div className="px-4 py-3">
        <div className="flex items-end gap-2 bg-[#12121a] border border-[#1e1e2e] rounded-xl px-3 py-2 focus-within:border-[#6366f1]/50 transition-colors">
          <button className="flex-shrink-0 p-1.5 text-[#71717a] hover:text-[#e4e4e7] transition-colors rounded-lg hover:bg-[#1e1e2e]">
            <Paperclip className="w-4 h-4" />
          </button>
          <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={handleKeyDown}
            onInput={handleInput}
            placeholder="Message Agent"
            disabled={disabled}
            rows={1}
            className="flex-1 bg-transparent text-sm text-[#e4e4e7] placeholder:text-[#52525b] resize-none outline-none min-h-[24px] max-h-[160px] py-1"
          />
          <button
            onClick={handleSend}
            disabled={!value.trim() || disabled}
            className="flex-shrink-0 w-7 h-7 rounded-lg bg-[#6366f1] hover:bg-[#5558e6] disabled:bg-[#1e1e2e] disabled:text-[#52525b] text-white flex items-center justify-center transition-colors"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between px-4 pb-3">
        <div className="flex items-center gap-2">
          <button className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-[#71717a] hover:text-[#e4e4e7] hover:bg-[#12121a] rounded-lg border border-[#1e1e2e] transition-colors">
            <Save className="w-3.5 h-3.5" />
            Save
          </button>
          <button className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-[#71717a] hover:text-[#e4e4e7] hover:bg-[#12121a] rounded-lg border border-[#1e1e2e] transition-colors">
            <GitFork className="w-3.5 h-3.5" />
            Fork
          </button>
        </div>
        <button
          onClick={() => setUltraMode(!ultraMode)}
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg border transition-colors ${
            ultraMode
              ? "bg-[#6366f1]/10 border-[#6366f1]/30 text-[#a5b4fc]"
              : "border-[#1e1e2e] text-[#71717a] hover:text-[#e4e4e7] hover:bg-[#12121a]"
          }`}
        >
          <Zap className="w-3.5 h-3.5" />
          Ultra
        </button>
      </div>
    </div>
  );
}
