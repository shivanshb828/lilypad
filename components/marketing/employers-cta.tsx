import Link from "next/link";
import { ClipReveal } from "@/components/motion";
import { buttonClassName } from "@/components/ui/button";

export function EmployersCta() {
  return (
    <section className="container-site py-24 md:py-32" aria-labelledby="employers-heading">
      <ClipReveal direction="up" duration={0.9}>
        <div className="grid gap-8 border-y border-border py-12 md:grid-cols-12 md:items-center">
          <div className="md:col-span-8">
            <p className="eyebrow">For employers</p>
            <h2 id="employers-heading" className="mt-3 font-display text-display-md">
              Bringing in an intern class this summer? Give them housing that is verified before day
              one.
            </h2>
            <p className="mt-4 max-w-2xl text-[17px] text-muted">
              Invite your interns, fund a stipend into Lilypad, and see how many have a place
              without seeing where.
            </p>
          </div>
          <div className="md:col-span-4 md:justify-self-end">
            <Link href="/employers" className={buttonClassName("primary", "lg")}>
              Talk to us about your interns
            </Link>
          </div>
        </div>
      </ClipReveal>
    </section>
  );
}
