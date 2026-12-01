"use client";

import { useMemo, useState } from "react";
import { Button, Field, Input, Modal, Textarea, useToast } from "@/components/ui";
import { parseInviteInput } from "@/lib/employer/csv";
import { demo } from "@/lib/demo/store";

/**
 * Paste emails or a CSV with an `email,cohort,office` header. Shows a live
 * preview count, then adds each valid row to the browser store.
 */
export function AddInternsModal({
  open,
  onOpenChange,
  defaultCohort,
  existingEmails,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultCohort: string;
  existingEmails: Set<string>;
}) {
  const { toast } = useToast();
  const [text, setText] = useState("");
  const [cohort, setCohort] = useState(defaultCohort);

  const parsed = useMemo(() => parseInviteInput(text), [text]);
  const fresh = parsed.rows.filter((r) => !existingEmails.has(r.email));
  const alreadyInvited = parsed.rows.length - fresh.length;

  function submit() {
    if (fresh.length === 0) return;
    for (const row of fresh) demo.addInvite(row.email, row.cohort ?? cohort.trim() ?? "");
    toast({
      title: `${fresh.length} ${fresh.length === 1 ? "intern" : "interns"} invited`,
      description:
        "Each one gets a link to accept. Open any link from the table to see what they see.",
      variant: "success",
    });
    setText("");
    onOpenChange(false);
  }

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Add interns"
      description="Paste email addresses, or a CSV with the header email,cohort,office."
      className="max-w-xl"
      footer={
        <>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={fresh.length === 0}>
            {fresh.length === 0
              ? "Add interns"
              : `Add ${fresh.length} ${fresh.length === 1 ? "intern" : "interns"}`}
          </Button>
        </>
      }
    >
      <div className="grid gap-5">
        <Field label="Cohort" hint="Applied to rows that do not carry their own cohort.">
          {(c) => <Input {...c} value={cohort} onChange={(e) => setCohort(e.target.value)} />}
        </Field>
        <Field label="Emails or CSV" required>
          {(c) => (
            <Textarea
              {...c}
              rows={7}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={
                "leila.hassan@mit.edu, daniel.kim@gatech.edu\nor\nemail,cohort,office\n..."
              }
              spellCheck={false}
            />
          )}
        </Field>
        <p role="status" aria-live="polite" className="text-sm text-muted">
          {text.trim() === "" ? (
            "Nothing pasted yet."
          ) : (
            <>
              <span className="text-pond-ink">{fresh.length} ready to invite</span>
              {parsed.mode === "csv" ? " from CSV" : null}
              {alreadyInvited > 0 ? `, ${alreadyInvited} already invited` : null}
              {parsed.duplicates.length > 0 ? `, ${parsed.duplicates.length} repeated` : null}
              {parsed.invalid.length > 0 ? (
                <>
                  , {parsed.invalid.length} not an email:{" "}
                  <span className="text-danger">{parsed.invalid.slice(0, 3).join(", ")}</span>
                  {parsed.invalid.length > 3 ? ", ..." : null}
                </>
              ) : null}
              .
            </>
          )}
        </p>
      </div>
    </Modal>
  );
}
