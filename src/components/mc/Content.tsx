"use client";
import Link from "next/link";
import { site } from "@/content/site";
import { LICENCE_URL, TRACKS, clockOf, play, setVolume, skip, useMusic } from "@/lib/music";
import type { Icon } from "@/content/tech";
import { certs, contacts, cv, iconColour, projects, techOf } from "./data";

type Act = (id: string) => void;
export const Glyph = ({ icon, size = 22 }: { icon: Icon; size?: number }) => <svg width={size} height={size} viewBox="0 0 24 24" fill={iconColour(icon)} aria-hidden="true"><path d={icon.path} /></svg>;
const Ext = ({ href, children, main }: { href: string; children: React.ReactNode; main?: boolean }) => <a className={`mc-btn${main ? " mc-go" : ""}`} href={href} target="_blank" rel="noopener noreferrer">{children}<span className="sr-only"> (opens in a new tab)</span></a>;

function Projects({ act, slug }: { act: Act; slug: string }) {
  const p = projects.find((x) => x.slug === slug);
  if (!p) return (
    <ul className="mc-list">{projects.map((x) => (
      <li key={x.slug}><button type="button" className="mc-row" onClick={() => act(`project:${x.slug}`)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={x.logo} alt="" width={40} height={40} /><span><b>{x.title}</b>{x.summary.split(". ")[0].replace(/\.$/, "")}.</span>
      </button></li>))}</ul>
  );
  return (
    <>
      <button type="button" className="mc-back" onClick={() => act("project:")}>‹ All projects</button>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="mc-shot" src={p.slides[0].src} alt={p.slides[0].alt} width={1600} height={1000} loading="lazy" />
      <h3>{p.title} <small>{p.year}</small></h3>
      <p>{p.summary}</p>
      <p>{p.outcome}</p>
      <ul className="mc-tags">{p.stack.map((t) => <li key={t}>{techOf(t).label}</li>)}</ul>
      {p.demo && <p className="mc-note">Demo login for the live site: ID <b>{p.demo.id}</b>, password <b>{p.demo.pass}</b></p>}
      <div className="mc-btns">
        {p.links.live && <Ext href={p.links.live} main>Open live site</Ext>}
        <Link className="mc-btn" href={`/work/${p.slug}`}>Case study</Link>
        <Ext href={p.links.repo}>Code</Ext>
      </div>
    </>
  );
}
export function MusicPlayer({ set }: { set: (on: boolean) => void }) {
  const m = useMusic(), t = TRACKS[m.i];
  return (
    <div className="mc-music">
      <p className="mc-now"><b>{t.title}</b>{t.artist} · {clockOf(m.at)}{m.dur ? ` / ${clockOf(m.dur)}` : ""}</p>
      {m.error && <p className="mc-note" role="alert">This track could not be loaded. Try another one.</p>}
      <div className="mc-btns"><button type="button" className="mc-btn" onClick={() => skip(-1)} aria-label="Previous track">‹‹</button><button type="button" className="mc-btn mc-go" onClick={() => set(!m.playing)}>{m.playing ? "Pause" : "Play"}</button><button type="button" className="mc-btn" onClick={() => skip(1)} aria-label="Next track">››</button></div>
      <label className="mc-slide">Volume {Math.round(m.volume * 100)}%<input type="range" min={0} max={1} step={0.05} value={m.volume} onChange={(e) => setVolume(+e.target.value)} /></label>
      <ol className="mc-tracks">{TRACKS.map((x, i) => (
        <li key={x.file}><button type="button" aria-current={i === m.i || undefined} onClick={() => play(i)}>{x.title}</button>
          <span>{x.artist}, <a href={LICENCE_URL[x.licence]} target="_blank" rel="noopener noreferrer">{x.licence}</a>, <a href={x.source} target="_blank" rel="noopener noreferrer">source</a></span></li>))}</ol>
    </div>
  );
}

/** The readable text of a place, as ordinary page content. */
export default function Content({ place, act, slug = "" }: { place: number; act: Act; slug?: string }) {
  switch (place) {
    case 0: return <><p className="mc-lead">{site.tagline}</p><p>{site.about[0]}</p></>;
    case 1: return <Projects act={act} slug={slug} />;
    case 2: return site.experience.length ? <ul className="mc-cards">{site.experience.map((e) => <li key={e.company}><h3>{e.role}</h3><p>{e.company}, {e.years}</p><p>{e.line}</p></li>)}</ul> : <><p className="mc-lead">Coming Soon</p><p>The workshop is ready. Its first job goes on this wall.</p></>;
    case 3: return <><h3>{site.aboutHeading}</h3>{site.about.map((a) => <p key={a.slice(0, 20)}>{a}</p>)}<h3>Skills</h3><ul className="mc-tags">{site.skills.map((s) => <li key={s}>{techOf(s).label}</li>)}</ul></>;
    case 4: return <ul className="mc-cards">{site.education.map((e) => <li key={e.course}><h3>{e.course}</h3><p>{e.school}</p><p><b>{e.years}</b> · {e.result}</p>{e.map && <Ext href={e.map}>Show on map</Ext>}</li>)}</ul>;
    case 5: return <ul className="mc-cards">{site.achievements.map((a) => <li key={a.id}><h3>{a.title}</h3><p><b>{a.result}</b> · {a.org}, {a.year}</p><p>{a.line}</p><div className="mc-btns">{a.certificates.map((c) => <button key={c.src} type="button" className="mc-btn" onClick={() => act(`cert:${certs.findIndex((x) => x.src === c.src)}`)}>{c.type} certificate</button>)}</div></li>)}</ul>;
    case 6: return cv ? <><p>{cv.label}, one page, updated {cv.updated}.</p><div className="mc-btns"><button type="button" className="mc-btn mc-go" onClick={() => act("cv")}>Read the CV</button><button type="button" className="mc-btn" onClick={() => act("dl")}>Download PDF</button></div></> : <p>Arriving soon.</p>;
    case 7: return <ul className="mc-list">{contacts.map((k, i) => <li key={k.label}><button type="button" className="mc-row" onClick={() => act(`link:${i}`)}><Glyph icon={k.icon} size={28} /><span><b>{k.label}</b>{k.show}{k.copy ? " (copy)" : ""}</span></button></li>)}</ul>;
    default: return <><p>Thanks for walking all the way here.</p><div className="mc-btns"><button type="button" className="mc-btn mc-go" onClick={() => act("place:7")}>Contact me</button><button type="button" className="mc-btn" onClick={() => act("music")}>Choose music</button><button type="button" className="mc-btn" onClick={() => act("place:0")}>Walk again</button></div></>;
  }
}
