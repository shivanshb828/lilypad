"use client";

import { Popover } from "radix-ui";
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { DayPicker, type DateRange } from "react-day-picker";
import { format, startOfToday } from "date-fns";
import { cn } from "@/lib/utils";
import { inputClassName } from "./input";

export type { DateRange };

export type DateRangePickerProps = {
  value?: DateRange;
  onChange?: (range: DateRange | undefined) => void;
  placeholder?: string;
  /** Earliest selectable date. Defaults to today. */
  min?: Date;
  max?: Date;
  numberOfMonths?: 1 | 2;
  id?: string;
  className?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean;
  "aria-label"?: string;
};

function label(range: DateRange | undefined, placeholder: string) {
  if (!range?.from) return placeholder;
  if (!range.to) return `${format(range.from, "MMM d, yyyy")} to ...`;
  return `${format(range.from, "MMM d")} to ${format(range.to, "MMM d, yyyy")}`;
}

/** Check-in / check-out range picker in a popover. Keyboard accessible via react-day-picker. */
export function DateRangePicker({
  value,
  onChange,
  placeholder = "Add dates",
  min,
  max,
  numberOfMonths = 2,
  id,
  className,
  ...aria
}: DateRangePickerProps) {
  const [open, setOpen] = useState(false);
  const [internal, setInternal] = useState<DateRange | undefined>(value);
  const range = value ?? internal;

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger
        id={id}
        className={cn(
          inputClassName,
          "items-center justify-between gap-2 text-left",
          !range?.from && "text-moss-500",
          className,
        )}
        {...aria}
      >
        <span>{label(range, placeholder)}</span>
        <Calendar className="size-4 text-moss-600" strokeWidth={1.5} aria-hidden="true" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={6}
          className="z-50 rounded-sm border border-border bg-white p-3"
          onOpenAutoFocus={(e) => e.preventDefault()}
        >
          <RangeCalendar
            range={range}
            min={min}
            max={max}
            numberOfMonths={numberOfMonths}
            onSelect={(r) => {
              setInternal(r);
              onChange?.(r);
              if (r?.from && r.to && r.to.getTime() !== r.from.getTime()) setOpen(false);
            }}
          />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

/**
 * Only mounted while the popover is open, so `startOfToday()` runs at
 * interaction time rather than during prerendering.
 */
function RangeCalendar({
  range,
  min,
  max,
  numberOfMonths,
  onSelect,
}: {
  range: DateRange | undefined;
  min?: Date;
  max?: Date;
  numberOfMonths: 1 | 2;
  onSelect: (r: DateRange | undefined) => void;
}) {
  return (
    <DayPicker
      mode="range"
      numberOfMonths={numberOfMonths}
      selected={range}
      onSelect={onSelect}
      disabled={[{ before: min ?? startOfToday() }, ...(max ? [{ after: max }] : [])]}
      components={{
        Chevron: ({ orientation }) =>
          orientation === "left" ? (
            <ChevronLeft className="size-4" strokeWidth={1.5} aria-hidden="true" />
          ) : (
            <ChevronRight className="size-4" strokeWidth={1.5} aria-hidden="true" />
          ),
      }}
      classNames={{
        root: "text-sm text-pond-ink",
        months: "flex gap-6",
        month: "space-y-3",
        month_caption: "flex h-8 items-center px-1 font-medium",
        caption_label: "text-sm",
        nav: "absolute right-3 top-3 flex gap-1",
        button_previous:
          "size-7 rounded-xs hover:bg-moss-100 inline-flex items-center justify-center",
        button_next: "size-7 rounded-xs hover:bg-moss-100 inline-flex items-center justify-center",
        month_grid: "border-collapse",
        weekdays: "",
        weekday: "size-9 text-eyebrow font-medium uppercase tracking-wider text-muted",
        week: "",
        day: "p-0 text-center",
        day_button:
          "size-9 rounded-xs hover:bg-pad-mist focus-visible:outline-2 focus-visible:outline-pad",
        today: "font-semibold",
        outside: "text-moss-400",
        disabled: "text-moss-300 line-through",
        selected: "bg-pad-mist",
        range_start: "bg-pad-deep text-white rounded-l-xs [&>button]:hover:bg-pad-deep",
        range_end: "bg-pad-deep text-white rounded-r-xs [&>button]:hover:bg-pad-deep",
        range_middle: "bg-pad-mist",
        hidden: "invisible",
      }}
      className="relative"
    />
  );
}
