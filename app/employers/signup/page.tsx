import Link from "next/link";
import { Suspense } from "react";
import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { LineReveal } from "@/components/motion";
import { EmployerSignupForm } from "@/components/employer/signup-form";

export const metadata = {
  title: "Employer sign-up",
  description: "Create an employer account for your intern class.",
};

export default function EmployerSignupPage() {
  return (
    <>
      <Header />
      <main className="container-site pt-14 pb-24 md:pt-20 md:pb-32">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-4">
            <p className="eyebrow">For employers</p>
            <LineReveal
              as="h1"
              immediate
              lines={["Set up your", "intern program."]}
              className="mt-4 font-display text-display-lg"
            />
            <p className="mt-6 text-[17px] leading-relaxed text-muted">
              Five minutes. Use your work email; if your company already has an account you can join
              it instead.
            </p>
            <ul className="mt-8 space-y-3 border-t border-border pt-6 text-sm text-muted">
              <li>No platform fee for employers in the pilot.</li>
              <li>Stipends are funded at face value and returned if unused.</li>
              <li>
                You see counts, never addresses.{" "}
                <Link
                  href="/employers"
                  className="text-water-iris underline-offset-4 hover:underline"
                >
                  What employers see
                </Link>
              </li>
            </ul>
          </div>
          <div className="lg:col-span-7 lg:col-start-6">
            <Suspense fallback={<div className="min-h-[32rem]" aria-busy="true" />}>
              <EmployerSignupForm />
            </Suspense>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
