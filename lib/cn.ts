import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// tailwind-merge keeps the Tailwind v3 rule (a size drops an earlier
// `leading-*`) by default until its next major; this opts into v4's.
const twMerge = extendTailwindMerge({
  override: { conflictingClassGroups: { "font-size": [] } },
});

/**
 * Join class names, letting later Tailwind classes win over earlier ones that
 * set the same property. Components put their base classes first and the
 * caller's `className` last, so `cn("px-3 bg-card", "bg-background")`
 * gives "px-3 bg-background".
 *
 * The site's own multi-property utilities (`inst`, `eyebrow`, `post-row`) are
 * unknown to the merge and always kept, which is what they need: Tailwind
 * emits them ahead of single-property utilities, so `cn("inst", "text-sm")`
 * resizes the text and keeps the rest of `inst`.
 *
 * A `leading-*` class beats a plain text size (`text-lg`) in either order,
 * since Tailwind v4 sizes read `--tw-leading` first; only a size with its own
 * line height (`text-lg/7`) drops an earlier `leading-*`.
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
