import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const languageMap: Record<string, string> = {
  ts: "typescript",
  tsx: "typescript",
  js: "javascript",
  jsx: "javascript",
  json: "json",
  css: "css",
  scss: "scss",
  html: "html",
  md: "markdown",
  yaml: "yaml",
  yml: "yaml",
  py: "python",
  rs: "rust",
  go: "go",
  sql: "sql",
  sh: "shell",
  bash: "shell",
  env: "plaintext",
  txt: "plaintext",
  dockerfile: "dockerfile",
  graphql: "graphql",
  prisma: "prisma",
};

export function getFileLanguage(path: string): string {
  const filename = path.split("/").pop() || "";
  if (filename.toLowerCase() === "dockerfile") return "dockerfile";
  const ext = filename.split(".").pop()?.toLowerCase() || "";
  return languageMap[ext] || "plaintext";
}

export type FileIconType =
  | "file-ts"
  | "file-js"
  | "file-json"
  | "file-css"
  | "file-html"
  | "file-md"
  | "file-image"
  | "file-config"
  | "file-default";

export function getFileIcon(path: string): FileIconType {
  const ext = path.split(".").pop()?.toLowerCase() || "";
  const map: Record<string, FileIconType> = {
    ts: "file-ts",
    tsx: "file-ts",
    js: "file-js",
    jsx: "file-js",
    json: "file-json",
    css: "file-css",
    scss: "file-css",
    html: "file-html",
    md: "file-md",
    png: "file-image",
    jpg: "file-image",
    svg: "file-image",
    yaml: "file-config",
    yml: "file-config",
    toml: "file-config",
    env: "file-config",
  };
  return map[ext] || "file-default";
}

export function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
