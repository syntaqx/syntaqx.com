"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Dices, Rows3, Search } from "lucide-react";
import { Stat, ToolPanel } from "@/components/tool-controls";
import { cn } from "@/lib/cn";
import { rowOf, UUID_COUNT, uuidAt, uuidContaining } from "@/lib/every-uuid";
import { visibleRange } from "@/lib/visible-range";
import { Button } from "@/registry/syntaqx/ui/button";
import { CopyButton } from "@/registry/syntaqx/ui/copy-button";
import { Input } from "@/registry/syntaqx/ui/input";

// Browsers cap how tall an element can be, far short of this list. So the
// scroller is a real one over a 200,000-row stretch of it, and the stretch
// re-centers on what you're reading whenever scrolling stops.
const stretch = { rowHeight: 48, height: 528, count: 200_000, overscan: 10 };
const ZERO = BigInt(0);
const HALF = BigInt(stretch.count / 2);
const LAST_BASE = UUID_COUNT - BigInt(stretch.count);
const LAST_ROW = UUID_COUNT - BigInt(1);
const SLIDER_STEPS = BigInt(10_000);
const DIGITS = UUID_COUNT.toString().length;

/** The stretch centered on a row, held inside the list. */
const baseFor = (row: bigint) => {
  const base = row - HALF;
  return base < ZERO ? ZERO : base > LAST_BASE ? LAST_BASE : base;
};

export function UuidList() {
  const scroller = useRef<HTMLDivElement>(null);
  const settle = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [base, setBase] = useState(ZERO);
  const [{ start, end }, setRange] = useState(() => visibleRange(0, stretch));
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => () => clearTimeout(settle.current), []);

  /** Moves the stretch and the scroll position together, before the next paint. */
  function moveTo(nextBase: bigint, scrollTop: number) {
    clearTimeout(settle.current);
    flushSync(() => {
      setBase(nextBase);
      setRange(visibleRange(scrollTop, stretch));
    });
    scroller.current!.scrollTop = scrollTop;
  }

  function jump(row: bigint) {
    const nextBase = baseFor(row);
    const middle = (stretch.height - stretch.rowHeight) / 2;
    const top = Number(row - nextBase) * stretch.rowHeight - middle;
    const max = stretch.count * stretch.rowHeight - stretch.height;
    moveTo(nextBase, Math.min(max, Math.max(0, top)));
  }

  function onScroll() {
    const { scrollTop } = scroller.current!;
    const next = visibleRange(scrollTop, stretch);
    // Most scroll events stay within a row; those don't render.
    setRange((prev) => (prev.start === next.start && prev.end === next.end ? prev : next));

    // Setting scrollTop cuts momentum short, so only once scrolling has stopped,
    // and only when an end of the stretch is getting close.
    clearTimeout(settle.current);
    settle.current = setTimeout(() => {
      const top = scroller.current!.scrollTop;
      const row = Math.floor(top / stretch.rowHeight);
      if (row > stretch.count / 4 && row < (stretch.count * 3) / 4) return;
      const nextBase = baseFor(base + BigInt(row));
      if (nextBase !== base) moveTo(nextBase, top - Number(nextBase - base) * stretch.rowHeight);
    }, 150);
  }

  function show(text: string) {
    const uuid = uuidContaining(text);
    setFound(uuid);
    if (!uuid) {
      setMessage(`No v4 UUID contains "${text}".`);
      return;
    }
    const row = rowOf(uuid);
    setMessage(`Row ${(row + BigInt(1)).toLocaleString("en-US")}`);
    jump(row);
  }

  return (
    <ToolPanel
      icon={<Rows3 />}
      title="Every v4 UUID"
      action={<Stat>{end - start} rows in the DOM</Stat>}
      footer={
        <div className="flex w-full min-w-0 flex-col gap-3">
          <input
            type="range"
            aria-label="Position in the list"
            min={0}
            max={Number(SLIDER_STEPS)}
            value={Number((base * SLIDER_STEPS + LAST_BASE / BigInt(2)) / LAST_BASE)}
            onChange={(e) => jump((LAST_ROW * BigInt(e.target.value)) / SLIDER_STEPS)}
            aria-valuetext={`${Number((base * SLIDER_STEPS) / LAST_BASE) / 100}% of the way down`}
            className="h-6 w-full cursor-pointer accent-primary"
          />
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => jump(ZERO)}>
              First
            </Button>
            <Button variant="outline" size="sm" onClick={() => jump(LAST_ROW)}>
              Last
            </Button>
            <Button variant="outline" size="sm" onClick={() => show("")}>
              <Dices />
              Random
            </Button>
          </div>
        </div>
      }
      flush
    >
      <form
        role="search"
        className="flex flex-col gap-2 border-b border-border p-4"
        onSubmit={(e) => {
          e.preventDefault();
          show(query.trim().toLowerCase());
        }}
      >
        <div className="flex gap-2">
          <Input
            aria-label="Find a UUID containing"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="c0ffee"
            spellCheck={false}
            autoCapitalize="none"
            autoComplete="off"
            className="min-w-0 flex-1 font-mono"
          />
          <Button type="submit">
            <Search />
            Find
          </Button>
        </div>
        <div className="flex min-h-8 items-center justify-between gap-2 text-xs text-muted-foreground">
          <p role="status" className="min-w-0 wrap-anywhere">
            {found && <span className="block font-mono text-foreground">{found}</span>}
            {message || "Find again for another match."}
          </p>
          {found && <CopyButton value={found} variant="outline" size="sm" />}
        </div>
      </form>

      {/* No scrollbar: it would only measure the stretch. The slider shows the real position. */}
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- a focusable scroller already takes Home and End; this corrects where they go */}
      <div
        ref={scroller}
        role="region"
        aria-label="Every v4 UUID, scrolls"
        tabIndex={0}
        className="overflow-auto scrollbar-none outline-none [overflow-anchor:none] focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset"
        style={{ height: stretch.height }}
        onScroll={onScroll}
        onKeyDown={(e) => {
          // Natively these stop at the ends of the stretch.
          if (e.key !== "Home" && e.key !== "End") return;
          e.preventDefault();
          jump(e.key === "Home" ? ZERO : LAST_ROW);
        }}
      >
        <ul
          className="box-border"
          style={{
            height: stretch.count * stretch.rowHeight,
            paddingTop: start * stretch.rowHeight,
          }}
        >
          {Array.from({ length: end - start }, (_, i) => base + BigInt(start + i)).map((n) => {
            const uuid = uuidAt(n);
            return (
              <li
                key={uuid}
                className={cn(
                  "flex flex-col justify-center overflow-hidden border-b border-border px-4 font-mono whitespace-nowrap xl:flex-row xl:items-center xl:justify-between xl:gap-4",
                  uuid === found && "bg-primary/10",
                )}
                style={{ height: stretch.rowHeight }}
              >
                <span className="text-[11px] text-foreground select-all sm:text-sm">{uuid}</span>
                <span className="text-[10px] text-muted-foreground sm:text-xs">
                  {(n + BigInt(1)).toString().padStart(DIGITS, "0")}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </ToolPanel>
  );
}
