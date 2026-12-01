import { Suspense } from "react";
import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { EmployerDashboardGate } from "@/components/employer/dashboard-gate";

export const metadata = {
  title: "Employer dashboard",
  description: "Invites, offices, stipends, and aggregate placement for your intern program.",
};

export default function EmployerPage() {
  return (
    <>
      <Header />
      <main className="container-site pt-10 pb-24 md:pt-14 md:pb-32">
        <Suspense fallback={<div className="min-h-[40svh]" aria-busy="true" />}>
          <EmployerDashboardGate />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
