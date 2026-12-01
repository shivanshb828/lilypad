"use client";

import { Checkbox as RadixCheckbox } from "radix-ui";
import { Check } from "lucide-react";
import { useId, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export type CheckboxProps = {
  label: ReactNode;
  description?: ReactNode;
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  name?: string;
  value?: string;
  disabled?: boolean;
  className?: string;
};

export function Checkbox({
  label,
  description,
  checked,
  defaultChecked,
  onCheckedChange,
  name,
  value,
  disabled,
  className,
}: CheckboxProps) {
  const id = useId();
  return (
    <label
      htmlFor={id}
      className={cn(
        "flex cursor-pointer items-start gap-3 text-[15px] text-pond-ink",
        disabled && "opacity-50",
        className,
      )}
    >
      <RadixCheckbox.Root
        id={id}
        name={name}
        value={value}
        checked={checked}
        defaultChecked={defaultChecked}
        disabled={disabled}
        onCheckedChange={(v) => onCheckedChange?.(v === true)}
        className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-xs border border-border-strong bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pad data-[state=checked]:border-pad-deep data-[state=checked]:bg-pad-deep"
      >
        <RadixCheckbox.Indicator>
          <Check className="size-3.5 text-white" strokeWidth={2} aria-hidden="true" />
        </RadixCheckbox.Indicator>
      </RadixCheckbox.Root>
      <span>
        <span className="block leading-snug">{label}</span>
        {description ? (
          <span className="mt-0.5 block text-caption text-muted">{description}</span>
        ) : null}
      </span>
    </label>
  );
}
