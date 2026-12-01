"use client";

import { useState } from "react";
import { Button, EmptyState, Field, Input, Modal, useToast } from "@/components/ui";
import type { EmployerAccountView } from "@/lib/employer/invites";
import { PrivacyLine } from "./privacy-line";

export function OfficesTab({ account }: { account: EmployerAccountView }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState<{ name: string; addressLine1: string }[]>([]);
  const offices = [
    ...account.offices.map((o) => ({
      name: o.name,
      addressLine1: o.addressLine1,
      place: `${o.city}, ${o.state}`,
    })),
    ...added.map((o) => ({ ...o, place: "Address pending review" })),
  ];

  function submit() {
    if (name.trim().length < 2 || address.trim().length < 5) {
      setError("Give the office a name and a street address.");
      return;
    }
    setError(null);
    setAdded((prev) => [...prev, { name: name.trim(), addressLine1: address.trim() }]);
    toast({
      title: `${name.trim()} added`,
      description:
        "New invites can be assigned to it. Commute scoring starts once the address is confirmed.",
      variant: "success",
    });
    setName("");
    setAddress("");
    setOpen(false);
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-display-sm">Offices</h2>
          <p className="mt-1 max-w-xl text-sm text-muted">
            Commute matching and the &ldquo;distance to office&rdquo; sort use these addresses. An
            intern&rsquo;s office is prefilled from their invite.
          </p>
        </div>
        <Button variant="secondary" onClick={() => setOpen(true)}>
          Add office
        </Button>
      </div>

      {offices.length === 0 ? (
        <EmptyState
          className="mt-6"
          title="No offices yet."
          body="Add the address interns commute to, and their housing suggestions are ranked by that commute."
        />
      ) : (
        <ul className="mt-6 divide-y divide-border border-y border-border">
          {offices.map((o) => (
            <li key={o.name} className="grid gap-1 py-4 sm:grid-cols-12 sm:items-baseline">
              <p className="font-medium text-pond-ink sm:col-span-4">{o.name}</p>
              <p className="text-sm text-muted sm:col-span-5">{o.addressLine1}</p>
              <p className="text-sm text-muted sm:col-span-3 sm:text-right">{o.place}</p>
            </li>
          ))}
        </ul>
      )}

      <Modal
        open={open}
        onOpenChange={setOpen}
        title="Add office"
        description="The address is geocoded and used only for commute scoring."
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={submit}>Save office</Button>
          </>
        }
      >
        <div className="grid gap-5">
          <Field label="Office name" required>
            {(c) => (
              <Input
                {...c}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Downtown office"
              />
            )}
          </Field>
          <Field label="Street address" error={error} required>
            {(c) => (
              <Input
                {...c}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                autoComplete="street-address"
              />
            )}
          </Field>
        </div>
      </Modal>
      <PrivacyLine />
    </div>
  );
}
