import type { Project } from "@/content/projects";

/** The project's own square app mark. Decorative: the project name is always next to it. */
export default function ProjectLogo({ project, className = "size-10" }: { project: Project; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={project.logo} alt="" aria-hidden="true" className={`shrink-0 rounded-[22%] ${className}`} />
  );
}
