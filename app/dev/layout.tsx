import Link from "next/link";
import { Logo } from "@/components/site/logo";

/** Internal pages for reviewing primitives and components. Not linked from the site. */
export default function DevLayout({ children }: LayoutProps<"/dev">) {
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-border bg-water/95 backdrop-blur-sm">
        <div className="container-site flex h-14 items-center justify-between">
          <div className="flex items-center gap-4">
            <Logo />
            <span className="text-caption text-muted">internal</span>
          </div>
          <nav className="flex gap-6 text-sm" aria-label="Dev pages">
            <Link href="/dev/motion" className="hover:underline">
              Motion
            </Link>
            <Link href="/dev/ui" className="hover:underline">
              UI
            </Link>
          </nav>
        </div>
      </header>
      {children}
    </>
  );
}
