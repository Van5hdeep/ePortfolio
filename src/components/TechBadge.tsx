import { tech, type TechId } from "@/content/tech";
import BrandIcon, { brandVar } from "./BrandIcon";

/** One technology as a pill: brand mark + name. Muted at rest, brand colour on hover. */
export default function TechBadge({ id }: { id: TechId }) {
  const t = tech[id];
  const icon = "icon" in t ? t.icon : undefined;
  return (
    <li
      style={brandVar(icon)}
      className="inline-flex items-center gap-2 border border-line px-3.5 py-1.5 text-sm text-muted transition-colors hover:border-[color-mix(in_srgb,var(--brand,var(--accent))_50%,transparent)] hover:text-[var(--brand,var(--accent))]"
    >
      {icon && <BrandIcon icon={icon} className="size-3.5" />}
      <span>{t.label}</span>
    </li>
  );
}

export function TechList({ ids, label, className = "" }: { ids: TechId[]; label: string; className?: string }) {
  return (
    <ul aria-label={label} className={`flex flex-wrap gap-2 ${className}`}>
      {ids.map((id) => <TechBadge key={id} id={id} />)}
    </ul>
  );
}
