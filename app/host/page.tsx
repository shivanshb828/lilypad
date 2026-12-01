import Link from "next/link";
import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { ClipReveal, ImageReveal, LineReveal } from "@/components/motion";
import { buttonClassName } from "@/components/ui/button";
import { HostFaq } from "@/components/host/host-faq";
import { MARKETING_IMAGES, unsplash } from "@/lib/images";

export const metadata = {
  title: "List your place",
  description:
    "Sublet your place to a verified intern for the summer. You set the price, the tenant pays the fee, and rent is held by Lilypad until move-in is confirmed.",
};

const STEPS = [
  {
    title: "List your place",
    body: "Photos, dates, your current rent and the sublet price, room details, house rules. About ten minutes. Your street address stays hidden until you accept someone.",
  },
  {
    title: "Accept a verified tenant",
    body: "Every request comes from a student with a verified .edu email or an intern verified through their employer. You see their name, school, company, and dates before you decide.",
  },
  {
    title: "Get paid through Stripe",
    body: "The deposit and first month are collected at booking and released to your bank account 48 hours after check-in. Later months arrive on the 1st of each period.",
  },
];

const PRICING = [
  { label: "Listing", value: "Free" },
  {
    label: "Platform fee",
    value: "None for hosts",
    note: "The tenant pays a 6% fee on each rent payment.",
  },
  {
    label: "Deposit and first month",
    value: "48 hours after move-in",
    note: "Or the moment the tenant confirms move-in, whichever is first.",
  },
  {
    label: "Later months",
    value: "On the 1st day of each period",
    note: "Charged to the tenant 3 days before, released to you on the day.",
  },
  {
    label: "Payout method",
    value: "Bank transfer via Stripe",
    note: "Set up once from your dashboard. Stripe handles identity and tax forms.",
  },
];

export default function HostPage() {
  return (
    <>
      <Header />
      <main id="main">
        <section className="container-site grid gap-10 py-16 md:grid-cols-12 md:gap-12 md:py-24">
          <div className="md:col-span-6 md:self-center">
            <p className="eyebrow">For students subletting</p>
            <LineReveal
              as="h1"
              immediate
              lines={["Going home for the summer?", "Cover your rent with", "a verified intern."]}
              className="mt-4 font-display text-display-xl text-pond-ink"
            />
            <ClipReveal immediate delay={0.3} duration={0.8}>
              <p className="mt-6 max-w-lg text-lead text-muted">
                You set the price and the rules. Lilypad verifies the tenant, holds the deposit and
                first month until they have moved in, and pays you through Stripe. Listing is free
                and the tenant pays the fee.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/host/listings/new" className={buttonClassName("primary", "lg")}>
                  List your place
                </Link>
                <Link href="/host/dashboard" className={buttonClassName("secondary", "lg")}>
                  Host dashboard
                </Link>
              </div>
            </ClipReveal>
          </div>
          <div className="md:col-span-6">
            <ImageReveal
              src={unsplash(MARKETING_IMAGES.heroAlt.id, { w: 1600 })}
              alt={MARKETING_IMAGES.heroAlt.alt}
              sizes="(min-width: 768px) 50vw, 100vw"
              wrapperClassName="aspect-[4/3] rounded-sm"
              priority
            />
          </div>
        </section>

        <section className="border-t border-border" aria-labelledby="how-heading">
          <div className="container-site py-16 md:py-24">
            <p className="eyebrow">How it works</p>
            <h2 id="how-heading" className="mt-3 max-w-2xl font-display text-display-lg">
              Three steps, one fee you never pay.
            </h2>
            <ol className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
              {STEPS.map((s, i) => (
                <li key={s.title} className="border-t border-border pt-6">
                  <ClipReveal direction="up" delay={i * 0.1} duration={0.8}>
                    <span className="font-display text-display-md text-lotus-deep">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <h3 className="mt-4 font-display text-display-sm">{s.title}</h3>
                    <p className="mt-3 text-[15px] leading-relaxed text-muted">{s.body}</p>
                  </ClipReveal>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="bg-pad-deep text-white" aria-labelledby="pricing-heading">
          <div className="container-site grid gap-10 py-16 md:grid-cols-12 md:py-24">
            <div className="md:col-span-5">
              <p className="eyebrow text-pad-mist/80">What you pay and when you are paid</p>
              <LineReveal
                as="h2"
                id="pricing-heading"
                lines={["Nothing to list.", "Nothing per booking."]}
                className="mt-3 font-display text-display-lg text-white"
              />
              <p className="mt-6 max-w-md text-[17px] leading-relaxed text-pad-mist/90">
                You receive the full sublet price every month. The 6% platform fee is added to the
                tenant&apos;s payment, not taken from yours.
              </p>
            </div>
            <dl className="md:col-span-6 md:col-start-7">
              {PRICING.map((row) => (
                <div
                  key={row.label}
                  className="grid gap-1 border-t border-white/20 py-5 sm:grid-cols-[1fr_1.2fr] sm:gap-6"
                >
                  <dt className="text-[15px] text-pad-mist/80">{row.label}</dt>
                  <dd>
                    <span className="block text-[17px] text-white">{row.value}</span>
                    {row.note ? (
                      <span className="mt-1 block text-caption text-pad-mist/75">{row.note}</span>
                    ) : null}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section
          className="container-site grid gap-10 py-16 md:grid-cols-12 md:py-24"
          aria-labelledby="faq-heading"
        >
          <div className="md:col-span-4">
            <p className="eyebrow">Questions hosts ask</p>
            <h2 id="faq-heading" className="mt-3 font-display text-display-md">
              The fine print, in plain words.
            </h2>
          </div>
          <div className="md:col-span-8">
            <HostFaq />
          </div>
        </section>

        <section className="border-t border-border">
          <div className="container-site flex flex-col items-start gap-6 py-16 md:flex-row md:items-end md:justify-between md:py-20">
            <div>
              <h2 className="font-display text-display-md">Your place, covered by September.</h2>
              <p className="mt-3 max-w-lg text-muted">
                Listing takes about ten minutes. You can pause or edit it any time from the
                dashboard.
              </p>
            </div>
            <Link href="/host/listings/new" className={buttonClassName("primary", "lg")}>
              Start your listing
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
