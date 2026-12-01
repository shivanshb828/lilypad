import { z } from "zod";
import type { DemoRole } from "@/lib/demo/store";

export const emailSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
});
export type EmailValues = z.infer<typeof emailSchema>;

export const codeSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Enter the 6 digits from the email"),
});
export type CodeValues = z.infer<typeof codeSchema>;

export const ROLE_VALUES = [
  "tenant",
  "host",
  "employer_admin",
] as const satisfies readonly DemoRole[];

export const roleSchema = z.object({
  role: z.enum(ROLE_VALUES, { message: "Pick how you want to use Lilypad" }),
});
export type RoleValues = z.infer<typeof roleSchema>;

export const DASHBOARD_FOR_ROLE: Record<DemoRole, "/dashboard" | "/host/dashboard" | "/employer"> =
  {
    tenant: "/dashboard",
    host: "/host/dashboard",
    employer_admin: "/employer",
  };

/** Only same-origin paths may be used as a post-login redirect. */
export function safeNextPath(raw: string | null | undefined): string | null {
  if (!raw) return null;
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.includes("\\")) return null;
  return raw;
}

export function isDemoRole(value: string | null | undefined): value is DemoRole {
  return value === "tenant" || value === "host" || value === "employer_admin";
}
