"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { setZoomScene, useZoomScene } from "@/lib/worldNav";
import { site, mailIcon, type Achievement } from "@/content/site";
import { projects, type Project } from "@/content/projects";
import { tech, type Tech, type TechId } from "@/content/tech";
import { fruitSlots, projectOre, type Scene, type SceneId } from "@/content/world";
import BrandIcon from "../BrandIcon";
import ProjectLogo from "../ProjectLogo";
import BrowserSlideshow from "../BrowserSlideshow";
import { FramedCertificate } from "../Achievements";
import McWindow from "./McWindow";
import { Surface, useSceneProgress } from "./World";

/**
 * Every scene's content (PLAN-003 §3). Data comes from site.ts / projects.ts, so new projects, jobs, CVs,
 * schools, achievements and links appear here without layout work. Capacity rules are at the top.
 */
export const CAPACITY = { projectsGrid: 4, projectsList: 6, notices: 6, mapStops: 8, advancements: 8 } as const;

const sortedProjects = () => [...projects].sort((a, b) => a.order - b.order);
const pagesOf = (n: number, per: number) => Math.max(1, Math.ceil(n / per));

/** Scroll length per scene: scenes with more content get more scroll, one extra page each. */
export function sceneLength(s: Scene) {
  if (s.id === "work") return s.length + (pagesOf(projects.length, CAPACITY.projectsGrid) - 1) * 0.8;
  if (s.id === "experience") return s.length + (pagesOf(site.experience.length, CAPACITY.notices) - 1) * 0.7;
  return s.length;
}

/** The page shown while scrolling through a scene with several pages. */
function usePage(pages: number) {
  const p = useSceneProgress();
  return Math.min(pages - 1, Math.floor(p * pages * 0.999));
}

function TechChip({ id }: { id: TechId }) {
  const t: Tech | undefined = tech[id];
  if (!t) return null;
  return (
    <li className="mc-chip" title={t.label}>
      {t.icon && <BrandIcon icon={t.icon} className="size-[1em]" />}
      <span>{t.label}</span>
    </li>
  );
}

/* ---------------------------------------------------------------- Hero */
function Hero({ scene }: { scene: Scene }) {
  return (
    <Surface quad={scene.surfaces.sky} className="grid place-items-center text-center">
      <div>
        <p className="mc-kicker text-[1.6cqw]">Builder · Innovator</p>
        <h1 className="mc-hero-title text-[9cqw]">{site.name}</h1>
        <p className="mc-hand mt-[1.4cqw] text-[2.6cqw]">Scroll to explore my world</p>
      </div>
    </Surface>
  );
}

/* ---------------------------------------------------------------- Projects */
export function ProjectWindow({ p, onClose }: { p: Project | null; onClose: () => void }) {
  return (
    <McWindow open={!!p} onClose={onClose} title={p?.title ?? ""} kicker={p ? `${p.year} · ${p.role}` : undefined} wide>
      {p && (
        <div className="space-y-6">
          <div className="flex items-start gap-4">
            <span className="mc-itemframe shrink-0"><ProjectLogo project={p} className="size-12" /></span>
            <p className="text-[1.02rem] leading-relaxed">{p.summary}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {p.links.live && <a href={p.links.live} target="_blank" rel="noopener noreferrer" className="mc-btn">Live site ↗</a>}
            <a href={p.links.repo} target="_blank" rel="noopener noreferrer" className="mc-btn">Code ↗</a>
          </div>
          <section><h3 className="mc-h3">The problem</h3><p className="leading-relaxed">{p.problem}</p></section>
          {p.slides.length > 0 && (
            <section>
              <h3 className="mc-h3">Screens</h3>
              <BrowserSlideshow slides={p.slides} url={p.links.live ?? `${p.title} demo`} label={`${p.title} screenshots`} />
            </section>
          )}
          <section>
            <h3 className="mc-h3">How I built it</h3>
            <ol className="grid gap-3 sm:grid-cols-3">
              {p.process.map((s, i) => (
                <li key={s.title} className="mc-inset p-3">
                  <p className="mc-hand text-lg">Step {i + 1}</p>
                  <p className="font-semibold">{s.title}</p>
                  <p className="mt-1 text-sm leading-relaxed">{s.body}</p>
                </li>
              ))}
            </ol>
          </section>
          <section><h3 className="mc-h3">Outcome</h3><p className="leading-relaxed">{p.outcome}</p></section>
          <section>
            <h3 className="mc-h3">Built with</h3>
            <ul className="flex flex-wrap gap-1.5 text-sm">{p.stack.map((id) => <TechChip key={id} id={id} />)}</ul>
          </section>
        </div>
      )}
    </McWindow>
  );
}

