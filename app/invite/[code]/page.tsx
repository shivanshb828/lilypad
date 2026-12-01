import { Suspense } from "react";
import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { InviteAccept } from "@/components/employer/invite-accept";

export const metadata = {
  title: "Your employer invite",
  description: "Accept your employer's invite to become a verified intern on Lilypad.",
};

export default async function InvitePage({ params }: PageProps<"/invite/[code]">) {
  const { code } = await params;
  return (
    <>
      <Header />
      <main className="container-site pt-14 pb-24 md:pt-20 md:pb-32">
        <Suspense fallback={<div className="min-h-[40svh]" aria-busy="true" />}>
          <InviteAccept code={code} />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
