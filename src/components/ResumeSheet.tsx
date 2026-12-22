"use client";
import { useState, useSyncExternalStore } from "react";

/** Phones have no built-in PDF viewer for pages, so they get the same page as a picture that can be enlarged. */
const hasPdf = () => navigator.pdfViewerEnabled && !matchMedia("(pointer: coarse)").matches;
const never = () => () => {};

export default function ResumeSheet({ file, label }: { file: string; label: string }) {
  const pdf = useSyncExternalStore(never, hasPdf, () => null), [big, setBig] = useState(false);
  if (pdf === null) return <div className="mt-10 h-[80vh] w-full border border-line bg-[#2a2a2a]" />;
  if (pdf) return <iframe src={`${file}#view=FitH&pagemode=none`} title={label} className="mt-10 h-[80vh] w-full border border-line bg-[#2a2a2a]" />;
  return (
    <div className="mt-8">
      <button type="button" aria-pressed={big} onClick={() => setBig(!big)} className="mb-3 inline-flex min-h-11 items-center border border-line px-5 text-xs uppercase tracking-[0.16em] transition-colors hover:border-accent hover:text-accent">
        {big ? "Fit to screen" : "Enlarge"}
      </button>
      <div tabIndex={0} role="region" aria-label="Resume page" data-lenis-prevent={big || undefined} className="overflow-x-auto border border-line bg-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/resume/cv-1.webp" alt={`${label}. Download the PDF to read it as text.`} width={1350} height={1909} style={{ width: big ? "230%" : "100%", maxWidth: "none", height: "auto" }} />
      </div>
    </div>
  );
}