function Work({ scene }: { scene: Scene }) {
  const [view, setView] = useState<"grid" | "list">("grid");
  const [open, setOpen] = useState<Project | null>(null);
  const list = sortedProjects();
  const per = view === "grid" ? CAPACITY.projectsGrid : CAPACITY.projectsList;
  const pages = pagesOf(list.length, per);
  const scrollPage = usePage(pagesOf(list.length, CAPACITY.projectsGrid));
  const [manual, setManual] = useState<number | null>(null);
  const page = Math.min(pages - 1, manual ?? (view === "grid" ? scrollPage : Math.floor((scrollPage * CAPACITY.projectsGrid) / per)));
  const shown = list.slice(page * per, page * per + per);
  return (
    <>
      <Surface quad={scene.surfaces.wall} className="mc-carved flex flex-col p-[3.2cqw]" label="Projects">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="mc-kicker text-[1.5cqw]">Selected work</p>
            <h2 className="mc-carve-title text-[5.4cqw]">Projects</h2>
          </div>
          <div className="flex gap-[0.8cqw]" role="group" aria-label="View">
            {(["grid", "list"] as const).map((v) => (
              <button key={v} type="button" onClick={() => { setView(v); setManual(null); }} aria-pressed={view === v} className={`mc-stone-btn text-[1.5cqw] ${view === v ? "is-on" : ""}`}>{v === "grid" ? "Grid" : "List"}</button>
            ))}
          </div>
        </div>
        {view === "grid" ? (
          <ul className="mt-[2.4cqw] grid flex-1 grid-cols-2 gap-[2cqw]">
            {shown.map((p) => {
              const ore = projectOre[p.slug] ?? "gold";
              return (
                <li key={p.slug}>
                  <button type="button" onClick={() => setOpen(p)} className={`mc-tile mc-ore-${ore} h-full w-full p-[1.8cqw] text-left`}>
                    <div className="flex items-center gap-[1.4cqw]">
                      <span className="mc-itemframe"><ProjectLogo project={p} className="size-[5.2cqw]" /></span>
                      <div className="min-w-0">
                        <p className="mc-tile-title text-[3cqw]">{p.title}</p>
                        <p className="mc-kicker text-[1.45cqw]">{ore} · {p.year}</p>
                      </div>
                    </div>
                    <p className="mc-carve-body mt-[1.2cqw] text-[1.7cqw] leading-snug line-clamp-2">{p.summary}</p>
                    <ul className="mt-[1.2cqw] flex flex-wrap gap-[0.6cqw] text-[1.35cqw]">
                      {p.stack.slice(0, 5).map((id) => <TechChip key={id} id={id} />)}
                      {p.stack.length > 5 && <li className="mc-chip">+{p.stack.length - 5}</li>}
                    </ul>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <ul className="mt-[2.4cqw] flex flex-1 flex-col gap-[1.1cqw]">
            {shown.map((p) => (
              <li key={p.slug}>
                <button type="button" onClick={() => setOpen(p)} className={`mc-tile mc-ore-${projectOre[p.slug] ?? "gold"} flex w-full items-center gap-[1.6cqw] px-[1.6cqw] py-[1cqw] text-left`}>
                  <span className="mc-itemframe"><ProjectLogo project={p} className="size-[3.4cqw]" /></span>
                  <span className="mc-tile-title w-[18%] text-[2.2cqw]">{p.title}</span>
                  <span className="mc-carve-body flex-1 text-[1.35cqw] line-clamp-1">{p.summary}</span>
                  <span className="mc-kicker text-[1.25cqw]">{p.year}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {pages > 1 && (
          <div className="mt-[1.6cqw] flex items-center justify-center gap-[1cqw] text-[1.4cqw]">
            <button type="button" className="mc-stone-btn" disabled={page === 0} onClick={() => setManual(Math.max(0, page - 1))} aria-label="Previous page">◀</button>
            <span className="mc-kicker">Wall {page + 1} of {pages}</span>
            <button type="button" className="mc-stone-btn" disabled={page >= pages - 1} onClick={() => setManual(Math.min(pages - 1, page + 1))} aria-label="Next page">▶</button>
          </div>
        )}
      </Surface>
      <ProjectWindow p={open} onClose={() => setOpen(null)} />
    </>
  );
}

/* ---------------------------------------------------------------- Experience */
type Job = (typeof site.experience)[number];
function Experience({ scene }: { scene: Scene }) {
  const jobs = site.experience;
  const pages = pagesOf(jobs.length, CAPACITY.notices);
  const page = usePage(pages);
  const [open, setOpen] = useState<Job | null>(null);
  return (
    <>
      <Surface quad={scene.surfaces.board} className="mc-burned flex flex-col p-[3cqw]" label="Experience">
        <p className="mc-kicker text-[2.4cqw]">Experience</p>
        <h2 className="mc-burn-title text-[6cqw]">Where I&apos;ve worked</h2>
        {jobs.length === 0 ? (
          <div className="grid flex-1 place-items-center text-center">
            <div>
              <p className="mc-burn-title text-[10cqw]">Coming soon</p>
              <p className="mc-hand mt-[0.6cqw] text-[4.6cqw]">Still exploring. Looking for my first internship.</p>
            </div>
          </div>
        ) : (
          <ul className="mt-[2cqw] grid flex-1 grid-cols-3 gap-[2cqw]">
            {jobs.slice(page * CAPACITY.notices, page * CAPACITY.notices + CAPACITY.notices).map((j) => (
              <li key={j.company + j.years}>
                <button type="button" onClick={() => setOpen(j)} className="mc-notice h-full w-full p-[1.4cqw] text-left">
                  <p className="mc-kicker text-[1.3cqw]">{j.years}</p>
                  <p className="font-semibold text-[2cqw] leading-tight">{j.company}</p>
                  <p className="mc-hand text-[1.9cqw]">{j.role}</p>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Surface>
      <McWindow open={!!open} onClose={() => setOpen(null)} title={open ? `${open.role} · ${open.company}` : ""} kicker={open?.years}>
        <p className="leading-relaxed">{open?.line}</p>
      </McWindow>
    </>
  );
}

/* ---------------------------------------------------------------- About */
function About({ scene }: { scene: Scene }) {
  const zs = useZoomScene();
  const zoomKey = zs?.scene === "about" ? zs.key : null;
  const zoomed = zoomKey !== null;
  const toggle = (key: string) => setZoomScene(zoomKey === key ? null : { scene: "about", key });
  // zoom back out on Escape or when the visitor scrolls away
  useEffect(() => {
    if (!zoomed) return;
    const y0 = window.scrollY;
    const out = () => setZoomScene(null);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && out();
    const onScroll = () => Math.abs(window.scrollY - y0) > 40 && out();
    window.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("scroll", onScroll); };
  }, [zoomed]);
  useEffect(() => () => setZoomScene(null), []);
  return (
    <>
      {/* the portrait panel holds the tech stack for now; the portrait itself goes on the first page later */}
      <Surface quad={scene.surfaces.portrait} className="mc-portrait p-[3cqw]" label="Tech stack" onClick={() => toggle("stack")}>
        <div className="flex h-full w-full -translate-x-[4.5cqw] flex-col">
          <p className="mc-kicker text-center text-[9cqw]">Tech stack</p>
          <ul className="mt-[5cqw] grid flex-1 grid-cols-4 content-start gap-[2.4cqw]" aria-label="Skills">
            {site.skills.map((id) => {
              const t: Tech | undefined = tech[id];
              return (
                <li key={id} className="flex flex-col items-center gap-[1cqw]" title={t?.label ?? id}>
                  <span className="mc-slot !h-auto !w-full aspect-square">
                    {t?.icon ? <BrandIcon icon={t.icon} className="size-[58%]" /> : <span className="text-[6cqw] font-semibold">{(t?.label ?? id).slice(0, 2)}</span>}
                  </span>
                  {zoomKey === "stack" ? <span className="block w-full overflow-hidden text-ellipsis whitespace-nowrap text-center text-[3.7cqw] leading-none">{(t?.label ?? id).split(" ")[0]}</span> : <span className="sr-only">{t?.label ?? id}</span>}
                </li>
              );
            })}
          </ul>
          {zoomKey !== "stack" && <span className="mc-hand mt-[2cqw] block text-center text-[7cqw] opacity-80">Click to zoom in</span>}
        </div>
      </Surface>
      <Surface quad={scene.surfaces.text} className="mc-chiselled relative flex flex-col px-[3.2cqw] pb-[3cqw] pt-[2.2cqw]" label="About" onClick={() => toggle("text")}>
        <span className="mc-hand absolute right-[2.4cqw] top-[1.4cqw] text-[3cqw] opacity-90">{zoomKey === "text" ? "Click to zoom out" : "Click to zoom in"}</span>
        <p className="mc-kicker text-[2.6cqw]">About</p>
        <h2 className="mc-chisel-title text-[6.6cqw]">{site.aboutHeading}</h2>
        <div className="mt-[1.2cqw] space-y-[1.2cqw] text-[2.25cqw] leading-[1.38]">
          {site.about.map((para) => <p key={para.slice(0, 24)}>{para}</p>)}
        </div>
      </Surface>
    </>
  );
}

/* ---------------------------------------------------------------- Education */
// Path across the map (percent of the map surface); schools take points along it, oldest first.
const MAP_PATH: [number, number][] = [[16, 78], [45, 60], [76, 44], [30, 40], [88, 74], [58, 86], [62, 26], [90, 30]];
type School = (typeof site.education)[number];
function Education({ scene }: { scene: Scene }) {
  const [open, setOpen] = useState<School | null>(null);
  const stops = [...site.education].reverse().slice(0, CAPACITY.mapStops); // oldest first
  const pts = MAP_PATH.slice(0, Math.max(stops.length, 2));
  return (
    <>
      <Surface quad={scene.surfaces.map} className="mc-inked" label="Education">
        <div className="absolute left-[5%] top-[6%]">
          <p className="mc-kicker text-[1.4cqw]">Education</p>
          <h2 className="mc-ink-title text-[4.4cqw]">Where I study</h2>
        </div>
        <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <polyline points={pts.map((p) => p.join(",")).join(" ")} fill="none" stroke="rgba(110,52,20,.75)" strokeWidth="0.5" strokeDasharray="1.6 1.2" vectorEffect="non-scaling-stroke" style={{ strokeWidth: 3 }} />
        </svg>
        {stops.map((e, i) => {
          const [x, y] = pts[i];
          const current = i === stops.length - 1;
          return (
            <button key={e.course} type="button" onClick={() => setOpen(e)} className="mc-map-stop absolute -translate-x-1/2 -translate-y-full text-left" style={{ left: `${x}%`, top: `${y}%` }}>
              <span className="mc-ink-card block p-[1cqw] text-[1.35cqw]">
                <span className="mc-kicker block text-[1.1cqw]">{e.years}</span>
                <span className="block font-semibold leading-tight">{e.course}</span>
                <span className="block opacity-80">{e.school.split(",")[0]}</span>
              </span>
              <span className={`mc-pin mx-auto block ${current ? "is-current" : ""}`} aria-hidden="true" />
            </button>
          );
        })}
      </Surface>
      <McWindow open={!!open} onClose={() => setOpen(null)} title={open?.course ?? ""} kicker={open?.years}>
        {open && (
          <div className="space-y-2">
            <p className="text-lg">{open.school}</p>
            <p className="mc-hand text-2xl">{open.result}</p>
            {open.map && <a href={open.map} target="_blank" rel="noopener noreferrer" className="mc-btn inline-block">View on Google Maps ↗</a>}
          </div>
        )}
      </McWindow>
    </>
  );
}

/* ---------------------------------------------------------------- Achievements */
function Achievements({ scene }: { scene: Scene }) {
  const p = useSceneProgress();
  const [open, setOpen] = useState<Achievement | null>(null);
  const list = site.achievements.slice(0, CAPACITY.advancements);
  const unlocked = (i: number) => p > 0.04 + (i / Math.max(list.length, 1)) * 0.4;
  return (
    <>
      <Surface quad={scene.surfaces.wall} className="mc-engraved flex flex-col p-[3.4cqw]" label="Achievements">
        <h2 className="mc-engrave-title text-[6.4cqw]">Achievements</h2>
        <ol className="relative mt-[5cqw] flex flex-1 flex-wrap items-start justify-center gap-x-[6cqw] gap-y-[3cqw]">
          {list.map((a, i) => (
            <li key={a.id} className={`mc-adv ${unlocked(i) ? "is-on" : ""} w-[30%]`}>
              <button type="button" onClick={() => setOpen(a)} className="flex w-full flex-col items-center text-center">
                <span className="mc-adv-frame text-[6cqw]" aria-hidden="true">{a.kind === "Hackathon" ? "⚑" : "✦"}</span>
                <span className="mt-[1.4cqw] text-[3cqw] font-semibold leading-tight">{a.title}</span>
                <span className="mc-kicker text-[1.7cqw]">{a.result} · {a.year}</span>
                <span className="mc-hand mt-[0.4cqw] text-[2.6cqw] opacity-85">Open the achievement</span>
              </button>
            </li>
          ))}
        </ol>
      </Surface>
      <McWindow open={!!open} onClose={() => setOpen(null)} title={open?.title ?? ""} kicker={open ? `${open.org} · ${open.kind} · ${open.dates}` : undefined} wide>
        {open && (
          <div className="space-y-5">
            <p className="mc-hand text-2xl">{open.result}</p>
            {open.about.map((t) => <p key={t.slice(0, 20)} className="leading-relaxed">{t}</p>)}
            {open.project && <p>Related project: <Link className="underline" href={`/work/${open.project}`}>{projects.find((x) => x.slug === open.project)?.title}</Link></p>}
            <div className="grid gap-6 md:grid-cols-2">{open.certificates.map((c) => <FramedCertificate key={c.src} c={c} />)}</div>
          </div>
        )}
      </McWindow>
    </>
  );
}

/* ---------------------------------------------------------------- Resume */
function Resume({ scene }: { scene: Scene }) {
  const [open, setOpen] = useState(false);
  const all = site.resumes;
  const main = all.find((r) => r.primary) ?? all[0];
  return (
    <>
      <Surface quad={scene.surfaces.wall} className="mc-sign flex flex-col p-[6cqw]" label="Resume">
        <p className="mc-kicker text-[4.4cqw]">Resume</p>
        <h2 className="mc-sign-title text-[13cqw]">My CV</h2>
        <p className="mt-[2cqw] text-[5.2cqw] leading-snug">{main ? `${main.label} · updated ${main.updated}` : "Arriving soon. It will rest on this lectern, ready to read or download."}</p>
        {/* the PDF opens inside the site, in a Minecraft window */}
        <div className="mt-auto flex gap-[2cqw]">
          {main
            ? <>
                <button type="button" onClick={() => setOpen(true)} className="mc-stone-btn self-start text-[5cqw]">Open</button>
                <a href={main.file} download className="mc-stone-btn self-start text-[5cqw]">Download</a>
              </>
            : <a href={`mailto:${site.email}`} className="mc-stone-btn self-start text-[5cqw]">Email me</a>}
        </div>
      </Surface>
      <McWindow open={open} onClose={() => setOpen(false)} title="My CV" kicker={main ? `${main.label} · updated ${main.updated}` : undefined} wide>
        {main && (
          <div className="space-y-3">
            <iframe src={`${main.file}#view=FitH&pagemode=none`} title={main.label} className="h-[68vh] w-full border-0 bg-[#3a3a3a]" />
            <a href={main.file} download className="mc-btn">Download</a>
          </div>
        )}
      </McWindow>
    </>
  );
}

/* ---------------------------------------------------------------- Contact (the tree) */
function Contact() {
  const [toast, setToast] = useState("");
  const [emailToast, setEmailToast] = useState(""); // the email notice sits right under the Email button
  const copy = async (text: string, label: string, underEmail = false) => {
    try { await navigator.clipboard.writeText(text); } catch {}
    (underEmail ? setEmailToast : setToast)(`Copied ${label}: ${text}`);
    setTimeout(() => (underEmail ? setEmailToast : setToast)(""), 2200);
  };
  const onTree = site.socials.slice(0, fruitSlots.length);
  const onSign = site.socials.slice(fruitSlots.length);
  return (
    <>
      <div className="absolute left-[58%] top-[48%] w-[34%]">
        <p className="mc-kicker text-[0.9rem]">Contact</p>
        <h2 className="mc-hero-title text-[clamp(2rem,4vw,4.2rem)] leading-[0.95]">{site.footerLine}</h2>
        <p className="mc-hand mt-2 text-[1.5rem]">Pick a fruit from the tree</p>
      </div>
      {onTree.map((s, i) => {
        const [x, y] = fruitSlots[i];
        const inner = <><span className="mc-fruit-orb"><BrandIcon icon={s.icon} className="size-[42%]" /></span><span className="mc-fruit-label">{s.label}</span></>;
        const style = { left: `${x}%`, top: `${y}%` };
        return "href" in s
          ? <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.label} className="mc-fruit" style={style}>{inner}</a>
          : <button key={s.label} type="button" onClick={() => copy(s.copy, s.label)} aria-label={`Copy ${s.label} username ${s.copy}`} className="mc-fruit" style={style}>{inner}</button>;
      })}
      <div className="mc-signpost absolute left-[8%] top-[64%] flex flex-col gap-1.5 p-3">
        <div className="relative">
          <button type="button" onClick={() => copy(site.email, "email", true)} className="mc-btn flex w-full items-center gap-2"><BrandIcon icon={mailIcon} className="size-4" /> Email me</button>
          <p role="status" aria-live="polite" className={`mc-toast pointer-events-none absolute left-0 top-full z-10 mt-1 whitespace-nowrap transition-opacity ${emailToast ? "opacity-100" : "opacity-0"}`}>{emailToast}</p>
        </div>
        {onSign.map((s) => "href" in s
          ? <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" className="mc-btn">{s.label}</a>
          : <button key={s.label} type="button" onClick={() => copy(s.copy, s.label)} className="mc-btn">{s.label}</button>)}
      </div>
      <p role="status" aria-live="polite" className={`mc-toast absolute left-1/2 top-[84%] -translate-x-1/2 transition-opacity ${toast ? "opacity-100" : "opacity-0"}`}>{toast}</p>
    </>
  );
}

/* ---------------------------------------------------------------- Family (the ending) */
function Family() {
  return (
    <>
      <p className="mc-legal absolute bottom-[3%] right-[10%] max-w-[300px] whitespace-normal text-right">© 2026 {site.name}. Not an official Minecraft product. Not approved by or associated with Mojang or Microsoft.</p>
    </>
  );
}

export const SECTIONS: Record<SceneId, (p: { scene: Scene }) => React.ReactNode> = {
  hero: Hero, work: Work, experience: Experience, about: About, education: Education,
  achievements: Achievements, resume: Resume, contact: Contact, family: Family,
};
