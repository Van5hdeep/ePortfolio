"use client";
/* eslint-disable @next/next/no-img-element */
import { useState } from "react";
import { site } from "@/content/site";
import { tech } from "@/content/tech";
import { LICENCE_URL, TRACKS, play, toggle, useMusic } from "@/lib/music";
import { APPS, certs, projects, shortLine, type AppId } from "./data";
import SkillIcon from "./SkillIcon";

/** What the shell gives every app. */
export type Shell = {
  phone: boolean;
  proj: string; setProj: (slug: string) => void;
  cert: number; setCert: (i: number) => void;
  copy: (text: string, label: string) => void;
};
const Arrow = ({ d }: { d: string }) => <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true"><path d={d} /></svg>;
const LEFT = "M10 2L4 8l6 6", RIGHT = "M6 2l6 6-6 6";

function Projects({ s }: { s: Shell }) {
  const [shot, setShot] = useState(0);
  const p = projects.find((x) => x.slug === s.proj);
  const go = (slug: string) => { setShot(0); s.setProj(slug); };
  const pic = p?.slides[shot] ?? p?.slides[0];
  return (
    <>
      <div className="bar">
        <button type="button" className="h ib" onClick={() => go("")} disabled={!p} aria-label="Back to all projects"><Arrow d="M14 8H2m5-5L2 8l5 5" /></button>
        <div className="crumb"><img src={APPS.projects.icon} alt="" /><button type="button" onClick={() => go("")}>Projects</button>{p && <span className="t2">›&nbsp; {p.title}</span>}</div>
      </div>
      <div className="split">
        {!s.phone && (
          <nav aria-label="Folders" className="side">
            <button type="button" className={`h ${p ? "" : "on"}`} onClick={() => go("")}><img src={APPS.projects.icon} alt="" />All projects</button>
            {projects.map((x) => <button type="button" key={x.slug} className={`h ${x === p ? "on" : ""}`} onClick={() => go(x.slug)}><img src={x.logo} alt="" />{x.title}</button>)}
          </nav>
        )}
        <div className="pane" key={s.proj}>
          {!p && (
            <div className="cards">
              {projects.map((x) => (
                <button type="button" key={x.slug} className="card h" onClick={() => go(x.slug)}>
                  <img src={x.slides[0].src} alt="" className="shot" />
                  <span className="card-t"><img src={x.logo} alt="" /><span><b>{x.title}</b><small>{shortLine(x.summary)}</small></span></span>
                </button>
              ))}
            </div>
          )}
          {p && pic && (
            <article className="doc wide">
              <div className="doc-head">
                <img src={p.logo} alt="" /><div><h2>{p.title}</h2><span className="t2">{p.year} · {p.role}</span></div>
                {p.links.live && <a className="btn pri" href={p.links.live} target="_blank" rel="noreferrer">Open live site</a>}
                <a className="btn" href={p.links.repo} target="_blank" rel="noreferrer">View code</a>
              </div>
              {p.demo && <p className="t2 demo">Demo login: ID <b>{p.demo.id}</b>, password <b>{p.demo.pass}</b></p>}
              <p className="lead">{p.summary}</p>
              <img src={pic.src} alt={pic.alt} className="shot big" />
              <div className="thumbs">{p.slides.map((t, i) => <button type="button" key={t.src} aria-label={t.alt} aria-current={i === shot} className="ring" onClick={() => setShot(i)}><img src={t.src} alt="" className="shot" /></button>)}</div>
              <h3>The problem</h3><p>{p.problem}</p>
              <h3>How it was built</h3>{p.process.map((q) => <p key={q.title}><b className="blk">{q.title}</b>{q.body}</p>)}
              <h3>Outcome</h3><p>{p.outcome}</p>
              <ul className="tags" aria-label="Built with">{p.stack.map((k) => <li key={k}>{tech[k].label}</li>)}</ul>
            </article>
          )}
        </div>
      </div>
    </>
  );
}

function Certs({ s }: { s: Shell }) {
  const c = certs[s.cert], n = certs.length;
  return (
    <div className="col">
      <div className="viewer">
        <button type="button" className="h ib tall" onClick={() => s.setCert((s.cert + n - 1) % n)} aria-label="Previous certificate"><Arrow d={LEFT} /></button>
        <img src={c.src} alt={c.title} />
        <button type="button" className="h ib tall" onClick={() => s.setCert((s.cert + 1) % n)} aria-label="Next certificate"><Arrow d={RIGHT} /></button>
      </div>
      <div className="cap">
        <div aria-live="polite"><b>{c.title}</b><small className="t2">{c.caption}</small><span>{c.line}</span></div>
        <div className="thumbs">{certs.map((t, i) => <button type="button" key={t.src} aria-label={t.title} aria-current={i === s.cert} className="ring" onClick={() => s.setCert(i)}><img src={t.src} alt="" className="paper" /></button>)}</div>
      </div>
    </div>
  );
}

