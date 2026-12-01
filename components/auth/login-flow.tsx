"use client";

import { useRouter, useSearchParams } from "next/navigation";
import type { Route } from "next";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { RadioGroup } from "@/components/ui/radio-group";
import { Tag } from "@/components/ui/tag";
import { Stepper } from "@/components/ui/stepper";
import { useToast } from "@/components/ui/toast";
import { demo, type DemoRole, type DemoSession } from "@/lib/demo/store";
import { detectEmail, sessionFromEmail } from "./email-detection";
import {
  codeSchema,
  DASHBOARD_FOR_ROLE,
  emailSchema,
  isDemoRole,
  roleSchema,
  safeNextPath,
  type CodeValues,
  type EmailValues,
  type RoleValues,
} from "./login.schema";

const STEPS = ["Email", "Code", "About you"];

export const ROLE_OPTIONS: { value: DemoRole; label: string; description: string }[] = [
  {
    value: "tenant",
    label: "I'm looking for housing",
    description: "Find a verified place near your internship and pay with protection.",
  },
  {
    value: "host",
    label: "I have a place to sublet",
    description: "List your place while you are away and get paid after move-in.",
  },
  {
    value: "employer_admin",
    label: "I'm hiring interns",
    description: "Invite your intern class and fund housing stipends.",
  },
];

/**
 * Sign-in in three steps on one page: email, the six-digit code, then what
 * you are here to do. The session is kept in the browser-side store.
 */
