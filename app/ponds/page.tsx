import Link from "next/link";
import { Suspense } from "react";
import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { LineReveal } from "@/components/motion";
import { buttonClassName } from "@/components/ui/button";
import { PondsList } from "@/components/ponds/ponds-list";

export const metadata = {
  title: "Ponds",
  description:
    "Group housing for interns. Set your dates, budget, office, and how you live; Lilypad suggests pond-mates with an explained score and the pond books a whole unit together.",
};

export default function PondsPage() {
  return (
    <>
      <Header />
      <main id="main">
        <section className="container-site border-b border-border py-16 md:py-24">
          <p className="eyebrow">Ponds</p>
          <LineReveal
            as="h1"
            immediate
            className="mt-4 max-w-4xl font-display text-display-lg"
            lines={["Three bedrooms, three interns,", "one booking."]}
          />
          <div className="mt-10 grid gap-8 md:grid-cols-3">
            <div>
              <h2 className="font-display text-display-sm">What a pond is</h2>
              <p className="mt-3 text-muted">
                A pond is a small group of interns who book a multi-bedroom unit together. One
                person starts it with a city, dates, a group size, and a per-person budget. Others
                apply or are invited. When the group is set, the lead locks it and the pond sends
                the host one booking request. Each member pays their own share through Lilypad.
              </p>
            </div>
            <div>
              <h2 className="font-display text-display-sm">How matching works</h2>
              <p className="mt-3 text-muted">
                Dates: your windows must overlap after flex days, and the longer the shared window,
                the better. Budget: the per-person share has to sit inside everyone&apos;s range.
                Commute: once a unit is chosen, each person&apos;s estimated minutes to their office
                count. Company: same employer scores full, same office city scores half. Lifestyle:
                sleep schedule, tidiness, guests, and smoking are compared pairwise. The result is
                one score out of 100 with every part shown.
              </p>
            </div>
            <div>
              <h2 className="font-display text-display-sm">What stays private</h2>
              <p className="mt-3 text-muted">
                Your answers about sleep, tidiness, guests, smoking, and gender are never shown to
                anyone. Other people see why you fit (&quot;Strong match on sleep schedule&quot;),
                your first name, university, employer, and the introduction you write. You see why
                someone fits, never their answers.
              </p>
            </div>
          </div>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link href="/ponds/preferences" className={buttonClassName("primary", "md")}>
              Set your preferences
            </Link>
            <Link href="/ponds/new" className={buttonClassName("secondary", "md")}>
              Start a pond
            </Link>
            <Link href="/ponds/suggestions" className={buttonClassName("link", "md", "ml-2")}>
              See who fits you
            </Link>
          </div>
        </section>
        <Suspense
          fallback={<div className="container-site min-h-[24rem] py-16" aria-busy="true" />}
        >
          <PondsList />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
