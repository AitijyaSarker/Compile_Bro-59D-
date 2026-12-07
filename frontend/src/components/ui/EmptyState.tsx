import type { ReactNode } from "react";

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="cb-animate-in flex flex-col items-center justify-center rounded-xl border border-dashed border-white/10 bg-[#090b10]/60 px-6 py-8 text-center">
      {icon && (
        <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-[#161b26] text-[#9ca3af]">
          {icon}
        </div>
      )}
      <p className="text-sm font-medium text-[#f3f4f6]">{title}</p>
      <p className="mt-1 max-w-md text-xs leading-relaxed text-[#9ca3af]">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
