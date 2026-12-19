"use client";
import Link from "next/link";
import { useState } from "react";
import { site, mailIcon } from "@/content/site";
import { projects } from "@/content/projects";
import { tech } from "@/content/tech";
import BrandIcon from "../BrandIcon";
import { fruitSlots, oreSlots, projectOre, type Stop } from "@/content/world";

/**
 * What lives in each scene. Everything is placed in the frame's own coordinates (% of the 16:9 keyframe), on
 * the surfaces the camera rests on: projects on the ore veins, the sign text on the sign, panels on the mine
 * shaft walls, social links as fruit in the tree. `--light` (set per stop) tints glows to match the scene.
 */

const at = (x: number, y: number, extra?: React.CSSProperties): React.CSSProperties => ({ position: "absolute", left: `${x}%`, top: `${y}%`, ...extra });

function Hero() {
  return (
    <div style={at(50, 30, { transform: "translate(-50%, -50%)", width: "70%" })} className="text-center">
      <p className="j-kicker">Builder · Innovator</p>
      <h1 className="j-title text-[clamp(2.6rem,6.4vw,6.8rem)]">{site.name}</h1>
      <p className="j-body mx-auto mt-4 max-w-[34ch] text-[clamp(1rem,1.3vw,1.25rem)]">Second-year Computer Science (AI/ML) student. Scroll to come along on the journey.</p>
    </div>
  );
}

type Project = (typeof projects)[number];
const ORE_LABEL = { diamond: "Diamond", gold: "Gold", emerald: "Emerald" } as const;

function ProjectLinks({ p }: { p: Project }) {
  return (
    <div className="mt-3 flex flex-wrap gap-2 text-[0.78rem]">
      <Link href={`/work/${p.slug}`} className="j-btn">Case study</Link>
      {p.links.live && <a href={p.links.live} target="_blank" rel="noopener noreferrer" className="j-btn j-btn-ghost">Live</a>}
      <a href={p.links.repo} target="_blank" rel="noopener noreferrer" className="j-btn j-btn-ghost">Code</a>
    </div>
  );
}