export function LoginFlow() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNextPath(params.get("next"));
  const roleParam = params.get("role");
  const presetRole: DemoRole | undefined = isDemoRole(roleParam) ? roleParam : undefined;

  const [step, setStep] = useState(0);
  const [email, setEmail] = useState("");

  function finish(session: DemoSession) {
    demo.signIn(session);
    const dest =
      next && (!presetRole || presetRole === session.role)
        ? next
        : DASHBOARD_FOR_ROLE[session.role];
    router.push(dest as Route);
  }

  return (
    <div className="grid gap-12 lg:grid-cols-12">
      <div className="lg:col-span-5">
        <p className="eyebrow">Sign in</p>
        <h1 className="mt-3 font-display text-display-lg">Your email is your account.</h1>
        <p className="mt-5 max-w-md text-lead text-muted">
          No password. We send a six-digit code; a .edu address marks you as a verified student on
          the spot.
        </p>
        <p className="mt-6 max-w-md text-sm text-muted">
          Interns without a school email verify with an employer invite code or an offer letter
          after signing in.
        </p>
      </div>

      <div className="lg:col-span-6 lg:col-start-7">
        <Stepper steps={STEPS} current={step} />
        <div className="mt-8 rounded-md border border-border bg-white p-6 md:p-8">
          {step === 0 ? (
            <EmailStep
              defaultEmail={email}
              onNext={(e) => {
                setEmail(e);
                setStep(1);
              }}
            />
          ) : null}
          {step === 1 ? (
            <CodeStep email={email} onBack={() => setStep(0)} onNext={() => setStep(2)} />
          ) : null}
          {step === 2 ? (
            <RoleStep
              email={email}
              initialRole={presetRole ?? inferRole(email)}
              onBack={() => setStep(1)}
              onFinish={finish}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}

function inferRole(email: string): DemoRole {
  const d = detectEmail(email);
  return d.kind === "company" ? "employer_admin" : "tenant";
}

function EmailStep({
  defaultEmail,
  onNext,
}: {
  defaultEmail: string;
  onNext: (email: string) => void;
}) {
  const form = useForm<EmailValues>({
    resolver: zodResolver(emailSchema),
    defaultValues: { email: defaultEmail },
    mode: "onTouched",
  });
  const typed = useWatch({ control: form.control, name: "email" }) ?? "";
  const detection = detectEmail(typed);

  return (
    <form onSubmit={form.handleSubmit((v) => onNext(v.email))} noValidate>
      <Field
        label="Email"
        required
        error={form.formState.errors.email?.message}
        hint="Use your school email to be verified as a student."
      >
        {(ctl) => (
          <Input
            {...ctl}
            {...form.register("email")}
            type="email"
            autoComplete="email"
            autoFocus
            placeholder="you@school.edu"
          />
        )}
      </Field>
      <div className="mt-3 min-h-6" aria-live="polite" data-testid="email-detection">
        {detection.kind === "university" ? (
          <p className="flex items-center gap-2 text-sm text-pond-ink">
            <Tag tone="green">Verified student</Tag>
            {detection.message}
          </p>
        ) : detection.kind === "company" ? (
          <p className="flex items-center gap-2 text-sm text-pond-ink">
            <Tag tone="green">Employer</Tag>
            {detection.message}
          </p>
        ) : detection.kind === "none" ? null : (
          <p className="text-sm text-muted">{detection.message}</p>
        )}
      </div>
      <Button type="submit" size="lg" className="mt-6">
        Send code
      </Button>
    </form>
  );
}

function CodeStep({
  email,
  onBack,
  onNext,
}: {
  email: string;
  onBack: () => void;
  onNext: () => void;
}) {
  const { toast } = useToast();
  const form = useForm<CodeValues>({
    resolver: zodResolver(codeSchema),
    defaultValues: { code: "" },
    mode: "onTouched",
  });

  return (
    <form onSubmit={form.handleSubmit(() => onNext())} noValidate>
      <p className="text-sm text-pond-ink">
        We sent a code to <span className="font-medium">{email}</span>.
      </p>
      <Field
        className="mt-4"
        label="Six-digit code"
        required
        error={form.formState.errors.code?.message}
        hint="The code expires in 10 minutes."
      >
        {(ctl) => (
          <Input
            {...ctl}
            {...form.register("code")}
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus
            maxLength={6}
            placeholder="123456"
            className="max-w-[12rem] text-[1.25rem] tracking-[0.3em]"
          />
        )}
      </Field>
      <div className="mt-6 flex flex-wrap items-center gap-4">
        <Button type="submit" size="lg">
          Verify code
        </Button>
        <Button
          type="button"
          variant="link"
          onClick={() => toast({ title: "Code sent again", description: `Check ${email}.` })}
        >
          Resend code
        </Button>
        <Button type="button" variant="link" onClick={onBack}>
          Use a different email
        </Button>
      </div>
    </form>
  );
}

function RoleStep({
  email,
  initialRole,
  onBack,
  onFinish,
}: {
  email: string;
  initialRole: DemoRole;
  onBack: () => void;
  onFinish: (session: DemoSession) => void;
}) {
  const form = useForm<RoleValues>({
    resolver: zodResolver(roleSchema),
    defaultValues: { role: initialRole },
  });
  const role = useWatch({ control: form.control, name: "role" });

  return (
    <form onSubmit={form.handleSubmit((v) => onFinish(sessionFromEmail(email, v.role)))} noValidate>
      <p id="role-label" className="text-sm font-medium text-pond-ink">
        What brings you to Lilypad?
      </p>
      <p className="mt-1 text-caption text-muted">You can do all three from one account later.</p>
      <RadioGroup
        className="mt-3 sm:grid-cols-1"
        variant="cards"
        aria-labelledby="role-label"
        options={ROLE_OPTIONS}
        value={role}
        onValueChange={(v) =>
          form.setValue("role", v as DemoRole, { shouldValidate: true, shouldDirty: true })
        }
      />
      {form.formState.errors.role ? (
        <p role="alert" className="mt-2 text-caption text-danger">
          {form.formState.errors.role.message}
        </p>
      ) : null}
      <div className="mt-6 flex flex-wrap items-center gap-4">
        <Button type="submit" size="lg">
          Continue
        </Button>
        <Button type="button" variant="link" onClick={onBack}>
          Back
        </Button>
      </div>
    </form>
  );
}
