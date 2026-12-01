import { Footer } from "@/components/site/footer";

/** Marketing pages: homepage, city pages, guides. The header is rendered per page so the homepage can overlay it on the hero. */
export default function MarketingLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      {children}
      <Footer />
    </>
  );
}
