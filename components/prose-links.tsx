"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/**
 * Markdown bodies (posts, docs, chapters) render as HTML strings, so their
 * internal links are plain `<a>` tags and every click reloads the whole page.
 * This routes same-origin page links inside `.prose` through the App Router
 * instead, like `<Link>`. Listens in the bubble phase so a real `<Link>`
 * (which calls preventDefault first) and modified clicks are left alone.
 */
export function ProseLinks() {
  const router = useRouter();

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (
        e.defaultPrevented ||
        e.button !== 0 ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey
      ) {
        return;
      }
      const anchor = (e.target as Element | null)?.closest?.("a");
      if (!(anchor instanceof HTMLAnchorElement) || !anchor.closest(".prose")) return;
      if (anchor.hasAttribute("download") || (anchor.target && anchor.target !== "_self")) return;
      const href = anchor.getAttribute("href");
      if (!href) return;

      const url = new URL(anchor.href);
      if (url.origin !== window.location.origin) return;
      // In-page jumps stay with the browser; files (diagrams, feeds) aren't pages.
      if (url.pathname === window.location.pathname && url.search === window.location.search) {
        return;
      }
      if (/\.[a-z0-9]+$/i.test(url.pathname)) return;

      e.preventDefault();
      router.push(url.pathname + url.search + url.hash);
    }

    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [router]);

  return null;
}
