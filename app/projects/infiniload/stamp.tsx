"use client";

import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/cn";

/** The accepted-answer stamp. It lands when it's first scrolled into view. */
export function Stamp({ className }: { className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [landed, setLanded] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setLanded(true);
        observer.disconnect();
      },
      { threshold: 1 },
    );
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, []);

  return (
    <p
      ref={ref}
      className={cn(
        "inst pointer-events-none flex rotate-8 rounded-md border-2 border-primary bg-background p-0.5 text-primary shadow-lg",
        landed &&
          "motion-safe:animate-in motion-safe:duration-500 motion-safe:ease-in motion-safe:fade-in motion-safe:zoom-in-300",
        className,
      )}
    >
      <span className="flex items-center gap-1.5 rounded-xs border border-primary px-2 py-1 text-[0.65rem]">
        <Check aria-hidden="true" className="size-3.5 stroke-4" />
        Accepted
      </span>
    </p>
  );
}
