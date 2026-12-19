"use client";

import { useEffect, useId, useRef, useState, type ReactNode, type RefObject } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import * as Accordion from "@radix-ui/react-accordion";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { sidebarLabel } from "@/lib/sidebar-labels";
import { cn } from "@/lib/cn";

/**
 * The docs' and books' sidebar. A title band, an overview link, then each
 * section (a docs category, a book's part) as a collapsible row; the one
 * holding the current page starts open. A section with a single page is a
 * direct link row instead, and a named group (Reference) gets a band of its own.
 */

export interface SidebarItem {
  href: string;
  title: string;
  /** A chapter's place in its book, shown as "03". */
  number?: number;
  /** Pages below this one (a glossary's parts) count as this one too. */
  nested?: boolean;
  /** The subheading it sits under, in a long section. */
  part?: string;
}

export interface SidebarSection {
  name: string;
  /** Tells apart two sections with the same name in different groups. */
  id?: string;
  items: SidebarItem[];
}

export interface SidebarGroup {
  /** null: sections at the top, with no band above them. */
  name: string | null;
  sections: SidebarSection[];
}

/** A section's items as runs under the same subheading. */
function itemParts(items: SidebarItem[]) {
  const parts: { title?: string; items: SidebarItem[] }[] = [];
  for (const item of items) {
    if (!parts.length || parts.at(-1)!.title !== item.part)
      parts.push({ title: item.part, items: [] });
    parts.at(-1)!.items.push(item);
  }
  return parts;
}

const sectionKey = (s: SidebarSection) => s.id ?? s.name;

const isActive = (item: SidebarItem, pathname: string) =>
  pathname === item.href || (!!item.nested && pathname.startsWith(`${item.href}/`));

const rowClass = (active: boolean) =>
  cn(
    "flex items-baseline gap-2.5 rounded-md px-2.5 py-2 text-sm/snug transition-colors",
    active
      ? "bg-foreground/10 font-medium text-foreground"
      : "text-muted-foreground hover:bg-foreground/5 hover:text-foreground",
  );

const bandClass =
  "inst border-b border-border bg-card px-4 py-2.5 text-[0.55rem] leading-[1.6] text-muted-foreground";

const sectionRowClass =
  "inst group flex w-full items-center gap-2 py-3 pr-4 pl-4 text-left text-[0.55rem] leading-[1.6] transition-colors hover:bg-card hover:text-foreground";

/**
 * Keeps the current page's link in view: deep in a long list it starts below
 * the fold. Scrolls the rail only, never the page.
 */
function useCurrentLinkInView() {
  const pathname = usePathname();
  const navRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const nav = navRef.current;
    const rail = nav?.closest<HTMLElement>(".rail-scroll");
    const link = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!rail || !link) return;
    const top =
      link.getBoundingClientRect().top - rail.getBoundingClientRect().top + rail.scrollTop;
    if (top < rail.scrollTop + 80 || top > rail.scrollTop + rail.clientHeight - 40) {
      rail.scrollTop = top - rail.clientHeight / 3;
    }
  }, [pathname]);
  return navRef;
}

/**
 * Brings a section the reader opens into view: near the bottom of the rail it
 * would otherwise unfold below the fold. Waits for the open animation, scrolls
 * the rail only as far as the section's end, and never past its header.
 * Returns a function to call with the section's name as it opens.
 */
function useRevealOpenedSection(navRef: RefObject<HTMLElement | null>) {
  const pending = useRef<string | null>(null);

  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const onEnd = (e: AnimationEvent) => {
      const item = (e.target as HTMLElement).closest<HTMLElement>("[data-section]");
      if (!item || item.dataset.section !== pending.current) return;
      pending.current = null;
      revealInRail(item);
    };
    nav.addEventListener("animationend", onEnd);
    return () => nav.removeEventListener("animationend", onEnd);
  }, [navRef]);

  return (name: string) => {
    pending.current = name;
    // Without motion there's no animation to wait for.
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      requestAnimationFrame(() => {
        const item = navRef.current?.querySelector<HTMLElement>(
          `[data-section="${CSS.escape(name)}"]`,
        );
        pending.current = null;
        if (item) revealInRail(item);
      });
    }
  };
}

function revealInRail(item: HTMLElement) {
  const rail = item.closest<HTMLElement>(".rail-scroll");
  if (!rail) return;
  const railTop = rail.getBoundingClientRect().top;
  const { top, bottom } = item.getBoundingClientRect();
  const overflow = bottom - railTop - rail.clientHeight;
  if (overflow <= 0) return;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  rail.scrollBy({ top: Math.min(overflow, top - railTop), behavior: reduce ? "auto" : "smooth" });
}

