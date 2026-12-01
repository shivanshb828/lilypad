import { Suspense } from "react";
import { Header } from "@/components/site/header";
import { TenantDashboard } from "@/components/dashboard/tenant-dashboard";

export const metadata = { title: "Your dashboard" };

export default function DashboardPage() {
  return (
    <>
      <Header />
      <main id="main" className="container-site py-10 md:py-14">
        <Suspense fallback={<div className="min-h-[40svh]" aria-busy="true" />}>
          <TenantDashboard />
        </Suspense>
      </main>
    </>
  );
}
