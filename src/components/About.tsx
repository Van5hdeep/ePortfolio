import { site } from "@/content/site";
import SplitHeading from "./SplitHeading";

export default function About() {
  return (
    <section id="about" aria-labelledby="about-title" className="container-x py-32">
      <div className="grid gap-12 md:grid-cols-2 md:gap-20 items-start">
        <div
          role="img"
          aria-label="Portrait placeholder"
          className="relative aspect-[4/5] w-full overflow-hidden border border-line bg-[radial-gradient(ellipse_at_30%_20%,#1c2a35,#0a0a0b_70%)]"
        >
          <div className="absolute inset-0 dot-pattern opacity-70" />
          <span className="absolute bottom-5 left-5 label">Portrait placeholder</span>
        </div>
        <div>
          <p className="label mb-2">About</p>
          <SplitHeading as="h2" className="font-display text-4xl md:text-6xl font-semibold mb-8">
            <span id="about-title">About placeholder</span>
          </SplitHeading>
          <div className="flex flex-col gap-5 text-lg text-muted max-w-xl">
            {site.about.map((p, i) => <p key={i}>{p}</p>)}
          </div>
          <ul className="mt-10 flex flex-wrap gap-2" aria-label="Skills">
            {site.skills.map((s, i) => (
              <li key={i} className="border border-line px-4 py-1.5 text-sm text-muted hover:text-accent hover:border-accent/50 transition-colors">{s}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
