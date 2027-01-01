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
const stretch = { rowHeight: 40, height: 600, count: 200_000, overscan: 10 };
const ZERO = BigInt(0);
const HALF = BigInt(stretch.count / 2);
const LAST_BASE = UUID_COUNT - BigInt(stretch.count);
const LAST_ROW = UUID_COUNT - BigInt(1);
const SLIDER_MAX = 10_000;
const SLIDER_STEPS = BigInt(SLIDER_MAX);
const DIGITS = UUID_COUNT.toString().length;

// A range input drawn as a scrollbar: a real control, so it keeps the browser's
// dragging, keyboard and screen reader support. 24px wide, for WCAG 2.5.8.
const scrollbar = cn(
  "m-0 w-6 shrink-0 cursor-default touch-none appearance-none border-l border-border bg-muted/40 outline-none [direction:ltr] [writing-mode:vertical-lr]",
  "focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset",
  "[&::-webkit-slider-thumb]:h-12 [&::-webkit-slider-thumb]:w-6 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-6 [&::-webkit-slider-thumb]:border-transparent [&::-webkit-slider-thumb]:bg-muted-foreground [&::-webkit-slider-thumb]:bg-clip-padding [&::-webkit-slider-thumb]:hover:bg-primary",
  "[&::-moz-range-thumb]:box-border [&::-moz-range-thumb]:h-12 [&::-moz-range-thumb]:w-6 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-6 [&::-moz-range-thumb]:border-transparent [&::-moz-range-thumb]:bg-muted-foreground [&::-moz-range-thumb]:bg-clip-padding [&::-moz-range-thumb]:hover:bg-primary",
);

/** The stretch centered on a row, held inside the list. */
const baseFor = (row: bigint) => {
  const base = row - HALF;
  return base < ZERO ? ZERO : base > LAST_BASE ? LAST_BASE : base;
};

/** Splits a UUID around the text that was searched for, which may run across its dashes. */
function splitMatch(uuid: string, text: string): [string, string, string] {
  const at = text ? uuid.search(new RegExp([...text].join("-?"))) : -1;
  if (at < 0) return [uuid, "", ""];
  const length = uuid.slice(at).match(new RegExp([...text].join("-?")))![0].length;
  return [uuid.slice(0, at), uuid.slice(at, at + length), uuid.slice(at + length)];
}

function Row({
  number,
  uuid,
  found,
  match,
}: {
  number: bigint;
  uuid: string;
  found: boolean;
  match: string;
}) {
  const digits = number.toString();
  const [before, matched, after] = splitMatch(uuid, found ? match : "");
  return (
    <li
      className={cn(
        "flex flex-col justify-center overflow-hidden pl-4 font-mono whitespace-nowrap transition-colors hover:bg-muted/60 xl:flex-row xl:items-center xl:justify-start xl:gap-8",
        found && "bg-primary/10 shadow-[inset_3px_0_0_var(--primary)] hover:bg-primary/15",
      )}
      style={{ height: stretch.rowHeight }}
    >
      <span className="text-[10px]/4  text-muted-foreground xl:text-sm">
        {"0".repeat(DIGITS - digits.length)}
        <span className={found ? "text-foreground" : "text-subtle"}>{digits}</span>
      </span>
      <span className="text-[10px]/4  text-foreground select-all min-[360px]:text-[11px] sm:text-sm">
        {before}
        {matched && (
          <mark className="rounded-xs bg-primary text-primary-foreground ring-2 ring-primary">
            {matched}
          </mark>
        )}
        {after}
      </span>
    </li>
  );
}

export function UuidList() {
  const scroller = useRef<HTMLDivElement>(null);
  const settle = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [base, setBase] = useState(ZERO);
  const [{ start, end }, setRange] = useState(() => visibleRange(0, stretch));
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<string | null>(null);
  const [match, setMatch] = useState("");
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

  const position = Number((base * SLIDER_STEPS + LAST_BASE / BigInt(2)) / LAST_BASE);
  const jumpToPosition = (at: number) => jump((LAST_ROW * BigInt(at)) / SLIDER_STEPS);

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
    setMatch(text);
    if (!uuid) {
      setMessage(`No v4 UUID contains "${text}".`);
      return;
    }
    const row = rowOf(uuid);
    setMessage(`${uuid}, row ${(row + BigInt(1)).toLocaleString("en-US")}`);
    jump(row);
  }

  return (
    <ToolPanel
      icon={<Rows3 />}
      title="Every v4 UUID"
      action={<Stat>{end - start} rows in the DOM</Stat>}
      footer={
        <div className="flex w-full flex-wrap items-center gap-2">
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
          {found && <CopyButton value={found} size="sm" className="ml-auto" />}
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
            placeholder="Any part of a UUID, like c0ffee"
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
        {/* A match is shown by its row, so only a miss needs visible words. */}
        <p
          role="status"
          className={cn(found ? "sr-only" : "text-sm wrap-anywhere text-destructive empty:hidden")}
        >
          {message}
        </p>
      </form>

      {/* The native scrollbar would only measure the stretch, so it's hidden and
          the one beside it covers the whole list. */}
      <div className="flex">
        {/* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- a focusable scroller already takes Home and End; this corrects where they go */}
        <div
          ref={scroller}
          role="region"
          aria-label="Every v4 UUID, scrolls"
          tabIndex={0}
          className="min-w-0 flex-1 overflow-auto scrollbar-none outline-none [overflow-anchor:none] focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset"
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
                <Row
                  key={uuid}
                  number={n + BigInt(1)}
                  uuid={uuid}
                  found={uuid === found}
                  match={match}
                />
              );
            })}
          </ul>
        </div>
        <input
          type="range"
          aria-label="Position in the list"
          aria-orientation="vertical"
          min={0}
          max={SLIDER_MAX}
          value={position}
          onChange={(e) => jumpToPosition(Number(e.target.value))}
          onKeyDown={(e) => {
            // Browsers disagree on which way these move a vertical range.
            const step = { ArrowDown: 1, ArrowUp: -1, PageDown: 1000, PageUp: -1000 }[e.key];
            if (!step) return;
            e.preventDefault();
            jumpToPosition(Math.min(SLIDER_MAX, Math.max(0, position + step)));
          }}
          aria-valuetext={`${position / 100}% of the way down`}
          className={scrollbar}
          style={{ height: stretch.height }}
        />
      </div>
    </ToolPanel>
  );
}
