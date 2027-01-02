import { useId } from "react";
import { cn } from "@/lib/cn";
import { gridTile, hexagon, hexNetwork } from "@/lib/hex-network";

const WIDTH = 1328;
const HEIGHT = 720;

/**
 * The backdrop behind page headers: a hexagon grid with a network grown along
 * its edges and a little traffic on it. Fades toward the left, where the text
 * is. Decorative, drawn on the server, and still under reduced motion.
 */
export function HexField({
  seed,
  height = 400,
  className,
}: {
  /** Each seed grows its own network, so a page keeps the same one. */
  seed: string;
  /** About how tall the header is, so the routes cross what shows. */
  height?: number;
  className?: string;
}) {
  const grid = useId();
  const { branches, routes, nodes } = hexNetwork(seed, WIDTH, height);
  const draw = (filled: boolean) =>
    nodes
      .filter((n) => n.filled === filled)
      .map((n) => hexagon(n.x, n.y, n.r))
      .join("");

  return (
    <div
      aria-hidden="true"
      className={cn("hex-field pointer-events-none absolute -z-10 overflow-hidden", className)}
    >
      <svg width={WIDTH} height={HEIGHT} fill="none" className="absolute top-0 right-0">
        <pattern
          id={grid}
          width={gridTile.width}
          height={gridTile.height}
          patternUnits="userSpaceOnUse"
        >
          <path d={gridTile.d} className="stroke-foreground/7" />
        </pattern>
        <rect width={WIDTH} height={HEIGHT} fill={`url(#${grid})`} />
        <path d={branches} className="stroke-foreground/30" />
        <path d={draw(false)} className="fill-background stroke-foreground/55" />
        <path d={draw(true)} className="fill-primary/75" />
        {routes.map((d, i) => (
          <g key={d}>
            <path d={d} className="stroke-primary/45" />
            <path
              d={d}
              pathLength={100}
              className="hex-packet stroke-primary"
              strokeWidth={2}
              strokeLinecap="round"
              style={{ animationDelay: `${i * -5}s`, animationDuration: `${14 + i * 4}s` }}
            />
          </g>
        ))}
      </svg>
    </div>
  );
}
