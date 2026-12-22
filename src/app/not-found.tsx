import Link from "next/link";
import { site } from "@/content/site";

export const metadata = { title: `Page not found | ${site.name}` };

export default function NotFound() {
  const btn = "inline-flex min-h-11 items-center border px-6 text-sm transition-colors hover:border-accent hover:text-accent";
  return (
    <main id="main" tabIndex={-1} className="container-x flex min-h-svh flex-col items-start justify-center py-32 outline-none">
      <p className="label mb-4">404</p>
      <h1 className="font-display text-[clamp(2.75rem,9vw,8rem)] font-semibold leading-[0.95]">Page not found</h1>
      <p className="mt-6 max-w-xl text-lg text-muted">This address doesn&apos;t lead anywhere. It may have moved, or the link has a typo.</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/" className={`${btn} border-fg/60`}>Home</Link>
        <Link href="/#work" className={`${btn} border-line`}>Projects</Link>
      </div>
    </main>
  );
}
