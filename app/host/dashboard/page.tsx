import { Suspense } from "react";
import { Header } from "@/components/site/header";
import { HostDashboard } from "@/components/host/host-dashboard";

export const metadata = { title: "Host dashboard" };

export default function HostDashboardPage() {
  return (
    <>
      <Header />
      <main id="main" className="container-site py-10 md:py-14">
        <Suspense fallback={<div className="min-h-[40svh]" aria-busy="true" />}>
          <HostDashboard />
        </Suspense>
      </main>
    </>
  );
}
