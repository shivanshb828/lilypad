"use client";

import { RequireSession } from "@/components/demo/require-session";
import { Suggestions } from "./suggestions";

export function SuggestionsScreen() {
  return (
    <RequireSession roles={["tenant"]} next="/ponds/suggestions">
      {(session) => (
        <div className="container-site pb-12 md:pb-16">
          <h1 className="mt-3 max-w-3xl font-display text-display-lg">Who fits you</h1>
          <p className="mt-4 max-w-xl text-lead text-muted">
            Scored out of 100 on dates, budget, company, and how you live. You see why someone fits,
            never their answers.
          </p>
          <div className="mt-10">
            <Suggestions session={session} />
          </div>
        </div>
      )}
    </RequireSession>
  );
}
