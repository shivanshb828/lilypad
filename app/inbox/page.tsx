import { Suspense, ViewTransition } from "react";
import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { Inbox } from "@/components/messaging/inbox";

export const metadata = { title: "Inbox" };

/** Server shell; threads and the `listing` query param resolve on the client. */
export default function InboxPage() {
  return (
    <>
      <Header />
      <main id="main" className="flex-1">
        <ViewTransition default="none">
          <Suspense fallback={<div className="min-h-[60svh]" aria-busy="true" />}>
            <Inbox />
          </Suspense>
        </ViewTransition>
      </main>
      <Footer />
    </>
  );
}
