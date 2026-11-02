import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: "primary" | "secondary" | "success" | "warning" | "error";
}

export function Badge({ className, variant = "primary", ...props }: BadgeProps) {
  const variantClasses = {
    primary: "bg-primary-100 text-primary-700",
    secondary: "bg-neutral-100 text-neutral-700",
    success: "bg-green-100 text-green-700",
    warning: "bg-orange-100 text-orange-700",
    error: "bg-red-100 text-red-700",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 px-space-sm py-space-xs rounded-full text-label-sm font-medium",
        variantClasses[variant],
        className
      )}
      {...props}
    />
  );
}
