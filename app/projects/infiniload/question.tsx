import { MapPin } from "lucide-react";
import { SimpleIcon } from "@/components/simple-icon";
import { Card } from "@/registry/syntaqx/ui/card";

export const QUESTION_URL =
  "https://stackoverflow.com/questions/15649995/how-to-get-mac-smooth-scrolling-to-work-on-an-element";

const tags = ["javascript", "css", "html", "overflow", "smooth-scrolling"];

/** The Stack Overflow question this page exists for, quoted as it reads there now. */
export function Question() {
  return (
    <Card className="mb-8 gap-0 py-0">
      <div className="p-6 sm:p-8">
        <p className="inst mb-3 flex items-center gap-2 text-muted-foreground">
          <span aria-hidden="true" className="text-primary">
            <SimpleIcon name="stackoverflow" size={16} />
          </span>
          I asked this on March 27, 2013
        </p>
        <h2 className="mb-4 text-2xl/tight  sm:text-3xl">
          <a
            href={QUESTION_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="transition-colors hover:text-primary"
          >
            How to get Mac smooth scrolling to work on an element
          </a>
        </h2>
        <blockquote
          cite={QUESTION_URL}
          className="flex max-w-3xl flex-col gap-3 text-base/relaxed  text-subtle"
        >
          <p>
            I&apos;ve created a virtual-rendering implementation (similar to what you would find in
            the project SlickGrid). Everything seems to be working very well, with one problem: On
            Mac, smooth scrolling (the rubber-banding and fade-to-stop) doesn&apos;t work on my
            element when I add <code>overflow: auto</code>??
          </p>
          <p className="wrap-anywhere text-foreground">
            https://www.syntaqx.com/projects/infiniload
          </p>
          <p>Any help would be appreciated.</p>
        </blockquote>
        <p className="mt-4 flex items-start gap-1.5 text-sm font-medium text-primary">
          <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          You are here. The original link, syntaqx.com/infiniload, still works too.
        </p>
        <ul className="mt-5 flex flex-wrap gap-1.5">
          {tags.map((tag) => (
            <li
              key={tag}
              className="rounded-sm border border-border px-1.5 py-0.5 text-xs text-muted-foreground"
            >
              {tag}
            </li>
          ))}
        </ul>
      </div>
    </Card>
  );
}
