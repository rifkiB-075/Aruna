"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

interface SelectContextValue {
  value: string;
  onValueChange: (value: string) => void;
  open: boolean;
  setOpen: (open: boolean) => void;
  listId: string;
  triggerRef: React.RefObject<HTMLButtonElement | null>;
  labels: Map<string, string>;
}

function collectItemLabels(node: React.ReactNode, labels: Map<string, string>) {
  React.Children.forEach(node, (child) => {
    if (!React.isValidElement(child)) return;
    const props = child.props as { value?: unknown; children?: React.ReactNode };
    if (typeof props.value === "string") {
      const label = textFromChildren(props.children).trim();
      if (label) labels.set(props.value, label);
    }
    collectItemLabels(props.children, labels);
  });
}

function textFromChildren(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textFromChildren).join("");
  if (React.isValidElement(node)) {
    return textFromChildren((node.props as { children?: React.ReactNode }).children);
  }
  return "";
}

const SelectContext = React.createContext<SelectContextValue | undefined>(undefined);

interface SelectProps {
  value: string;
  onValueChange: (value: string) => void;
  children: React.ReactNode;
}

export function Select({ value, onValueChange, children }: SelectProps) {
  const [open, setOpen] = React.useState(false);
  const listId = React.useId();
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  // Label opsi diambil dari children SelectItem (bukan value mentah seperti "all"),
  // termasuk saat dropdown tertutup.
  const labels = React.useMemo(() => {
    const map = new Map<string, string>();
    collectItemLabels(children, map);
    return map;
  }, [children]);

  return (
    <SelectContext.Provider value={{ value, onValueChange, open, setOpen, listId, triggerRef, labels }}>
      <div className="relative">{children}</div>
    </SelectContext.Provider>
  );
}

interface SelectTriggerProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {}

export function SelectTrigger({ className, children, ...props }: SelectTriggerProps) {
  const context = React.useContext(SelectContext);
  if (!context) throw new Error("SelectTrigger must be used within Select");

  return (
    <button
      ref={context.triggerRef}
      type="button"
      role="combobox"
      aria-haspopup="listbox"
      aria-expanded={context.open}
      aria-controls={context.listId}
      onClick={() => context.setOpen(!context.open)}
      onKeyDown={(event) => {
        if (event.key === "ArrowDown" || event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          context.setOpen(true);
        }
      }}
      className={cn(
        "flex min-h-touch w-full items-center justify-between rounded-md border border-neutral-border bg-surface px-space-md py-space-sm text-left text-body-md text-on-surface focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-primary",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

interface SelectValueProps extends React.HTMLAttributes<HTMLSpanElement> {
  placeholder?: string;
}

export function SelectValue({ className, placeholder, ...props }: SelectValueProps) {
  const context = React.useContext(SelectContext);
  if (!context) throw new Error("SelectValue must be used within Select");

  const label = context.value ? (context.labels.get(context.value) ?? context.value) : placeholder;

  return (
    <span
      className={cn("min-w-0 truncate text-body-md", context.value ? "text-on-surface" : "text-on-surface-variant", className)}
      {...props}
    >
      {label}
    </span>
  );
}

interface SelectContentProps extends React.HTMLAttributes<HTMLDivElement> {}

export function SelectContent({ className, children, ...props }: SelectContentProps) {
  const context = React.useContext(SelectContext);
  if (!context) throw new Error("SelectContent must be used within Select");
  const { open, setOpen, triggerRef } = context;

  React.useEffect(() => {
    if (!open) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setOpen(false);
      triggerRef.current?.focus();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, setOpen, triggerRef]);

  if (!context.open) return null;

  return (
    <>
      <div className="fixed inset-0 z-[60]" onClick={() => context.setOpen(false)} aria-hidden="true" />
      <div
        id={context.listId}
        role="listbox"
        tabIndex={0}
        className={cn(
          "absolute left-0 top-full z-[70] mt-1 max-h-60 w-full min-w-[min(16rem,100%)] overflow-y-auto rounded-md border border-neutral-border bg-surface p-space-xs shadow-modal",
          className,
        )}
        onKeyDown={(event) => {
          if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
          event.preventDefault();
          const options = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="option"]'));
          const index = options.indexOf(document.activeElement as HTMLButtonElement);
          const next = event.key === "ArrowDown" ? index + 1 : index - 1;
          options[(next + options.length) % options.length]?.focus();
        }}
        {...props}
      >
        {children}
      </div>
    </>
  );
}

interface SelectItemProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "value"> {
  value: string;
}

export function SelectItem({ className, value, children, ...props }: SelectItemProps) {
  const context = React.useContext(SelectContext);
  if (!context) throw new Error("SelectItem must be used within Select");

  return (
    <button
      type="button"
      role="option"
      aria-selected={context.value === value}
      className={cn(
        "min-h-touch w-full rounded-md px-space-md py-space-sm text-left text-body-md text-on-surface hover:bg-surface-container focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-primary",
        context.value === value && "bg-primary-fixed text-on-primary-fixed-variant",
        className,
      )}
      onClick={() => {
        context.onValueChange(value);
        context.setOpen(false);
        context.triggerRef.current?.focus();
      }}
      {...props}
    >
      {children}
    </button>
  );
}
