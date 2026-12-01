"use client";

import { Dialog } from "radix-ui";
import { X } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type SheetSide = "right" | "left" | "bottom";

export type SheetProps = {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  side?: SheetSide;
  className?: string;
};

const sides: Record<SheetSide, string> = {
  right:
    "inset-y-0 right-0 h-full w-full max-w-md border-l data-[state=open]:animate-slide-in-right",
  left: "inset-y-0 left-0 h-full w-full max-w-md border-r data-[state=open]:animate-slide-in-left",
  bottom:
    "inset-x-0 bottom-0 max-h-[90svh] w-full rounded-t-lg border-t data-[state=open]:animate-slide-in-bottom",
};

/** Edge-anchored panel for filters, mobile nav, and detail drawers. */
export function Sheet({
  open,
  onOpenChange,
  trigger,
  title,
  description,
  children,
  side = "right",
  className,
}: SheetProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      {trigger ? <Dialog.Trigger asChild>{trigger}</Dialog.Trigger> : null}
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-pond-ink/50 data-[state=open]:animate-fade-in" />
        <Dialog.Content
          className={cn(
            "fixed z-50 flex flex-col border-border bg-water p-6 focus:outline-none",

            sides[side],
            className,
          )}
        >
          <div className="flex items-start justify-between gap-6">
            <div>
              <Dialog.Title className="font-display text-display-sm text-pond-ink">
                {title}
              </Dialog.Title>
              {description ? (
                <Dialog.Description className="mt-1 text-sm text-muted">
                  {description}
                </Dialog.Description>
              ) : null}
            </div>
            <Dialog.Close
              className="-mt-2 -mr-2 inline-flex size-9 items-center justify-center rounded-xs text-moss-600 hover:bg-moss-100 hover:text-pond-ink"
              aria-label="Close"
            >
              <X className="size-4" strokeWidth={1.5} aria-hidden="true" />
            </Dialog.Close>
          </div>
          <div className="mt-5 flex-1 overflow-y-auto" data-lenis-prevent>
            {children}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
