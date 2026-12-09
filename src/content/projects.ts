export type Project = {
  slug: string;
  title: string;
  year: string;
  role: string;
  stack: string[];
  summary: string;
  cover: string;
  gallery: string[];
  links: { live?: string; repo?: string };
  featured: boolean;
  order: number;
};

// Placeholder content only. Real projects arrive after UI review.
export const projects: Project[] = Array.from({ length: 9 }, (_, i) => {
  const n = String(i + 1).padStart(2, "0");
  return {
    slug: `project-${n}`,
    title: `Project ${n}`,
    year: String(2025 - (i % 3)),
    role: "Role placeholder",
    stack: ["Stack", "Placeholder"],
    summary: "One placeholder sentence describing this project.",
    cover: `/placeholders/project-${n}.webp`,
    gallery: [1, 2, 3].map((g) => `/placeholders/project-${n}-${g}.webp`),
    links: { live: "#", repo: "#" },
    featured: i < 6,
    order: i + 1,
  };
});

export const getProject = (slug: string) => projects.find((p) => p.slug === slug);

export const getNextProject = (slug: string) => {
  const i = projects.findIndex((p) => p.slug === slug);
  return projects[(i + 1) % projects.length];
};
