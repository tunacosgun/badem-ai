"use client";

import Link from "next/link";
import { Sparkles, User } from "lucide-react";

interface HeaderProps {
  showNav?: boolean;
}

export function Header({ showNav = true }: HeaderProps) {
  return (
    <header className="h-14 border-b border-border bg-surface/80 backdrop-blur-md sticky top-0 z-40">
      <div className="h-full max-w-screen-2xl mx-auto px-4 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <span className="text-lg font-bold text-white tracking-tight group-hover:text-primary-light transition-colors">
            Badem AI
          </span>
        </Link>

        {showNav && (
          <nav className="hidden md:flex items-center gap-6">
            <Link
              href="/"
              className="text-sm text-muted hover:text-white transition-colors"
            >
              Dashboard
            </Link>
            <Link
              href="/"
              className="text-sm text-muted hover:text-white transition-colors"
            >
              Docs
            </Link>
          </nav>
        )}

        <div className="flex items-center gap-3">
          <button className="w-8 h-8 rounded-full bg-border flex items-center justify-center hover:bg-muted/30 transition-colors">
            <User className="w-4 h-4 text-muted" />
          </button>
        </div>
      </div>
    </header>
  );
}
