"use client";

import { RadioGroup as RadixRadio } from "radix-ui";
import { useId, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export type RadioOption = {
  value: string;
  label: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
};

export type RadioGroupProps = {
  options: RadioOption[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  name?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  /** "list" stacks options; "cards" renders bordered selectable blocks. */
  variant?: "list" | "cards";
  className?: string;
};

export function RadioGroup({ options, variant = "list", className, ...root }: RadioGroupProps) {
  const base = useId();
  return (
    <RadixRadio.Root
      className={cn(
        variant === "cards" ? "grid gap-3 sm:grid-cols-2" : "flex flex-col gap-3",
        className,
      )}
      {...root}
    >
      {options.map((o) => {
        const id = `${base}-${o.value}`;
        return (
          <label
            key={o.value}
            htmlFor={id}
            className={cn(
              "flex cursor-pointer items-start gap-3 text-[15px] text-pond-ink",
              variant === "cards" &&
                "rounded-sm border border-border p-4 has-[[data-state=checked]]:border-pad-deep has-[[data-state=checked]]:bg-pad-mist/50",
              o.disabled && "opacity-50",
            )}
          >
            <RadixRadio.Item
              id={id}
              value={o.value}
              disabled={o.disabled}
              className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border border-border-strong bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pad data-[state=checked]:border-pad-deep"
            >
              <RadixRadio.Indicator className="size-2.5 rounded-full bg-pad-deep" />
            </RadixRadio.Item>
            <span>
              <span className="block leading-snug">{o.label}</span>
              {o.description ? (
                <span className="mt-0.5 block text-caption text-muted">{o.description}</span>
              ) : null}
            </span>
          </label>
        );
      })}
    </RadixRadio.Root>
  );
}
