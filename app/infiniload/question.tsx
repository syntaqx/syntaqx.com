import { CornerDownLeft } from "lucide-react";
import { SimpleIcon } from "@/components/simple-icon";
import { Card } from "@/registry/syntaqx/ui/card";

export const QUESTION_URL =
  "https://stackoverflow.com/questions/15649995/how-to-get-mac-smooth-scrolling-to-work-on-an-element";

const tags = ["javascript", "css", "html", "overflow", "smooth-scrolling"];

// Counts as of January 2027.
const stats = [
  { value: 3, label: "votes" },
  { value: 1, label: "answer" },
  { value: 0, label: "accepted" },
];

/** The Stack Overflow question this page exists for, quoted in my own 2013 words. */
export function Question() {
  return (
    <Card className="mb-8 gap-0 py-0">
      <div className="flex flex-col sm:flex-row">
        <dl className="flex shrink-0 gap-6 border-b border-border px-6 py-4 sm:w-32 sm:flex-col sm:items-end sm:gap-4 sm:border-r sm:border-b-0 sm:py-6">
          {stats.map(({ value, label }) => (
            <div key={label} className="flex flex-row-reverse items-baseline gap-1.5">
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className="font-mono text-lg leading-none text-foreground">{value}</dd>
            </div>
          ))}
        </dl>

        <div className="min-w-0 flex-1 p-6">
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
              Everything seems to be working very well, with one problem: On Mac, smooth scrolling
              (the rubber-banding and fade-to-stop) doesn&apos;t work on my element when I add{" "}
              <code>overflow: auto</code>??
            </p>
            <p className="wrap-anywhere text-foreground">http://syntaqx.com/infiniload/</p>
          </blockquote>
          <p className="mt-1 flex items-center gap-1.5 text-sm font-medium text-primary">
            <CornerDownLeft aria-hidden="true" className="size-4 rotate-90" />
            You are here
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
      </div>
    </Card>
  );
}
