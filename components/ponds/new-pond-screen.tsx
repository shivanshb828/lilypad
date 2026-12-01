"use client";

import { RequireSession } from "@/components/demo/require-session";
import { NewPondForm } from "./new-pond-form";

export function NewPondScreen() {
  return (
    <RequireSession roles={["tenant"]} next="/ponds/new">
      {(session) => (
        <div className="container-site pb-12 md:pb-16">
          <h1 className="mt-3 max-w-3xl font-display text-display-lg">Start a pond</h1>
          <p className="mt-4 max-w-xl text-lead text-muted">
            A city, a window, a group size, and what each person can pay. People apply, you accept,
            and the pond books one unit together.
          </p>
          <div className="mt-10 max-w-2xl">
            <NewPondForm session={session} />
          </div>
        </div>
      )}
    </RequireSession>
  );
}
