import { z } from "zod";
import { SEED_CITIES } from "@/db/seed/data";

/** Consumer mail providers are not work emails (PRD EMP-01). */
export const FREE_MAIL_DOMAINS = [
  "gmail.com",
  "googlemail.com",
  "yahoo.com",
  "outlook.com",
  "hotmail.com",
  "live.com",
  "icloud.com",
  "me.com",
  "aol.com",
  "proton.me",
  "protonmail.com",
];

export function isFreeMailDomain(email: string): boolean {
  const domain = email.trim().toLowerCase().split("@")[1] ?? "";
  return FREE_MAIL_DOMAINS.includes(domain);
}

const CITY_SLUGS = SEED_CITIES.map((c) => c.slug);
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const WEBSITE = /^(https?:\/\/)?([a-z0-9-]+\.)+[a-z]{2,}(\/\S*)?$/i;

export const employerSignupSchema = z
  .object({
    companyName: z
      .string()
      .trim()
      .min(2, "Enter your company name")
      .max(80, "Keep the name under 80 characters"),
    workEmail: z
      .email("Enter a valid email")
      .trim()
      .toLowerCase()
      .refine((v) => !isFreeMailDomain(v), "Use your work email"),
    website: z
      .string()
      .trim()
      .max(200)
      .refine((v) => v === "" || WEBSITE.test(v), "Enter a website like example.com"),
    hqCity: z
      .string()
      .refine((v) => CITY_SLUGS.includes(v), "Pick the city closest to your office"),
    programStart: z.string().regex(ISO_DATE, "Pick your program dates"),
    programEnd: z.string().regex(ISO_DATE, "Pick your program dates"),
    internCount: z
      .number({ error: "Enter how many interns you expect" })
      .int("Whole numbers only")
      .min(1, "At least one intern")
      .max(5000, "Talk to us for programs over 5,000 interns"),
    stipendDollars: z
      .number({ error: "Enter a default stipend in dollars, or 0" })
      .int("Whole dollars only")
      .min(0, "The stipend cannot be negative")
      .max(20000, "Stipends above $20,000 need a conversation first"),
  })
  .refine((v) => v.programEnd > v.programStart, {
    path: ["programEnd"],
    message: "The program has to end after it starts",
  });

export type EmployerSignupValues = z.infer<typeof employerSignupSchema>;
