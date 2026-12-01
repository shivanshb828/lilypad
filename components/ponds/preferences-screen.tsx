"use client";

import { RequireSession } from "@/components/demo/require-session";
import { PreferencesForm } from "./preferences-form";

export function PreferencesScreen() {
  return (
    <RequireSession roles={["tenant"]} next="/ponds/preferences">
      {(session) => (
        <div className="container-site pb-12 md:pb-16">
          <h1 className="mt-3 max-w-3xl font-display text-display-lg">Your matching preferences</h1>
          <p className="mt-4 max-w-xl text-lead text-muted">
            Dates, budget, and commute are hard limits. How you live is scored, and only the
            explanation is shared.
          </p>
          <div className="mt-10">
            <PreferencesForm session={session} />
          </div>
        </div>
      )}
    </RequireSession>
  );
}
