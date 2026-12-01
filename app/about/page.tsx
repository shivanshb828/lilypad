import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { Differentiators } from "@/components/marketing/differentiators";
import { HostsSection } from "@/components/marketing/hosts-section";
import { EmployersCta } from "@/components/marketing/employers-cta";

export const metadata = {
  title: "About",
  description:
    "What Lilypad does for interns, the students they sublet from, and the companies that hire them.",
};

export default function AboutPage() {
  return (
    <>
      <Header />
      <main id="main">
        <section className="container-site pt-20 md:pt-28">
          <p className="eyebrow">About Lilypad</p>
          <h1 className="mt-3 max-w-3xl font-display text-display-lg">
            Verified summer housing for interns, and a safe way for students to sublet.
          </h1>
        </section>
        <Differentiators />
        <HostsSection />
        <EmployersCta />
      </main>
      <Footer />
    </>
  );
}
