"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[app] unhandled error", { digest: error.digest, message: error.message });
  }, [error]);

  return (
    <main className="container-site flex min-h-svh flex-col items-start justify-center py-24">
      <p className="eyebrow">Something broke</p>
      <h1 className="mt-4 font-display text-display-lg">We could not load this page.</h1>
      <p className="mt-4 max-w-md text-lead text-muted">
        Try again. If it keeps happening, email support and include this code:{" "}
        {error.digest ?? "none"}.
      </p>
      <Button className="mt-8" onClick={reset}>
        Try again
      </Button>
    </main>
  );
}
