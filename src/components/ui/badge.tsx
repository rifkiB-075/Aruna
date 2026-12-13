import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: "primary" | "secondary" | "success" | "warning" | "error";
}

export function Badge({ className, variant = "primary", ...props }: BadgeProps) {
  const variantClasses = {
    primary: "bg-primary-fixed text-on-primary-fixed-variant",
    secondary: "bg-surface-container text-on-surface-variant",
    success: "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200",
    warning: "bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-200",
    error: "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-200",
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
