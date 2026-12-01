"use client";

import { useState, type FormEvent } from "react";
import { Button, Field, Input, Select, Textarea, useToast } from "@/components/ui";
import { useDemoHydrated } from "@/lib/demo/store";

const ROLES = [
  { value: "tenant", label: "Intern or student looking for housing" },
  { value: "host", label: "Student subletting a place" },
  { value: "employer", label: "Employer or recruiter" },
  { value: "report", label: "Reporting a listing or a person" },
  { value: "other", label: "Something else" },
];

type Errors = Partial<Record<"name" | "email" | "role" | "message", string>>;

/** Contact form. Demo mode: validates, toasts "Sent", and clears; nothing leaves the browser. */
export function ContactForm() {
  const { toast } = useToast();
  const hydrated = useDemoHydrated();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Errors>({});

  function submit(e: FormEvent) {
    e.preventDefault();
    const next: Errors = {};
    if (name.trim().length < 2) next.name = "Enter your name";
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email.trim())) next.email = "Enter a valid email";
    if (!role) next.role = "Tell us who you are so the right person answers";
    if (message.trim().length < 10) next.message = "Add a few more words so we can help";
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    toast({
      title: "Sent",
      description: "A person answers within one business day.",
      variant: "success",
    });
    setName("");
    setEmail("");
    setRole("");
    setMessage("");
  }

  if (!hydrated) return <div className="min-h-[28rem]" aria-busy="true" />;

  return (
    <form onSubmit={submit} noValidate aria-label="Contact Lilypad" className="grid gap-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Your name" error={errors.name} required>
          {(c) => (
            <Input
              {...c}
              name="name"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          )}
        </Field>
        <Field label="Email" error={errors.email} required>
          {(c) => (
            <Input
              {...c}
              type="email"
              name="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          )}
        </Field>
      </div>
      <Field label="I am" error={errors.role} required>
        {(c) => (
          <Select
            {...c}
            name="role"
            options={ROLES}
            value={role}
            onValueChange={setRole}
            placeholder="Pick one"
          />
        )}
      </Field>
      <Field
        label="Message"
        error={errors.message}
        hint="If you are reporting a listing or a person, include the link and what happened."
        required
      >
        {(c) => (
          <Textarea
            {...c}
            name="message"
            rows={6}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
        )}
      </Field>
      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" size="lg">
          Send
        </Button>
        <p className="text-caption text-muted">Replies come from the address you enter.</p>
      </div>
    </form>
  );
}
