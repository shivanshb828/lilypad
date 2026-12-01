import { Suspense } from "react";
import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { InviteAccept } from "@/components/employer/invite-accept";

export const metadata = {
  title: "Your employer invite",
  description: "Accept your employer's invite to become a verified intern on Lilypad.",
};

/** `params` is runtime data under cacheComponents, so it is read inside the Suspense boundary. */
export default function InvitePage({ params }: PageProps<"/invite/[code]">) {
  return (
    <>
      <Header />
      <main className="container-site pt-14 pb-24 md:pt-20 md:pb-32">
        <Suspense fallback={<div className="min-h-[40svh]" aria-busy="true" />}>
          <InviteFromParams params={params} />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}

async function InviteFromParams({ params }: { params: PageProps<"/invite/[code]">["params"] }) {
  const { code } = await params;
  return <InviteAccept code={code} />;
}
