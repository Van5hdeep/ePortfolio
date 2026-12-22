"use client";
import { useSyncExternalStore, useState } from "react";
import { cv } from "./data";

const ZOOMS = [100, 140, 190];
/** Phones have no built-in PDF viewer for pages, so they get the same page as a zoomable picture. */
const hasPdf = () => navigator.pdfViewerEnabled && !matchMedia("(pointer: coarse)").matches;
const never = () => () => {};

/** The CV, read inside the game window. The file only leaves the site when Download is pressed. */
export default function CvViewer({ onDownload, onDone }: { onDownload: () => void; onDone: () => void }) {
  const pdf = useSyncExternalStore(never, hasPdf, () => false), [z, setZ] = useState(0);
  if (!cv) return null;
  return (
    <>
      <div className="mc-cv-bar">
        {!pdf && <><button type="button" className="mc-btn" onClick={() => setZ(z - 1)} disabled={!z} aria-label="Zoom out">−</button><span aria-live="polite">{ZOOMS[z]}%</span><button type="button" className="mc-btn" onClick={() => setZ(z + 1)} disabled={z === ZOOMS.length - 1} aria-label="Zoom in">+</button></>}
        <i className="mc-gap" />
        <button type="button" className="mc-btn mc-go" onClick={onDownload}>Download</button>
        <button type="button" className="mc-btn" onClick={onDone}>Close</button>
      </div>
      {pdf ? <iframe className="mc-cv-page" src={`${cv.file}#view=FitH&navpanes=0`} title={`${cv.label} (PDF)`} />
        : <div className="mc-cv-page" tabIndex={0} role="region" aria-label="CV page">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <div className="mc-cv-sheet" style={{ width: `${ZOOMS[z]}%` }}><img src="/resume/cv-1.webp" alt={`${cv.label}. Download the PDF to read it as text.`} width={1350} height={1909} /></div>
        </div>}
    </>
  );
}
