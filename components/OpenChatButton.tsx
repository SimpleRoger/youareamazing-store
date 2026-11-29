"use client";

import { openChat, type ChatEntryView } from "@/lib/chat";

export default function OpenChatButton({ view, children, variant = "primary" }: {
  view: ChatEntryView;
  children: React.ReactNode;
  variant?: "primary" | "secondary";
}) {
  const style = variant === "primary"
    ? "bg-black text-white hover:bg-gray-900"
    : "border border-black hover:bg-black hover:text-white";
  return (
    <button onClick={() => openChat(view)} className={`px-6 py-3 text-[11px] uppercase tracking-wider font-medium transition-colors ${style}`}>
      {children}
    </button>
  );
}
