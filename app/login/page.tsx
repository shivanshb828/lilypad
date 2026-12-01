import { Suspense, ViewTransition } from "react";
import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { LoginFlow } from "@/components/auth/login-flow";

export const metadata = { title: "Sign in" };

/** Server shell; the flow reads `next` and `role` from the query string on the client. */
export default function LoginPage() {
  return (
    <>
      <Header />
      <main id="main" className="container-site flex-1 py-16 md:py-24">
        <ViewTransition default="none">
          <Suspense fallback={<div className="min-h-[50svh]" aria-busy="true" />}>
            <LoginFlow />
          </Suspense>
        </ViewTransition>
      </main>
      <Footer />
    </>
  );
}
