"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { RadioGroup } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";

const REASONS = [
  { value: "not_available", label: "The listing is not actually available" },
  { value: "misleading", label: "Photos or details are misleading" },
  { value: "scam", label: "Asked to pay outside Lilypad" },
  { value: "discrimination", label: "Discriminatory requirements" },
  { value: "other", label: "Something else" },
];

export function ReportListing({ title }: { title: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<string>("");
  const [details, setDetails] = useState("");
  const { toast } = useToast();

  function submit() {
    if (!reason) return;
    setOpen(false);
    setReason("");
    setDetails("");
    toast({
      title: "Report sent",
      description: "We review reports within one business day and follow up by email.",
      variant: "success",
    });
  }

  return (
    <Modal
      open={open}
      onOpenChange={setOpen}
      title="Report this listing"
      description={title}
      trigger={
        <Button variant="link" className="text-sm text-muted">
          Report listing
        </Button>
      }
      footer={
        <>
          <Button variant="ghost" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={!reason}>
            Send report
          </Button>
        </>
      }
    >
      <p id="report-reason-label" className="text-sm font-medium text-pond-ink">
        What is wrong?
      </p>
      <RadioGroup
        className="mt-3"
        aria-labelledby="report-reason-label"
        options={REASONS}
        value={reason}
        onValueChange={setReason}
      />
      <label htmlFor="report-details" className="mt-5 block text-sm font-medium text-pond-ink">
        Anything else we should know
      </label>
      <Textarea
        id="report-details"
        className="mt-1.5"
        value={details}
        onChange={(e) => setDetails(e.target.value)}
        maxLength={1000}
        placeholder="Optional"
      />
    </Modal>
  );
}