/**
 * Middle-button autoscroll over the rail's links. Browsers don't start
 * autoscroll on a link (a middle click there opens it in a new tab), and the
 * rail is almost all links. Held and moved, the middle button scrolls the
 * rail faster the further it travels, like the browser's own; released
 * without moving, it still opens the link in a new tab.
 */
function useMiddleDragScroll(navRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const rail = navRef.current?.closest<HTMLElement>(".rail-scroll");
    if (!rail) return;
    const DEADZONE = 6;

    const onDown = (down: MouseEvent) => {
      if (down.button !== 1 || !(down.target as HTMLElement).closest("a")) return;
      let dy = 0;
      let dragged = false;
      let frame = requestAnimationFrame(function step() {
        const travel = Math.abs(dy) - DEADZONE;
        if (travel > 0) rail.scrollTop += Math.sign(dy) * travel * 0.12;
        frame = requestAnimationFrame(step);
      });
      const onMove = (e: MouseEvent) => {
        dy = e.clientY - down.clientY;
        if (!dragged && Math.abs(dy) > DEADZONE) {
          dragged = true;
          document.documentElement.style.cursor = "ns-resize";
        }
      };
      const onUp = (e: MouseEvent) => {
        if (e.button !== 1) return;
        cancelAnimationFrame(frame);
        document.documentElement.style.cursor = "";
        window.removeEventListener("mousemove", onMove);
        window.removeEventListener("mouseup", onUp, true);
        // A drag isn't a click: keep the link from opening in a new tab.
        if (dragged)
          window.addEventListener("auxclick", (a) => a.preventDefault(), {
            capture: true,
            once: true,
          });
      };
      window.addEventListener("mousemove", onMove);
      window.addEventListener("mouseup", onUp, true);
    };
    rail.addEventListener("mousedown", onDown);
    return () => rail.removeEventListener("mousedown", onDown);
  }, [navRef]);
}

export function SidebarNav({
  title,
  back,
  home,
  pages = [],
  groups,
  openAll = false,
  singleRows = true,
  onNavigate,
}: {
  title: string;
  /** Start with every section open, for a sidebar short enough to show whole. */
  openAll?: boolean;
  /** Show a one-page section as that page's row (the default), not as a section. */
  singleRows?: boolean;
  /** A link back up a level, as a chevron before the title. */
  back?: { href: string; label: string };
  home: { href: string; label: string };
  /** Pages that stand alone, listed under the overview (the playbook's intro). */
  pages?: { href: string; label: string }[];
  groups: SidebarGroup[];
  /** Called when a link is followed (closes the mobile panel). */
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const navRef = useCurrentLinkInView();
  // Section animations wait for this (see .acc-content in globals.css).
  useEffect(() => navRef.current?.setAttribute("data-ready", ""), [navRef]);
  useMiddleDragScroll(navRef);
  const revealOpened = useRevealOpenedSection(navRef);
  const sections = groups.flatMap((g) => g.sections);
  const activeSection = sections.find((s) => s.items.some((i) => isActive(i, pathname)));
  const activeKey = activeSection && sectionKey(activeSection);

  const [open, setOpen] = useState<string[]>(
    openAll ? sections.map(sectionKey) : activeKey ? [activeKey] : [],
  );
  // Open the current page's section on navigation, leaving the rest as the
  // reader left them.
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    if (activeKey && !open.includes(activeKey)) setOpen([...open, activeKey]);
  }

  return (
    <nav ref={navRef} aria-label={title}>
      {back ? (
        // The whole title band is the way back, not just its chevron.
        <Link
          href={back.href}
          onClick={onNavigate}
          aria-label={`${title}, ${back.label.toLowerCase()}`}
          className="group flex items-center gap-1.5 border-b border-border px-4 py-3 text-sm font-semibold text-foreground transition-colors hover:bg-card"
        >
          <ChevronLeft
            size={15}
            aria-hidden
            className="-ml-1.5 text-muted-foreground transition-colors group-hover:text-primary"
          />
          <span className="truncate">{title}</span>
        </Link>
      ) : (
        <div className="flex items-center gap-1.5 border-b border-border px-4 py-3 text-sm font-semibold text-foreground">
          <span className="truncate">{title}</span>
        </div>
      )}
      <ul className="flex flex-col gap-0.5 border-b border-border p-2">
        {[home, ...pages].map((page) => (
          <li key={page.href}>
            <Link
              href={page.href}
              onClick={onNavigate}
              aria-current={pathname === page.href ? "page" : undefined}
              className={rowClass(pathname === page.href)}
            >
              {page.label}
            </Link>
          </li>
        ))}
      </ul>

      <Accordion.Root
        type="multiple"
        value={open}
        onValueChange={(next) => {
          const opened = next.find((name) => !open.includes(name));
          if (opened) revealOpened(opened);
          setOpen(next);
        }}
      >
        {groups.map((group) => (
          <div key={group.name ?? "_top"}>
            {group.name && <p className={bandClass}>{group.name}</p>}
            {group.sections.map((section) =>
              singleRows && section.items.length === 1 ? (
                <SingleRow
                  key={sectionKey(section)}
                  item={section.items[0]}
                  pathname={pathname}
                  onNavigate={onNavigate}
                />
              ) : (
                <Section
                  key={sectionKey(section)}
                  section={section}
                  pathname={pathname}
                  current={sectionKey(section) === activeKey}
                  onNavigate={onNavigate}
                />
              ),
            )}
          </div>
        ))}
      </Accordion.Root>
    </nav>
  );
}

