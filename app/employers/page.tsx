import Link from "next/link";
import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { ClipReveal, ImageReveal, LineReveal } from "@/components/motion";
import { buttonClassName } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { MARKETING_IMAGES, unsplash } from "@/lib/images";
import { formatCents } from "@/lib/format";
import { SEED_COMPANIES } from "@/db/seed/data";
import { accountFor, invitesFor } from "@/lib/employer/invites";
import { aggregateCounts, placementRows } from "@/lib/employer/aggregate";

export const metadata = {
  title: "For employers",
  description:
    "Verify your intern class, fund housing stipends into Lilypad, and see placement progress in aggregate. No platform fee for employers in the pilot.",
};

const ROWS = [
  {
    index: "01",
    eyebrow: "Verify your intern class",
    lines: ["Paste the emails.", "Every intern arrives verified."],
    body: "Upload a CSV or paste a list of addresses with a cohort and an office. Each intern gets an invite link; accepting it marks them a verified intern of your company, so hosts see a company name next to the request instead of a stranger. Interns who have not accepted stay pending until you revoke them.",
  },
  {
    index: "02",
    eyebrow: "Fund a stipend",
    lines: ["Put the stipend where", "the rent is paid."],
    body: "Pledge a housing stipend per intern and fund it with one payment. It is applied automatically to that intern's deposit, first month, and recurring rent before their card is charged. The host is paid the full rent and never learns a stipend existed. Unused money comes back 30 days after the program ends.",
  },
  {
    index: "03",
    eyebrow: "See placement in aggregate",
    lines: ["Know how many are housed.", "Not where."],
    body: "The dashboard shows counts by status and stipend totals: invited, accepted, searching, housed; pledged, funded, applied, remaining. Export it as a two-column CSV. Nothing in it can be traced to an address, a host, or a payment.",
  },
];

const SEE = [
  "Counts of interns by status: invited, accepted, searching, housed",
  "Each invite's email, cohort, office, stipend amount, and whether it was accepted",
  "Stipend totals: pledged, funded, applied, remaining",
  "The offices you added, used for commute matching",
];

const DO_NOT_SEE = [
  "Which listing or neighborhood any intern chose",
  "A host's name, address, or anything about the unit",
  "What any intern pays, their card, or their payment history",
  "Pond-mates, matching answers, or messages",
];