/** Projects fill the ore veins in order (projects.ts `order`). More projects than veins: the last vein becomes a chest. */
function Work() {
  const [open, setOpen] = useState(false);
  const list = [...projects].sort((a, b) => a.order - b.order);
  const overflow = list.length > oreSlots.length;
  const onWall = overflow ? list.slice(0, oreSlots.length - 1) : list;
  return (
    <>
      <h2 style={at(10, 8)} className="j-heading">Projects <span className="j-sub">dug out of the cave</span></h2>
      {onWall.map((p, i) => {
        const o = oreSlots[i], ore = projectOre[p.slug] ?? "gold";
        return (
          <article key={p.slug} style={at(o.x, o.y, { transform: "translate(-50%, -50%)", width: "21%" })} className={`j-ore j-ore-${ore}`}>
            <p className="j-kicker">{ORE_LABEL[ore]}{ore === "diamond" ? " · Hackathon finalist" : ""} · {p.year}</p>
            <h3 className="j-card-title">{p.title}</h3>
            <p className="j-body mt-1 text-[0.82rem] leading-snug line-clamp-3">{p.summary}</p>
            <ProjectLinks p={p} />
          </article>
        );
      })}
      {overflow && (
        <button type="button" onClick={() => setOpen(true)} style={at(oreSlots[oreSlots.length - 1].x, oreSlots[oreSlots.length - 1].y, { transform: "translate(-50%, -50%)", width: "17%" })} className="j-ore j-ore-gold text-left">
          <p className="j-kicker">Chest</p>
          <p className="j-card-title">+{list.length - onWall.length} more projects</p>
          <p className="j-body mt-1 text-[0.8rem]">Open the chest to see every project.</p>
        </button>
      )}
      {open && (
        <div role="dialog" aria-modal="true" aria-label="All projects" style={at(50, 50, { transform: "translate(-50%, -50%)", width: "70%", maxHeight: "74%" })} className="j-panel overflow-y-auto" data-lenis-prevent>
          <div className="flex items-center justify-between">
            <h3 className="j-card-title">All projects</h3>
            <button type="button" onClick={() => setOpen(false)} className="j-btn j-btn-ghost">Close</button>
          </div>
          <ul className="mt-3 grid grid-cols-2 gap-3">
            {list.map((p) => (
              <li key={p.slug} className={`j-ore j-ore-${projectOre[p.slug] ?? "gold"} !p-3`}>
                <p className="j-card-title !text-[1rem]">{p.title} <span className="j-kicker">· {p.year}</span></p>
                <p className="j-body mt-1 text-[0.8rem] leading-snug line-clamp-2">{p.summary}</p>
                <ProjectLinks p={p} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}

/**
 * Experience lives in the side passage. No entries yet: the hanging sign says "Coming soon".
 * Entries in site.ts `experience` replace that: the latest company is burned into the sign and every
 * job is listed below it, newest first (the passage panel scrolls if the list grows).
 */
function Experience() {
  const jobs = site.experience;
  const latest = jobs[0];
  return (
    <>
      {/* burned into the hanging sign (kf-05: sign spans x 44.6–55.4 %, y 25–40 %) */}
      <div style={at(50, 32.5, { transform: "translate(-50%, -50%)", width: "10%" })} className="j-sign text-center">
        <p className="text-[clamp(0.75rem,1.15vw,1.2rem)] font-bold leading-tight">
          {latest ? latest.company : <>Coming<br />soon</>}
        </p>
      </div>
      <div style={at(50, 64, { transform: "translate(-50%, 0)", width: "44%" })} className="text-center">
        <h2 className="j-heading">Experience</h2>
        {jobs.length === 0 ? (
          <p className="j-body mt-2">Still exploring. Looking for my first internship.</p>
        ) : (
          <ol className="mt-3 max-h-[22vh] space-y-2 overflow-y-auto text-left" data-lenis-prevent>
            {jobs.map((j) => (
              <li key={j.company + j.years} className="j-panel !py-2.5">
                <p className="j-kicker">{j.years}</p>
                <p className="j-card-title !text-[1rem]">{j.role} · {j.company}</p>
                <p className="j-body text-[0.82rem]">{j.line}</p>
              </li>
            ))}
          </ol>
        )}
      </div>
    </>
  );
}

function About() {
  const skills = site.skills.map((id) => tech[id]?.label ?? id);
  return (
    <div className="absolute inset-0" style={{ perspective: "1100px" }}>
      {/* panels mounted on the mine shaft walls, turned to follow them */}
      <section style={at(9, 24, { width: "26%", transform: "rotateY(28deg)", transformOrigin: "left center" })} className="j-panel">
        <p className="j-kicker">About</p>
        <h2 className="j-card-title text-[clamp(1.3rem,2vw,2rem)]">{site.aboutHeading}</h2>
        <p className="j-body mt-2 text-[0.86rem] leading-relaxed">{site.about[0]}</p>
      </section>
      <section style={at(65, 24, { width: "26%", transform: "rotateY(-28deg)", transformOrigin: "right center" })} className="j-panel">
        <p className="j-body text-[0.86rem] leading-relaxed">{site.about[1]}</p>
      </section>
      {/* skills laid along the rails, in perspective */}
      <ul style={at(50, 74, { width: "46%", transform: "translateX(-50%) rotateX(52deg)", transformOrigin: "center top" })} className="flex flex-wrap justify-center gap-1.5" aria-label="Skills">
        {skills.map((s) => <li key={s} className="j-chip">{s}</li>)}
      </ul>
    </div>
  );
}

function Education() {
  return (
    <div style={at(9, 14, { width: "29%" })}>
      <h2 className="j-heading">Where I study</h2>
      <ol className="mt-4 max-h-[64vh] space-y-2.5 overflow-y-auto" data-lenis-prevent>
        {site.education.map((e) => (
          <li key={e.course} className="j-panel !py-3">
            <p className="j-kicker">{e.years}</p>
            <p className="j-card-title text-[1rem]">{e.course}</p>
            <p className="j-body text-[0.82rem]">{e.school} · {e.result}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Achievements hang across the village sky; more entries wrap onto further rows (3 per row). */
function Achievements() {
  return (
    <div style={at(10, 9, { width: "80%" })}>
      <h2 className="j-heading text-center">Hackathons &amp; MUNs</h2>
      <div className="mt-5 flex flex-wrap justify-between gap-x-[4%] gap-y-3">
        {site.achievements.map((a) => (
          <article key={a.id} className="j-panel w-[30%]">
            <p className="j-adv">Advancement made!</p>
            <h3 className="j-card-title mt-1">{a.title}</h3>
            <p className="j-kicker !mt-0.5">{a.org} · {a.result} · {a.year}</p>
            <p className="j-body mt-1.5 text-[0.82rem] leading-snug">{a.line}</p>
            <div className="mt-2 flex flex-wrap gap-2 text-[0.75rem]">
              {a.certificates.map((c) => (
                <a key={c.src} href={c.src} target="_blank" rel="noopener noreferrer" className="j-btn j-btn-ghost">{c.type} certificate</a>
              ))}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

/**
 * The resume is the book on the lectern. site.ts `resumes` holds every CV version (newest first):
 * the primary (or newest) one is written on the book and downloads from the big button; the others are listed.
 */
function Resume() {
  const all = site.resumes;
  const main = all.find((r) => r.primary) ?? all[0];
  return (
    <>
      {/* written on the open book on the lectern (kf-10: x 27–41 %, y 57–67 %) */}
      <p style={at(34, 61, { transform: "translate(-50%, -50%) rotate(-4deg)", width: "11%" })} className="j-ink text-center text-[clamp(0.6rem,0.95vw,1rem)]">
        {main ? main.label : "My resume"}
      </p>
      <div style={at(64, 16, { width: "27%" })} className="j-panel">
        <h2 className="j-heading !text-[clamp(1.6rem,2.6vw,2.6rem)]">Resume</h2>
        {!main ? (
          <p className="j-body mt-2">Arriving soon. It will be right here on the lectern, ready to read or download.</p>
        ) : (
          <>
            <p className="j-body mt-2">{main.label} · updated {main.updated}</p>
            <div className="mt-3 flex flex-wrap gap-2 text-[0.8rem]">
              <a href={main.file} download className="j-btn">Download PDF</a>
              <a href={main.file} target="_blank" rel="noopener noreferrer" className="j-btn j-btn-ghost">Read online</a>
            </div>
            {all.length > 1 && (
              <ul className="mt-4 max-h-[18vh] space-y-1.5 overflow-y-auto border-t border-white/10 pt-3" data-lenis-prevent aria-label="Other versions">
                {all.filter((r) => r !== main).map((r) => (
                  <li key={r.file} className="flex items-center justify-between gap-2 text-[0.82rem]">
                    <span className="j-body">{r.label} <span className="opacity-70">· {r.updated}</span></span>
                    <a href={r.file} download className="j-btn j-btn-ghost">Download</a>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </>
  );
}

function Family() {
  return (
    <div style={at(50, 90, { transform: "translate(-50%, -50%)", width: "60%" })} className="text-center">
      <h2 className="j-heading">The family</h2>
      <p className="j-body mt-1">I play a lot, and they&apos;re all my friends.</p>
    </div>
  );
}


function Contact() {
  const [copied, setCopied] = useState("");
  const copy = async (text: string, label: string) => {
    try { await navigator.clipboard.writeText(text); } catch {}
    setCopied(`Copied ${label}: ${text}`);
    setTimeout(() => setCopied(""), 2000);
  };
  return (
    <>
      <h2 style={at(57, 50, { width: "32%" })} className="j-heading text-[clamp(2rem,3.6vw,3.8rem)] leading-none">{site.footerLine}</h2>
      {/* each social link takes the next fruit in the canopy (world.ts fruitSlots) */}
      {site.socials.slice(0, fruitSlots.length).map((s, i) => {
        const p = fruitSlots[i];
        const inner = <><span className="j-fruit-orb"><BrandIcon icon={s.icon} className="size-[42%]" /></span><span className="j-fruit-label">{s.label}</span></>;
        return "href" in s ? (
          <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.label} className="j-fruit" style={at(p.x, p.y)}>{inner}</a>
        ) : (
          <button key={s.label} type="button" onClick={() => copy(s.copy, s.label)} aria-label={`Copy ${s.label} username ${s.copy}`} className="j-fruit" style={at(p.x, p.y)}>{inner}</button>
        );
      })}
      {/* the email sign at the foot of the tree */}
      <button type="button" onClick={() => copy(site.email, "email")} style={at(12, 70)} className="j-panel j-email">
        <BrandIcon icon={mailIcon} className="size-4" /> <span>Email me</span>
      </button>
      <p style={at(9, 90)} className="j-legal">© 2026 {site.name}. Not an official Minecraft product. Not approved by or associated with Mojang or Microsoft.</p>
      <p role="status" aria-live="polite" style={at(50, 86, { transform: "translateX(-50%)" })} className={`j-panel !py-2 text-sm transition-opacity ${copied ? "opacity-100" : "opacity-0"}`}>{copied}</p>
    </>
  );
}

const MAP: Record<Stop["id"], () => React.ReactNode> = {
  hero: Hero, work: Work, experience: Experience, about: About, education: Education,
  achievements: Achievements, resume: Resume, family: Family, contact: Contact,
};

export default function StopOverlay({ id }: { id: Stop["id"] }) {
  const C = MAP[id];
  return <div id={`mc-${id}`} className="absolute inset-0"><C /></div>;
}
