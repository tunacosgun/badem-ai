"use client";

import { useState } from "react";
import { RefreshCw, ExternalLink, Globe } from "lucide-react";
import { Button } from "@/components/common/Button";

interface LivePreviewProps {
  previewUrl?: string;
}

export function LivePreview({ previewUrl }: LivePreviewProps) {
  const [key, setKey] = useState(0);
  const [loading, setLoading] = useState(true);

  const handleRefresh = () => {
    setKey((k) => k + 1);
    setLoading(true);
  };

  if (!previewUrl) {
    return (
      <div className="h-full flex items-center justify-center bg-background">
        <div className="text-center text-muted">
          <Globe className="w-8 h-8 mx-auto mb-2 opacity-40" />
          <p className="text-sm">No preview available</p>
          <p className="text-xs mt-1">Start the container to see a live preview</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      <div className="h-9 bg-surface border-b border-border flex items-center gap-2 px-2">
        <Button variant="ghost" size="sm" onClick={handleRefresh}>
          <RefreshCw className="w-3.5 h-3.5" />
        </Button>
        <div className="flex-1 flex items-center h-6 bg-background rounded px-2">
          <Globe className="w-3 h-3 text-muted mr-1.5 shrink-0" />
          <span className="text-xs text-muted truncate">{previewUrl}</span>
        </div>
        <a
          href={previewUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="p-1 text-muted hover:text-white transition-colors"
        >
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
      <div className="flex-1 relative">
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center bg-background z-10">
            <div className="text-center text-muted">
              <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-2" />
              <p className="text-xs">Loading preview...</p>
            </div>
          </div>
        )}
        <iframe
          key={key}
          src={previewUrl}
          className="w-full h-full border-0 bg-white"
          onLoad={() => setLoading(false)}
          onError={() => setLoading(false)}
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
        />
      </div>
    </div>
  );
}
