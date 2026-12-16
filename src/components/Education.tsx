import { siGooglemaps } from "simple-icons";
import { site } from "@/content/site";
import SplitHeading from "./SplitHeading";
import BrandIcon from "./BrandIcon";

export default function Education() {
  return (
    <section id="education" aria-labelledby="edu-title" className="container-x py-32">
      <p className="label mb-2">Education</p>
      <SplitHeading as="h2" className="font-display text-4xl md:text-6xl font-semibold mb-16">
        <span id="edu-title">Where I study</span>
      </SplitHeading>
      <ol className="border-t border-line">
        {site.education.map((e) => (
          <li key={e.course} className="grid gap-x-8 gap-y-2 border-b border-line py-8 md:grid-cols-[9rem_1fr_auto] md:items-baseline">
            <span className="label">{e.years}</span>
            <div>
              <h3 className="font-display text-2xl md:text-3xl font-medium">{e.course}</h3>
              <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-muted">
                <span>{e.school}</span>
                {e.map && (
                  <a
                    href={e.map}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm text-accent/80 transition-colors hover:text-accent"
                  >
                    <BrandIcon icon={siGooglemaps} className="size-3.5" /> View on Google Maps
                  </a>
                )}
              </p>
            </div>
            {/^\d/.test(e.result) ? (
              <span className="font-display text-2xl md:text-3xl font-medium tabular-nums md:text-right">{e.result}</span>
            ) : (
              <span className="inline-flex w-fit items-center gap-2 border border-accent/40 px-3 py-1 text-xs uppercase tracking-[0.18em] text-accent md:justify-self-end">
                <span aria-hidden="true" className="soon-dot size-1.5 rounded-full bg-accent shadow-[0_0_10px_var(--accent)]" />
                {e.result}
              </span>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
