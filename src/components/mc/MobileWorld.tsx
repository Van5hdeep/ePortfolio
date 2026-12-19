"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { setActivePlace, setStopTargets } from "@/lib/worldNav";
import { site, mailIcon, type Achievement } from "@/content/site";
import { projects, type Project } from "@/content/projects";
import { tech, type Tech } from "@/content/tech";
import { scenes, sceneSrc, type SceneId } from "@/content/world";
import BrandIcon from "../BrandIcon";
import ProjectLogo from "../ProjectLogo";
import { FramedCertificate } from "../Achievements";
import McWindow from "./McWindow";
import { ProjectWindow } from "./sections";

/**
 * Minecraft mode on phones (PLAN-003 §6): walls that read on a laptop are too small on a phone, so each scene
 * becomes a picture band with its content below in Minecraft panels. Same data, same windows on tap.
 */
export default function MobileWorld() {
  const [proj, setProj] = useState<Project | null>(null);
  const [ach, setAch] = useState<Achievement | null>(null);
  const [copied, setCopied] = useState("");
  const copy = async (text: string, label: string) => {
    try { await navigator.clipboard.writeText(text); } catch {}
    setCopied(`Copied ${label}: ${text}`);
    setTimeout(() => setCopied(""), 2000);
  };
  const list = [...projects].sort((a, b) => a.order - b.order);

  // hotbar: fly to each section, and highlight the one on screen
  useEffect(() => {
    const els = scenes.map((s) => document.getElementById(`mc-${s.id}`));
    const measure = () => setStopTargets(Object.fromEntries(scenes.map((s, i) => [s.id, (els[i]?.getBoundingClientRect().top ?? 0) + window.scrollY - 8])));
    measure();
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) setActivePlace(els.indexOf(e.target as HTMLElement)); }), { rootMargin: "-45% 0px -50% 0px" });
    els.forEach((el) => el && io.observe(el));
    window.addEventListener("resize", measure);
    return () => { io.disconnect(); window.removeEventListener("resize", measure); };
  }, []);

  const body: Record<SceneId, React.ReactNode> = {
    hero: (
      <>
        <p className="mc-kicker text-xs text-[#ffd9a0]">Builder · Innovator</p>
        <h1 className="mt-1 text-4xl font-bold leading-none">{site.name}</h1>
        <p className="mc-hand mt-2 text-xl text-[#ffe9a8]">Scroll to explore my world</p>
      </>
    ),
    work: (
      <>
        <h2 className="mc-m-h2">Projects</h2>
        <ul className="mt-3 space-y-2">
          {list.map((p) => (
            <li key={p.slug}>
              <button type="button" onClick={() => setProj(p)} className="mc-m-row flex w-full items-center gap-3 p-3 text-left">
                <span className="mc-itemframe shrink-0"><ProjectLogo project={p} className="size-9" /></span>
                <span className="min-w-0">
                  <span className="block font-semibold">{p.title}</span>
                  <span className="block text-sm opacity-85 line-clamp-2">{p.summary}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </>
    ),
    experience: (
      <>
        <h2 className="mc-m-h2">Where I&apos;ve worked</h2>
        {site.experience.length === 0 ? (
          <><p className="mt-2 text-2xl font-bold">Coming soon</p><p className="mc-hand text-xl text-[#ffe9a8]">Still exploring. Looking for my first internship.</p></>
        ) : (
          <ul className="mt-3 space-y-2">{site.experience.map((j) => <li key={j.company + j.years} className="mc-m-row p-3"><p className="text-xs opacity-75">{j.years}</p><p className="font-semibold">{j.role} · {j.company}</p><p className="text-sm">{j.line}</p></li>)}</ul>
        )}
      </>
    ),
    about: (
      <>
        <h2 className="mc-m-h2">{site.aboutHeading}</h2>
        <div className="mt-2 space-y-3 text-[0.95rem] leading-relaxed">{site.about.map((p) => <p key={p.slice(0, 20)}>{p}</p>)}</div>
        <ul className="mt-4 flex flex-wrap gap-1" aria-label="Skills">
          {site.skills.map((id) => { const t: Tech | undefined = tech[id]; return <li key={id} className="mc-m-slot" title={t?.label}>{t?.icon ? <BrandIcon icon={t.icon} className="size-4" /> : <span className="text-[0.6rem]">{t?.label.slice(0, 2)}</span>}<span className="sr-only">{t?.label ?? id}</span></li>; })}
        </ul>
      </>
    ),
    education: (
      <>
        <h2 className="mc-m-h2">Where I study</h2>
        <ol className="mt-3 space-y-2">{site.education.map((e) => <li key={e.course} className="mc-m-row p-3"><p className="text-xs opacity-75">{e.years}</p><p className="font-semibold">{e.course}</p><p className="text-sm">{e.school} · {e.result}</p></li>)}</ol>
      </>
    ),
    achievements: (
      <>
        <h2 className="mc-m-h2">Hackathons &amp; MUNs</h2>
        <ul className="mt-3 space-y-2">
          {site.achievements.map((a) => (
            <li key={a.id}>
              <button type="button" onClick={() => setAch(a)} className="mc-m-row w-full p-3 text-left">
                <p className="text-xs font-semibold text-[#ffe066]">Advancement made!</p>
                <p className="font-semibold">{a.title}</p>
                <p className="text-sm opacity-85">{a.result} · {a.year}</p>
              </button>
            </li>
          ))}
        </ul>
      </>
    ),
    resume: (
      <>
        <h2 className="mc-m-h2">Resume</h2>
        {site.resumes.length === 0
          ? <p className="mt-2">Arriving soon. Until then, email me.</p>
          : <ul className="mt-3 space-y-2">{site.resumes.map((r) => <li key={r.file} className="mc-m-row flex items-center justify-between p-3"><span>{r.label} · {r.updated}</span><a className="mc-btn" href={r.file} download>Download</a></li>)}</ul>}
      </>
    ),
    contact: (
      <>
        <h2 className="mc-m-h2">{site.footerLine}</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={() => copy(site.email, "email")} className="mc-btn gap-2"><BrandIcon icon={mailIcon} className="size-4" /> Email</button>
          {site.socials.map((s) => "href" in s
            ? <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" className="mc-btn gap-2"><BrandIcon icon={s.icon} className="size-4" />{s.label}</a>
            : <button key={s.label} type="button" onClick={() => copy(s.copy, s.label)} className="mc-btn gap-2"><BrandIcon icon={s.icon} className="size-4" />{s.label}</button>)}
        </div>
        <p role="status" aria-live="polite" className="mt-2 text-sm text-[#ffe9a8]">{copied}</p>
      </>
    ),
    family: (
      <>
        <p className="mc-hand text-3xl text-[#ffe9a8]">The family</p>
        <p className="mc-hand text-xl">I play a lot, and they&apos;re all my friends.</p>
        <p className="mt-6 text-[0.7rem] opacity-70">© 2026 {site.name}. Not an official Minecraft product. Not approved by or associated with Mojang or Microsoft.</p>
      </>
    ),
  };

  return (
    <div className="mc mc-mobile pb-28">
      {scenes.map((s) => (
        <section key={s.id} id={`mc-${s.id}`} aria-label={s.slot} className="mb-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={sceneSrc(s).small} alt="" loading={s.id === "hero" ? "eager" : "lazy"} className="aspect-video w-full object-cover" />
          <div className="mc-m-panel mx-3 -mt-6 p-4 relative">{body[s.id]}</div>
        </section>
      ))}
      <ProjectWindow p={proj} onClose={() => setProj(null)} />
      <McWindow open={!!ach} onClose={() => setAch(null)} title={ach?.title ?? ""} kicker={ach ? `${ach.org} · ${ach.dates}` : undefined}>
        {ach && (
          <div className="space-y-4">
            <p className="mc-hand text-2xl">{ach.result}</p>
            {ach.about.map((t) => <p key={t.slice(0, 20)} className="leading-relaxed">{t}</p>)}
            {ach.project && <p>Related project: <Link className="underline" href={`/work/${ach.project}`}>{projects.find((x) => x.slug === ach.project)?.title}</Link></p>}
            {ach.certificates.map((c) => <FramedCertificate key={c.src} c={c} />)}
          </div>
        )}
      </McWindow>
    </div>
  );
}
