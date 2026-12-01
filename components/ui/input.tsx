import { forwardRef, type InputHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export const inputClassName =
  "flex h-11 w-full rounded-sm border border-border-strong bg-white px-3.5 text-[15px] text-pond-ink placeholder:text-moss-500 transition-colors focus:border-pad focus:outline-none focus-visible:ring-2 focus-visible:ring-pad/30 disabled:cursor-not-allowed disabled:bg-moss-50 aria-[invalid=true]:border-danger";

export type InputProps = InputHTMLAttributes<HTMLInputElement>;

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { className, ...props },
  ref,
) {
  return <input ref={ref} className={cn(inputClassName, className)} {...props} />;
});

export type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement>;

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { className, ...props },
  ref,
) {
  return (
    <textarea
      ref={ref}
      className={cn(inputClassName, "h-auto min-h-28 resize-y py-2.5 leading-relaxed", className)}
      {...props}
    />
  );
});
