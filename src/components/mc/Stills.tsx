"use client";
import { useEffect } from "react";
import { markReady } from "@/lib/mode";
import Content from "./Content";
import { PLACES } from "./data";

/** The same nine places as pictures, for reduced motion or when 3D can't run. */
export default function Stills({ act, slug, why, world, menu }: { act: (id: string) => void; slug: string; why: string; world?: () => void; menu: () => void }) {
  useEffect(() => { markReady(); const i = PLACES.findIndex((p) => `#${p.hash}` === location.hash); if (i > 0) document.getElementById(`mc-still-${i}`)?.scrollIntoView(); }, []);
  return (
    <main className="mc-stills">
      <div className="mc-stillbar"><p>{why}</p>{world && <button type="button" className="mc-btn" onClick={world}>Open the 3D world</button>}<button type="button" className="mc-btn mc-go" onClick={menu}>Menu</button></div>
      {PLACES.map((p, i) => (
        <section key={p.name} id={`mc-still-${i}`} aria-label={p.title}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/world/${i}.webp`} alt={`${p.name} in the block world`} width={1600} height={900} loading={i ? "lazy" : "eager"} />
          <div className="mc-panel mc-flat"><p className="mc-where">{p.name}</p>{i ? <h2>{p.title}</h2> : <h1>{p.title}</h1>}<Content place={i} act={act} slug={slug} /></div>
        </section>
      ))}
    </main>
  );
}
