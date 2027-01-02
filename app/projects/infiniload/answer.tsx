import { Stamp } from "./stamp";

const ANSWER_URL = "https://stackoverflow.com/a/80025659";

const link =
  "font-medium underline underline-offset-4 transition-opacity hover:opacity-75 focus-visible:outline-primary-foreground";

/** My accepted answer on Stack Overflow, as the reply in a text thread. An excerpt: the how is over there. */
export function Answer({ className }: { className?: string }) {
  return (
    <div className={className}>
      <div className="relative rounded-2xl rounded-br-sm bg-primary px-5 py-4 text-sm/relaxed text-primary-foreground shadow-xl">
        <Stamp className="absolute -top-5 -right-2" />
        <h2 className="mb-1.5 text-xl/tight">My answer, 13 years late</h2>
        <blockquote cite={ANSWER_URL}>
          I have no idea why it didn&apos;t work back then or how I solved it, and the original code
          is long gone. So I rebuilt it, and I just tried it on my MacBook in Chrome: it does the
          smooth scrolling.
        </blockquote>
        <p className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1">
          <a href={ANSWER_URL} target="_blank" rel="noopener noreferrer" className={link}>
            See how it works
          </a>
          <a
            href="https://github.com/syntaqx/syntaqx.com/blob/main/app/projects/infiniload/uuid-list.tsx"
            target="_blank"
            rel="noopener noreferrer"
            className={link}
          >
            Read this page&apos;s code
          </a>
        </p>
      </div>
      {/* March 27, 2013 to January 1, 2027. */}
      <p className="mt-1.5 pr-1 text-right text-xs text-muted-foreground">
        Delivered 5,028 days later
      </p>
    </div>
  );
}
