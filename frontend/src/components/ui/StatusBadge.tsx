import type { ReactNode } from "react";

type BadgeTone = "neutral" | "blue" | "cyan" | "violet" | "emerald" | "amber" | "rose";

interface BadgeProps {
  tone?: BadgeTone;
  className?: string;
  children: ReactNode;
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: "border-white/10 bg-white/5 text-[#9ca3af]",
  blue: "border-[#3b82f6]/35 bg-[#3b82f6]/12 text-[#93c5fd]",
  cyan: "border-[#06b6d4]/35 bg-[#06b6d4]/12 text-[#67e8f9]",
  violet: "border-[#8b5cf6]/35 bg-[#8b5cf6]/12 text-[#c4b5fd]",
  emerald: "border-[#10b981]/35 bg-[#10b981]/12 text-[#6ee7b7]",
  amber: "border-[#f59e0b]/35 bg-[#f59e0b]/12 text-[#fcd34d]",
  rose: "border-[#ef4444]/35 bg-[#ef4444]/12 text-[#fca5a5]",
};

export function StatusBadge({ tone = "neutral", className = "", children }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${TONE_CLASSES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
