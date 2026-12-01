import Link from "next/link";
import { ClipReveal, LineReveal } from "@/components/motion";
import { buttonClassName } from "@/components/ui/button";

const STEPS = [
  {
    n: "1",
    title: "List in ten minutes",
    body: "Photos, dates, price, house rules. We show your original rent next to the sublet price so the discount is obvious.",
  },
  {
    n: "2",
    title: "Accept a verified tenant",
    body: "Every request comes from a verified student or intern. Your street address stays hidden until you accept.",
  },
  {
    n: "3",
    title: "Get paid every month",
    body: "Deposit and first month are collected before move-in and released 48 hours after. Rent lands in your bank each month through Stripe.",
  },
];

export function HostsSection() {
  return (
    <section className="bg-pad-deep py-24 text-white md:py-32" aria-labelledby="hosts-heading">
      <div className="container-site grid gap-12 md:grid-cols-12 md:gap-16">
        <div className="md:col-span-5">
          <p className="eyebrow text-pad-mist/80">For students subletting</p>
          <LineReveal
            as="h2"
            lines={["Going home for", "the summer?"]}
            className="mt-3 font-display text-display-lg text-white"
          />
          <h2 id="hosts-heading" className="sr-only">
            For hosts
          </h2>
          <ClipReveal direction="up" delay={0.2} duration={0.8}>
            <p className="mt-6 max-w-md text-[17px] leading-relaxed text-pad-mist/90">
              Cover your rent with a verified intern instead of a stranger from a group chat. You
              set the price and the rules.
            </p>
            <Link
              href="/host"
              className={buttonClassName(
                "secondary",
                "lg",
                "mt-8 border-white text-white hover:bg-white hover:text-pond-ink",
              )}
            >
              List your place
            </Link>
          </ClipReveal>
        </div>
        <ol className="md:col-span-6 md:col-start-7">
          {STEPS.map((s, i) => (
            <li key={s.n} className="border-t border-white/20 py-7 first:border-t-0 md:first:pt-0">
              <ClipReveal direction="up" delay={0.1 + i * 0.1} duration={0.8}>
                <div className="grid grid-cols-[3rem_1fr] gap-4">
                  <span className="font-display text-display-sm text-lotus">{s.n}</span>
                  <div>
                    <h3 className="font-display text-display-sm text-white">{s.title}</h3>
                    <p className="mt-2 text-[15px] leading-relaxed text-pad-mist/85">{s.body}</p>
                  </div>
                </div>
              </ClipReveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