export default function EmployersPage() {
  const sample = SEED_COMPANIES[0]!;
  const counts = aggregateCounts(invitesFor(accountFor(sample.slug, sample.name), []));
  const rows = placementRows(counts);

  return (
    <>
      <Header />
      <main>
        <section className="container-site pt-14 pb-20 md:pt-24 md:pb-28">
          <div className="grid items-end gap-12 md:grid-cols-12">
            <div className="md:col-span-7">
              <p className="eyebrow">For employers</p>
              <LineReveal
                as="h1"
                immediate
                lines={["Give your interns housing", "that is verified before day one."]}
                className="mt-4 font-display text-display-xl"
              />
              <ClipReveal direction="up" immediate delay={0.3} duration={0.8}>
                <p className="mt-6 max-w-xl text-lead text-muted">
                  Bring your intern class to Lilypad. They get verified, matched, and protected; you
                  get a count of who is housed, without ever seeing where.
                </p>
                <div className="mt-8 flex flex-wrap gap-3">
                  <Link href="/employers/signup" className={buttonClassName("primary", "lg")}>
                    Set up your intern program
                  </Link>
                  <Link
                    href="/login?role=employer_admin&next=%2Femployer"
                    className={buttonClassName("secondary", "lg")}
                  >
                    Sign in as an employer
                  </Link>
                </div>
              </ClipReveal>
            </div>
            <div className="md:col-span-5">
              <ImageReveal
                src={unsplash(MARKETING_IMAGES.employers.id, { w: 1600 })}
                alt={MARKETING_IMAGES.employers.alt}
                sizes="(min-width: 768px) 40vw, 100vw"
                wrapperClassName="aspect-[4/5] rounded-sm"
                direction="right"
                immediate
                priority
              />
            </div>
          </div>
        </section>

        <section
          className="border-t border-border bg-white py-20 md:py-28"
          aria-labelledby="how-heading"
        >
          <div className="container-site">
            <h2 id="how-heading" className="sr-only">
              How it works for employers
            </h2>
            <div className="flex flex-col gap-20 md:gap-24">
              {ROWS.map((r) => (
                <article
                  key={r.index}
                  className="grid gap-6 border-t border-border pt-10 md:grid-cols-12 md:gap-12"
                >
                  <div className="md:col-span-4">
                    <ClipReveal direction="up" duration={0.8}>
                      <p className="font-display text-display-sm text-moss-400">{r.index}</p>
                      <p className="eyebrow mt-4">{r.eyebrow}</p>
                    </ClipReveal>
                  </div>
                  <div className="md:col-span-8">
                    <LineReveal as="h3" lines={r.lines} className="font-display text-display-md" />
                    <ClipReveal direction="up" delay={0.2} duration={0.8}>
                      <p className="mt-6 max-w-2xl text-[17px] leading-relaxed text-muted">
                        {r.body}
                      </p>
                    </ClipReveal>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="container-site py-20 md:py-28" aria-labelledby="privacy-heading">
          <div className="grid gap-12 md:grid-cols-12">
            <div className="md:col-span-5">
              <p className="eyebrow">Privacy, exactly</p>
              <h2 id="privacy-heading" className="mt-3 font-display text-display-lg">
                What you see, and what you never do.
              </h2>
              <p className="mt-6 max-w-md text-[17px] leading-relaxed text-muted">
                Interns are adults renting a home. Your dashboard is built from counts and sums
                only, and the database refuses any query from an employer account that would return
                an intern&rsquo;s listing, booking, or payment. This is enforced in row-level
                security, not just hidden in the interface.
              </p>
            </div>
            <div className="grid gap-10 sm:grid-cols-2 md:col-span-6 md:col-start-7">
              <div>
                <p className="eyebrow text-pad-deep">You see</p>
                <ul className="mt-4 divide-y divide-border border-y border-border">
                  {SEE.map((s) => (
                    <li key={s} className="py-3 text-[15px] leading-relaxed text-pond-ink">
                      {s}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="eyebrow text-lotus-deep">You never see</p>
                <ul className="mt-4 divide-y divide-border border-y border-border">
                  {DO_NOT_SEE.map((s) => (
                    <li key={s} className="py-3 text-[15px] leading-relaxed text-pond-ink">
                      {s}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        <section
          className="border-t border-border bg-white py-20 md:py-28"
          aria-labelledby="sample-heading"
        >
          <div className="container-site grid gap-12 md:grid-cols-12">
            <div className="md:col-span-5">
              <p className="eyebrow">The dashboard</p>
              <h2 id="sample-heading" className="mt-3 font-display text-display-lg">
                This is all of it.
              </h2>
              <p className="mt-6 max-w-md text-[17px] leading-relaxed text-muted">
                {sample.name}&rsquo;s summer program: {counts.invited} interns invited, and this is
                the entire view a recruiter gets.
              </p>
            </div>
            <div className="md:col-span-7">
              <ClipReveal direction="up" duration={0.9}>
                <Card>
                  <CardBody className="p-6 md:p-8">
                    <div className="flex flex-wrap items-baseline justify-between gap-4">
                      <p className="font-display text-display-sm">{sample.employerAccount.name}</p>
                      <p className="text-caption text-muted">Aggregate only</p>
                    </div>
                    <dl className="mt-6 grid grid-cols-2 gap-6 border-y border-border py-6 sm:grid-cols-4">
                      <Stat label="Invited" value={counts.invited} />
                      <Stat label="Accepted" value={counts.accepted} />
                      <Stat label="Housed" value={counts.housed} />
                      <Stat label="Searching" value={counts.searching} />
                    </dl>
                    <ul className="mt-6 space-y-3">
                      {rows.map((r) => (
                        <li
                          key={r.key}
                          className="grid grid-cols-[9rem_1fr_2rem] items-center gap-3 text-sm"
                        >
                          <span className="text-muted">{r.label}</span>
                          <span className="h-2 w-full bg-moss-100">
                            <span
                              className="block h-2 bg-pad-deep"
                              style={{ width: `${Math.round(r.share * 100)}%` }}
                            />
                          </span>
                          <span className="text-right tabular-nums">{r.count}</span>
                        </li>
                      ))}
                    </ul>
                    <dl className="mt-6 grid grid-cols-3 gap-6 border-t border-border pt-6">
                      <Stat
                        label="Stipend pledged"
                        value={formatCents(counts.stipendPledgedCents)}
                      />
                      <Stat label="Funded" value={formatCents(counts.stipendFundedCents)} />
                      <Stat label="Applied" value={formatCents(counts.stipendAppliedCents)} />
                    </dl>
                  </CardBody>
                </Card>
              </ClipReveal>
            </div>
          </div>
        </section>

        <section className="container-site py-20 md:py-28" aria-labelledby="pricing-heading">
          <div className="grid gap-8 border-y border-border py-12 md:grid-cols-12 md:items-center">
            <div className="md:col-span-8">
              <p className="eyebrow">Pricing</p>
              <h2 id="pricing-heading" className="mt-3 font-display text-display-md">
                No platform fee for employers in the pilot. Stipends are funded at face value.
              </h2>
              <p className="mt-4 max-w-2xl text-[17px] text-muted">
                A $1,500 stipend costs $1,500. Lilypad earns its 6% fee from rent, the same as for
                any tenant. Unused stipend money is returned 30 days after your program end date.
              </p>
            </div>
            <div className="md:col-span-4 md:justify-self-end">
              <Link href="/employers/signup" className={buttonClassName("primary", "lg")}>
                Set up your intern program
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div>
      <dt className="eyebrow">{label}</dt>
      <dd className="mt-1.5 font-display text-display-sm text-pond-ink tabular-nums">{value}</dd>
    </div>
  );
}
