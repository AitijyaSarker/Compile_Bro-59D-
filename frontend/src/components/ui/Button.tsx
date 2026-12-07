import type { ButtonHTMLAttributes, ReactNode } from "react";

type ButtonVariant = "primary" | "secondary" | "success" | "ghost" | "danger";
type ButtonSize = "sm" | "md";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-[#2563eb] text-white border border-[#3b82f6]/50 hover:bg-[#3b82f6] shadow-sm shadow-[#2563eb]/20",
  secondary:
    "bg-[#161b26] text-[#e5e7eb] border border-white/10 hover:border-white/20 hover:bg-[#1e2533]",
  success:
    "bg-[#059669] text-white border border-[#10b981]/50 hover:bg-[#10b981] shadow-sm shadow-[#059669]/20",
  ghost:
    "bg-transparent text-[#9ca3af] border border-transparent hover:text-[#f3f4f6] hover:bg-white/5",
  danger:
    "bg-[#dc2626]/15 text-[#fca5a5] border border-[#ef4444]/30 hover:bg-[#dc2626]/25",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "px-2.5 py-1.5 text-xs rounded-md",
  md: "px-3.5 py-2 text-xs rounded-lg",
};

export function Button({
  variant = "secondary",
  size = "md",
  className = "",
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      className={`cb-focus-ring inline-flex items-center justify-center gap-1.5 font-medium transition-all duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45 ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
    >
      {children}
    </button>
  );
}
