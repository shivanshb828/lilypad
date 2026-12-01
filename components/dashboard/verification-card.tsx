"use client";

import { useState } from "react";
import { Button, Card, CardBody, CardTitle, Modal, Tag, useToast } from "@/components/ui";
import { Field } from "@/components/ui/field";
import { inputClassName } from "@/components/ui/input";
import type { DemoSession } from "@/lib/demo/store";
import { getCompany, getUniversity } from "@/lib/demo/data";
import { formatCents } from "@/lib/format";

export function VerificationCard({ session }: { session: DemoSession }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const university = session.universitySlug ? getUniversity(session.universitySlug) : undefined;
  const company = session.companySlug ? getCompany(session.companySlug) : undefined;

  function submit() {
    if (!fileName) {
      setError("Choose a PDF or image of your offer letter");
      return;
    }
    setOpen(false);
    setFileName(null);
    setError(null);
    toast({
      title: "Received",
      description: "An admin reviews within 2 business days and emails you either way.",
    });
  }

  return (
    <Card>
      <CardBody>
        <CardTitle>Verification</CardTitle>
        <dl className="mt-4 divide-y divide-border text-sm">
          <div className="flex items-center justify-between gap-4 py-3">
            <dt className="text-pond-ink">
              Student (.edu)
              <span className="block text-caption text-muted">
                {university ? university.name : session.email}
              </span>
            </dt>
            <dd>
              {session.isEduVerified ? <Tag tone="green">Verified</Tag> : <Tag>Not verified</Tag>}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4 py-3">
            <dt className="text-pond-ink">
              Intern
              <span className="block text-caption text-muted">
                {company ? `${company.name} invite` : "Employer invite or offer letter"}
              </span>
            </dt>
            <dd>
              {session.isInternVerified ? <Tag tone="green">Verified</Tag> : <Tag>Pending</Tag>}
            </dd>
          </div>
          {company ? (
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="text-pond-ink">
                Housing stipend
                <span className="block text-caption text-muted">
                  From {company.name}, applied at checkout
                </span>
              </dt>
              <dd className="tabular-nums">
                {formatCents(company.employerAccount.defaultStipendCents)}
              </dd>
            </div>
          ) : null}
        </dl>
        {!session.isInternVerified ? (
          <>
            <p className="mt-4 text-sm text-muted">
              Verified interns get a badge hosts can see and can use an employer stipend. If your
              employer is not on Lilypad, upload your offer letter.
            </p>
            <Button variant="secondary" size="sm" className="mt-4" onClick={() => setOpen(true)}>
              Upload offer letter
            </Button>
          </>
        ) : null}
      </CardBody>
      <Modal
        open={open}
        onOpenChange={(o) => {
          setOpen(o);
          if (!o) setError(null);
        }}
        title="Upload your offer letter"
        description="PDF or image. We check the employer, dates, and your name, then delete the file."
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={submit}>Send for review</Button>
          </>
        }
      >
        <Field
          label="Offer letter"
          required
          error={error}
          hint={fileName ? `Selected: ${fileName}` : "PDF, PNG, or JPG up to 10 MB."}
        >
          {(c) => (
            <input
              {...c}
              type="file"
              accept=".pdf,image/png,image/jpeg"
              className={`${inputClassName} py-2 file:mr-3 file:rounded-xs file:border-0 file:bg-pad-mist file:px-2 file:py-1 file:text-sm file:text-pad-deep`}
              onChange={(e) => {
                setFileName(e.target.files?.[0]?.name ?? null);
                setError(null);
              }}
            />
          )}
        </Field>
      </Modal>
    </Card>
  );
}
