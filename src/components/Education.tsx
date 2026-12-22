import { siGooglemaps } from "simple-icons";
import { site } from "@/content/site";
import SplitHeading from "./SplitHeading";
import BrandIcon from "./BrandIcon";

export default function Education() {
  return (
    <section id="education" aria-labelledby="edu-title" className="container-x scroll-mt-10 pt-8 pb-8 md:pt-16 md:pb-24">
      <p className="label mb-2">Education</p>
      <SplitHeading as="h2" className="font-display text-4xl md:text-6xl font-semibold mb-8 md:mb-14">
        <span id="edu-title">Where I study</span>
      </SplitHeading>
      <ol className="border-t border-line">
        {site.education.map((e) => (
          <li key={e.course} className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 border-b border-line py-4 md:gap-x-8 md:gap-y-2 md:py-7 md:grid-cols-[9rem_1fr_auto] md:items-baseline">
            <span className="label max-md:col-span-2">{e.years}</span>
            <div>
              <h3 className="font-display text-xl md:text-3xl font-medium">{e.course}</h3>
              <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-muted">
                <span>{e.school}</span>
                {e.map && (
                  <a
                    href={e.map}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-10 items-center gap-1.5 text-sm text-accent/80 md:min-h-0 transition-colors hover:text-accent"
                  >
                    <BrandIcon icon={siGooglemaps} className="size-3.5" /> View on Google Maps
                  </a>
                )}
              </p>
            </div>
            {/^\d/.test(e.result) ? (
              <span className="font-display text-2xl md:text-3xl font-medium tabular-nums md:text-right">{e.result}</span>
            ) : (
              <span className="inline-flex w-fit items-center gap-2 border border-accent/40 max-md:col-span-2 max-md:mt-2 px-3 py-1 text-xs uppercase tracking-[0.18em] text-accent md:justify-self-end">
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
