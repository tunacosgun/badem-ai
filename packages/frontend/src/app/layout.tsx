import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "Badem AI - AI Application Builder",
  description: "Build full-stack applications with AI-powered code generation",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body
        className={`${inter.variable} font-sans bg-[#0a0a0f] text-[#e4e4e7] min-h-screen`}
      >
        {children}
      </body>
    </html>
  );
}