function Education() {
  return (
    <div className="doc scroll">
      <h2>Education</h2>
      <div className="rows">
        {site.education.map((e) => (
          <div key={e.course} className="row">
            <img src={APPS.education.icon} alt="" />
            <div className="grow"><b>{e.school}</b><span className="t2">{e.course}</span>{e.map && <a href={e.map} target="_blank" rel="noreferrer">Open map</a>}</div>
            <div className="end"><b>{e.result}</b><span className="t2">{e.years}</span></div>
          </div>
        ))}
      </div>
    </div>
  );
}

const ZOOMS = [100, 130, 170];
function Resume({ s }: { s: Shell }) {
  const [z, setZ] = useState(0);
  const cv = site.resumes.find((r) => r.primary) ?? site.resumes[0];
  return (
    <>
      <div className="bar tools">
        <span className="t2 grow">1 page · {cv.updated}</span>
        <button type="button" className="h ib" onClick={() => setZ(Math.max(0, z - 1))} disabled={!z} aria-label="Zoom out">−</button>
        <span className="zoom">{ZOOMS[z]}%</span>
        <button type="button" className="h ib" onClick={() => setZ(Math.min(2, z + 1))} disabled={z === 2} aria-label="Zoom in">+</button>
        <a className="btn" href={cv.file} target="_blank" rel="noreferrer">Open PDF</a>
        <a className="btn pri" href={cv.file} download>Download</a>
      </div>
      <div className="pane paperpane"><img src="/resume/cv-1.webp" alt={`${cv.label}. Use Open PDF to read it as text.`} style={{ width: s.phone ? `${ZOOMS[z]}%` : 6.4 * ZOOMS[z] }} /></div>
    </>
  );
}

function About() {
  return (
    <div className="doc scroll">
      <div className="me"><img src="/win/vm.svg" alt="VM monogram" /><div><h2>{site.aboutHeading}</h2><span className="t2">Computer Science (AI/ML) student</span></div></div>
      {site.about.map((t) => <p key={t.slice(0, 20)} className="para">{t}</p>)}
      <h3>Skills</h3>
      <ul className="tags skills">{site.skills.map((k) => <li key={k}><SkillIcon id={k} />{tech[k].label}</li>)}</ul>
    </div>
  );
}

function Experience() {
  if (!site.experience.length) return <div className="soon"><img src={APPS.experience.icon} alt="" /><h2>Coming Soon</h2></div>;
  return (
    <div className="doc scroll"><h2>Experience</h2><div className="rows">
      {site.experience.map((e) => <div key={e.company + e.years} className="row"><img src={APPS.experience.icon} alt="" /><div className="grow"><b>{e.role}, {e.company}</b><span className="t2">{e.line}</span></div><div className="end t2">{e.years}</div></div>)}
    </div></div>
  );
}

function Contact({ s }: { s: Shell }) {
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  return (
    <div className="mail">
      <div className="mail-form">
        <div className="mail-to"><span className="t2">To</span><b>{site.email}</b><button type="button" className="btn" onClick={() => s.copy(site.email, "Email")}>Copy</button></div>
        <label><small className="t2">Subject</small><input value={subject} onChange={(e) => setSubject(e.target.value)} /></label>
        <label className="grow"><small className="t2">Message</small><textarea value={body} onChange={(e) => setBody(e.target.value)} /></label>
        <div><a className="btn pri" href={`mailto:${site.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`}>Open in email app</a></div>
      </div>
      <div className="mail-side"><b>Find me on</b>
        {site.socials.map((v) => {
          const inner = <><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d={v.icon.path} fill="currentColor" /></svg><span className="grow">{v.label}</span></>;
          return "href" in v
            ? <a key={v.label} className="h" href={v.href} target="_blank" rel="noreferrer">{inner}<small className="t2">Open</small></a>
            : <button type="button" key={v.label} className="h" onClick={() => s.copy(v.copy, "Username")}>{inner}<small className="t2">Copy {v.copy}</small></button>;
        })}
      </div>
    </div>
  );
}

function Music() {
  const m = useMusic();
  return (
    <div className="doc scroll">
      <h2>Music</h2>
      <p className="t2">Free-to-use tracks, levelled and compressed for this site.</p>
      <div className="rows">
        {TRACKS.map((t, i) => {
          const on = m.playing && m.i === i;
          return (
            <div key={t.file} className="row slim">
              <button type="button" className="btn round" aria-label={`${on ? "Pause" : "Play"} ${t.title}`} onClick={() => (m.i === i ? toggle() : play(i))}><svg width="12" height="12" viewBox="0 0 14 14" aria-hidden="true"><path d={on ? "M2 1h3.500v12H2zM8.500 1H12v12H8.500z" : "M3 1l10 6-10 6z"} fill="currentColor" /></svg></button>
              <div className="grow"><b>{t.title}</b><span className="t2"><a href={t.source} target="_blank" rel="noreferrer">{t.artist}</a> · <a href={LICENCE_URL[t.licence]} target="_blank" rel="noreferrer">{t.licence}</a></span></div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function AppBody({ id, s }: { id: AppId; s: Shell }) {
  switch (id) {
    case "projects": return <Projects s={s} />;
    case "certs": return <Certs s={s} />;
    case "education": return <Education />;
    case "resume": return <Resume s={s} />;
    case "about": return <About />;
    case "experience": return <Experience />;
    case "contact": return <Contact s={s} />;
    case "credits": return <Music />;
  }
}
