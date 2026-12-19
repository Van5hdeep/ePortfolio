/** Tiny pixel-art icons drawn from character grids (original art). `.` is transparent. */
export type PixelArt = { rows: string[]; palette: Record<string, string> };

export default function PixelIcon({ art, size = 24, className, label }: { art: PixelArt; size?: number; className?: string; label?: string }) {
  const h = art.rows.length, w = art.rows[0].length;
  const rects: React.ReactNode[] = [];
  art.rows.forEach((row, y) =>
    [...row].forEach((c, x) => {
      const fill = art.palette[c];
      if (fill) rects.push(<rect key={`${x}-${y}`} x={x} y={y} width="1.02" height="1.02" fill={fill} />);
    }),
  );
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${w} ${h}`}
      shapeRendering="crispEdges"
      className={className}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {rects}
    </svg>
  );
}

export const creeper: PixelArt = {
  rows: [
    "gGgggGgg",
    "ggGgggGg",
    "gkkggkkg",
    "gkkGgkkg",
    "gggkkggG",
    "gGkkkkgg",
    "ggkggkGg",
    "gGgggggg",
  ],
  palette: { g: "#5dbb46", G: "#3f8f31", k: "#10140f" },
};