/** A one-page section: its page, as a row level with the section rows. */
function SingleRow({
  item,
  pathname,
  onNavigate,
}: {
  item: SidebarItem;
  pathname: string;
  onNavigate?: () => void;
}) {
  const active = isActive(item, pathname);
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={pathname === item.href ? "page" : undefined}
      className={cn(
        sectionRowClass,
        "border-b border-border",
        active ? "bg-card text-primary" : "text-muted-foreground",
      )}
    >
      <span className="w-3.5 shrink-0" aria-hidden />
      {item.title}
    </Link>
  );
}

function Section({
  section,
  pathname,
  current,
  onNavigate,
}: {
  section: SidebarSection;
  pathname: string;
  /** Holds the current page: marked even while collapsed. */
  current: boolean;
  onNavigate?: () => void;
}) {
  const id = useId();
  return (
    <Accordion.Item
      value={sectionKey(section)}
      data-section={sectionKey(section)}
      className="border-b border-border"
    >
      {/* Not an <h3>: the rail sits before the page's <h1>, so heading
          navigation would start with a dozen section names. */}
      <Accordion.Header asChild>
        <div>
          <Accordion.Trigger
            // Transparent while closed, so opening doesn't fade the border in from white.
            className={cn(
              sectionRowClass,
              "cursor-pointer border-b border-transparent data-[state=open]:border-border",
              current ? "text-primary" : "text-muted-foreground data-[state=open]:text-foreground",
            )}
          >
            <ChevronRight
              size={14}
              strokeWidth={2}
              aria-hidden
              className="shrink-0 transition-transform duration-200 group-data-[state=open]:rotate-90"
            />
            <span
              className="flex-1"
              title={sidebarLabel(section.name) === section.name ? undefined : section.name}
            >
              {sidebarLabel(section.name)}
            </span>
            <span className="text-muted-foreground tabular-nums">{section.items.length}</span>
          </Accordion.Trigger>
        </div>
      </Accordion.Header>
      <Accordion.Content className="acc-content overflow-hidden">
        <div className="px-2 pt-1.5 pb-2">
          {itemParts(section.items).map(({ title, items }, i) => (
            <div key={title ?? i} className="not-first:mt-3">
              {title && (
                // Not a heading, for the same reason as the section's name.
                <p
                  id={`${id}-${i}`}
                  className="py-1 pr-2.5 pl-7.5 text-xs font-semibold text-foreground"
                >
                  {title}
                </p>
              )}
              <ul aria-labelledby={title && `${id}-${i}`} className="flex flex-col gap-0.5">
                {items.map((item) => {
                  const active = isActive(item, pathname);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={onNavigate}
                        aria-current={pathname === item.href ? "page" : undefined}
                        // Unnumbered, the title lines up with the section's name.
                        className={cn(rowClass(active), item.number === undefined && "pl-7.5")}
                      >
                        {item.number !== undefined && (
                          <span
                            className={cn(
                              "w-5 shrink-0 font-mono text-[0.7rem] tabular-nums",
                              active ? "text-primary" : "text-muted-foreground",
                            )}
                          >
                            {String(item.number).padStart(2, "0")}
                          </span>
                        )}
                        <span className="min-w-0 flex-1 truncate">{item.title}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </Accordion.Content>
    </Accordion.Item>
  );
}

/** Below lg, the sidebar folds into a button naming the current page. */
export function MobileSidebar({
  current,
  children,
}: {
  current: string;
  children: (close: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div data-pagefind-ignore className="-mt-6 mb-6 lg:hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-2 border border-border bg-card px-3 py-2.5 text-sm text-foreground"
      >
        <span className="truncate">{current}</span>
        <ChevronDown
          size={14}
          className={cn(
            "shrink-0 text-muted-foreground transition-transform",
            open && "rotate-180",
          )}
        />
      </button>
      {open && (
        <div className="rail-scroll mt-2 max-h-[70vh] overflow-y-auto border border-border bg-background">
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}
