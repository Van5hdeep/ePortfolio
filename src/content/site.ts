import nameScriptsJson from "./name-scripts.json";

export type NameScript = { id: string; label: string; text: string; font: null | { google: string; file: string; family: string }; rtl?: boolean };

// Placeholder content except the name.
export const site = {
  name: "Vanshdeep Mishra",
  monogram: "VM",
  // The hero pixel name cycles through these (edit src/content/name-scripts.json; double-check spellings with native speakers).
  nameScripts: nameScriptsJson as NameScript[],
  tagline: "Builder.Innovator",
  email: "email@example.com",
  footerLine: "Let's build something",
  socials: [
    { label: "GitHub", href: "#" },
    { label: "LinkedIn", href: "#" },
  ],
  // Empty on purpose: the Experience section shows "Coming Soon" until entries are added.
  experience: [] as { company: string; role: string; years: string; line: string }[],
  about: [
    "About paragraph one placeholder. Replace with a short bio once real content is provided.",
    "About paragraph two placeholder. Replace with what you care about and how you work.",
  ],
  skills: ["Skill", "Skill", "Skill", "Skill", "Skill", "Skill", "Skill", "Skill"],
  nav: [
    { label: "Work", href: "/#work" },
    { label: "About", href: "/#about" },
    { label: "Contact", href: "/#contact" },
  ],
};
